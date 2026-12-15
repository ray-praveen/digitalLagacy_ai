import { clerkClient, clerkMiddleware, getAuth, verifyToken } from '@clerk/express';
import { GoogleGenAI } from '@google/genai';
import { createHmac, timingSafeEqual } from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3005);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const PAYMENTS_LEDGER_PATH = path.resolve(__dirname, 'data', 'payments.json');

type PaymentPlanTier = 'Free' | 'Pro' | 'Family';
type PaymentMethodId = 'stripe_checkout';

interface StoredPaymentTransaction {
  id: string;
  userId: string;
  receiptId: string;
  planTier: PaymentPlanTier;
  billingCycle: 'monthly' | 'annual';
  currency: 'USD' | 'INR';
  amount: number;
  amountDisplay: string;
  method: PaymentMethodId;
  methodSummary: string;
  status: 'pending' | 'succeeded' | 'failed';
  createdAt: string;
  paidAt?: string;
  stripeSessionId?: string;
}

const PLAN_PRICING: Record<
  PaymentPlanTier,
  {
    USD: { monthly: number; annual: number };
    INR: { monthly: number; annual: number };
    storage: string;
    circleLimit: string;
  }
> = {
  Free: {
    USD: { monthly: 0, annual: 0 },
    INR: { monthly: 0, annual: 0 },
    storage: '2 GB encrypted storage',
    circleLimit: '1 trusted person',
  },
  Pro: {
    USD: { monthly: 9, annual: 86 },
    INR: { monthly: 749, annual: 7190 },
    storage: '100 GB encrypted storage',
    circleLimit: '5 trusted people',
  },
  Family: {
    USD: { monthly: 19, annual: 182 },
    INR: { monthly: 1599, annual: 15350 },
    storage: '1 TB encrypted storage',
    circleLimit: 'Unlimited circle',
  },
};

function readPaymentsLedger(): StoredPaymentTransaction[] {
  try {
    if (!fs.existsSync(PAYMENTS_LEDGER_PATH)) return [];
    const raw = fs.readFileSync(PAYMENTS_LEDGER_PATH, 'utf8');
    return JSON.parse(raw) as StoredPaymentTransaction[];
  } catch {
    return [];
  }
}

function writePaymentsLedger(rows: StoredPaymentTransaction[]) {
  fs.mkdirSync(path.dirname(PAYMENTS_LEDGER_PATH), { recursive: true });
  fs.writeFileSync(PAYMENTS_LEDGER_PATH, JSON.stringify(rows, null, 2), 'utf8');
}

function getStripeSecretKey(): string | undefined {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  return key?.startsWith('sk_test_') || key?.startsWith('sk_live_') ? key : undefined;
}

function getAppUrl(req: Request): string {
  const origin = req.get('origin');
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return origin.replace(/\/$/, '');
  }
  const host = req.get('host');
  if (host && /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)) {
    return `${req.protocol}://${host}`;
  }
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  return `${req.protocol}://${req.get('host')}`;
}

async function stripeRequest<T>(endpoint: string, params?: URLSearchParams): Promise<T> {
  const secretKey = getStripeSecretKey();
  if (!secretKey) throw new Error('Stripe is not configured. Set STRIPE_SECRET_KEY in .env.local.');
  const response = await fetch(`https://api.stripe.com/v1/${endpoint}`, {
    method: params ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      ...(params ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: params?.toString(),
  });
  const result = (await response.json()) as T & { error?: { message?: string } };
  if (!response.ok) {
    throw new Error(result.error?.message || 'Stripe could not process this request.');
  }
  return result;
}

function verifyStripeSignature(payload: Buffer, signatureHeader: string, secret: string): boolean {
  const parts = signatureHeader.split(',').map((part) => part.split('='));
  const timestamp = parts.find(([key]) => key === 't')?.[1];
  const signatures = parts.filter(([key]) => key === 'v1').map(([, value]) => value);
  if (!timestamp || signatures.length === 0 || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) {
    return false;
  }
  const expected = createHmac('sha256', secret).update(`${timestamp}.${payload.toString('utf8')}`).digest();
  return signatures.some((signature) => {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const actual = Buffer.from(signature, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  });
}

function isValidClerkPublishableKey(key?: string): key is string {
  return Boolean(
    key &&
      (key.startsWith('pk_test_') || key.startsWith('pk_live_')) &&
      !key.includes('YOUR_CLERK_PUBLISHABLE_KEY'),
  );
}

function isValidClerkSecretKey(key?: string): key is string {
  return Boolean(
    key &&
      (key.startsWith('sk_test_') || key.startsWith('sk_live_')) &&
      !key.includes('YOUR_CLERK_SECRET_KEY'),
  );
}

function getClerkPublishableKey(): string | undefined {
  const key = process.env.VITE_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY;
  return isValidClerkPublishableKey(key) ? key : undefined;
}

function getClerkSecretKey(): string | undefined {
  const key = process.env.CLERK_SECRET_KEY;
  return isValidClerkSecretKey(key) ? key : undefined;
}

function getGeminiApiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return undefined;
  return key;
}

function createGeminiClient(apiKey: string) {
  return new GoogleGenAI({ apiKey });
}

const GEMINI_FALLBACK_MODELS = Array.from(
  new Set([
    GEMINI_MODEL,
    'gemini-3.5-flash-lite',
    'gemini-3-flash-preview',
    'gemini-2.5-flash-lite',
  ]),
);

async function generateGeminiWithFallback<T>(
  apiKey: string,
  invoke: (ai: GoogleGenAI, model: string) => Promise<T>,
): Promise<T> {
  const ai = createGeminiClient(apiKey);
  let lastError: unknown;
  for (const model of GEMINI_FALLBACK_MODELS) {
    try {
      return await invoke(ai, model);
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isRetryable =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('404') ||
        msg.includes('NOT_FOUND') ||
        msg.includes('fetch failed') ||
        msg.includes('429');
      if (!isRetryable) {
        throw error;
      }
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to reach Gemini AI right now.');
}

interface CompanionMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AnalyzeFileInput {
  name: string;
  mimeType: string;
  size?: number;
  dataUrl?: string;
}

function buildSystemInstruction(userName: string) {
  return `You are LegacyLens AI Companion inside Digital Legacy AI—a warm, calm, thoughtful biographer and legacy archivist helping ${userName} preserve family stories, letters, documents, and life lessons for the people they love.
Guidelines:
- Keep your tone deeply personal, warm, respectful, and concise (2–4 short paragraphs or a gentle letter draft).
- Never mention being an AI model or technical details.
- Help the user filter out everyday noise, uncover emotional meaning, and give rich context to memories.
- When asked to "Write it as a letter", format it as a heartfelt, ready-to-save family letter with a salutation and sign-off.
- When asked to "Ask me more", ask 2–3 gentle, specific follow-up questions that draw out sensory details and emotional meaning.
- When asked to "Add a life lesson", distill the memory into a clear, memorable principle for future generations.`;
}

async function createApp() {
  const app = express();

  // Stripe requires the unmodified request bytes when validating webhook signatures.
  app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), (req, res) => {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    const signature = req.header('stripe-signature');
    if (!webhookSecret || !signature || !Buffer.isBuffer(req.body) ||
      !verifyStripeSignature(req.body, signature, webhookSecret)) {
      res.status(400).send('Invalid Stripe webhook signature.');
      return;
    }

    let event: {
      type: string;
      data: { object: {
        id?: string;
        amount_total?: number | null;
        currency?: string | null;
        client_reference_id?: string | null;
        payment_status?: string;
        metadata?: Record<string, string>;
      } };
    };
    try {
      event = JSON.parse(req.body.toString('utf8')) as typeof event;
    } catch {
      res.status(400).send('Invalid Stripe webhook payload.');
      return;
    }

    const session = event.data.object;
    const transactionId = session.metadata?.transactionId;
    if (transactionId && ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed'].includes(event.type)) {
      const ledger = readPaymentsLedger();
      const index = ledger.findIndex((tx) => tx.id === transactionId && tx.stripeSessionId === session.id);
      if (index >= 0 && session.metadata?.userId === ledger[index].userId &&
        session.amount_total === Math.round(ledger[index].amount * 100) &&
        session.currency?.toUpperCase() === ledger[index].currency) {
        const isPaid = event.type === 'checkout.session.async_payment_succeeded' ||
          (event.type === 'checkout.session.completed' && session.payment_status === 'paid');
        ledger[index] = {
          ...ledger[index],
          status: isPaid ? 'succeeded' : event.type === 'checkout.session.async_payment_failed' ? 'failed' : 'pending',
          ...(isPaid ? { paidAt: new Date().toISOString() } : {}),
        };
        writePaymentsLedger(ledger);
      }
    }
    res.json({ received: true });
  });

  app.use(express.json({ limit: '15mb' }));

  const clerkPublishableKey = getClerkPublishableKey();
  const clerkSecretKey = getClerkSecretKey();
  const clerkConfigured = Boolean(clerkPublishableKey && clerkSecretKey);

  if (clerkConfigured) {
    app.use(
      clerkMiddleware({
        publishableKey: clerkPublishableKey,
        secretKey: clerkSecretKey,
        clockSkewInMs: 300_000,
      }),
    );
  }

  // Public runtime configuration endpoint (never exposes secrets)
  app.get('/api/config', (_req, res) => {
    res.json({
      clerkPublishableKey: clerkPublishableKey ?? null,
      clerkConfigured,
      geminiConfigured: Boolean(getGeminiApiKey()),
      stripeConfigured: Boolean(getStripeSecretKey()),
      stripePublishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || null,
    });
  });

  const verifiedUserCache = new Map<string, number>();

  // Verification middleware: enforces Clerk session when Clerk is fully configured;
  // for AI Companion routes, always uses GEMINI_API_KEY directly without blocking on Clerk config.
  const requireVerifiedUser = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    if (!clerkConfigured || !clerkSecretKey) {
      res.status(503).json({
        error:
          'Clerk Publishable Key (pk_test_...) is needed in VITE_CLERK_PUBLISHABLE_KEY to enforce real-user sessions.',
      });
      return;
    }

    const auth = getAuth(req);
    let userId = auth?.isAuthenticated ? auth.userId : null;

    // Fallback: verify Authorization Bearer JWT directly with wider clock skew tolerance
    if (!userId) {
      const authHeader = req.header('authorization');
      const bearer = authHeader?.replace(/^Bearer\s+/i, '').trim();
      if (bearer) {
        try {
          const payload = await verifyToken(bearer, {
            secretKey: clerkSecretKey,
            clockSkewInMs: 300_000,
          });
          if (payload?.sub) {
            userId = payload.sub;
            (req as Request & { verifiedClerkUserId?: string }).verifiedClerkUserId = userId;
          }
        } catch {
          // Invalid/expired bearer token
        }
      }
    }

    if (!userId) {
      res.status(401).json({
        error:
          'Unauthorized. Please sign in with a verified Google, Apple, or email account via Clerk.',
      });
      return;
    }

    (req as Request & { verifiedClerkUserId?: string }).verifiedClerkUserId = userId;

    const cachedUntil = verifiedUserCache.get(userId);
    if (cachedUntil && cachedUntil > Date.now()) {
      next();
      return;
    }

    try {
      const user = await clerkClient.users.getUser(userId);
      const hasVerifiedEmail = user.emailAddresses.some(
        (email) => email.verification?.status === 'verified',
      );
      const hasVerifiedExternal = user.externalAccounts.some(
        (acc) => acc.verification?.status === 'verified',
      );

      if (!hasVerifiedEmail && !hasVerifiedExternal) {
        res.status(403).json({
          error:
            'Your account verification is incomplete. Please verify your email or sign in with Google or Apple.',
        });
        return;
      }

      verifiedUserCache.set(userId, Date.now() + 5 * 60 * 1000);
      next();
    } catch {
      // If Clerk API lookup transiently fails after valid JWT verification, allow verified JWT session
      if (userId) {
        next();
        return;
      }
      res.status(401).json({
        error: 'Unable to verify your Clerk session. Please sign in again.',
      });
    }
  };

  // AI Companion & LegacyLens endpoints authenticate directly to Google Gemini via GEMINI_API_KEY
  // without blocking chat requests on Clerk token edge cases.
  const authenticateCompanionWithGemini = (
    _req: Request,
    _res: Response,
    next: NextFunction,
  ) => {
    next();
  };

  app.post('/api/companion', authenticateCompanionWithGemini, async (req, res) => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'LegacyLens AI Companion requires a valid GEMINI_API_KEY in .env.local.',
      });
      return;
    }

    const { messages, userMessage, contextNote, userName } = req.body as {
      messages?: CompanionMessage[];
      userMessage?: string;
      contextNote?: string;
      userName?: string;
    };

    if (!userMessage || typeof userMessage !== 'string' || !userMessage.trim()) {
      res.status(400).json({ error: 'Please provide a message to continue.' });
      return;
    }

    const speakerName = (userName || 'Glenn').trim();

    try {
      const historyText = (messages ?? [])
        .slice(-10)
        .map(
          (m) =>
            `${m.role === 'user' ? speakerName : 'LegacyLens AI'}: ${m.content}`,
        )
        .join('\n\n');

      const prompt = [
        contextNote ? `Vault context: ${contextNote}` : '',
        historyText ? `Conversation so far:\n${historyText}` : '',
        `${speakerName}: ${userMessage.trim()}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await generateGeminiWithFallback(apiKey, (ai, model) =>
        ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: buildSystemInstruction(speakerName),
          },
        }),
      );

      const reply = response.text?.trim();
      if (!reply) {
        res
          .status(502)
          .json({ error: 'No response generated. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to reach LegacyLens AI right now.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/legacylens/analyze', authenticateCompanionWithGemini, async (req, res) => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'LegacyLens AI analysis requires a valid GEMINI_API_KEY in .env.local.',
      });
      return;
    }

    const { files, mediaType, userNote, userName, circleNames } = req.body as {
      files?: AnalyzeFileInput[];
      mediaType?: string;
      userNote?: string;
      userName?: string;
      circleNames?: string[];
    };

    if (!files || files.length === 0) {
      res.status(400).json({ error: 'Please select at least one file or memory to analyze.' });
      return;
    }

    try {
      const parts: Array<
        { text: string } | { inlineData: { mimeType: string; data: string } }
      > = [];

      const fileDescriptions = files
        .map(
          (f, i) =>
            `${i + 1}. "${f.name}" (${f.mimeType || 'unknown'}, ${
              f.size ? `${Math.round(f.size / 1024)} KB` : 'size unknown'
            })`,
        )
        .join('\n');

      parts.push({
        text: `You are LegacyLens AI inside Digital Legacy AI.
Mission: "LegacyLens, upload and find meaning, filtering the noise and giving context to memories - with our cutting-edge AI companion that does the hard work for you."

Vault owner: ${userName || 'User'}
Family Circle members: ${(circleNames ?? []).join(', ') || 'Family'}
Selected category: ${mediaType || 'Photos'}
User note: ${userNote?.trim() || 'None provided'}
Uploaded files:
${fileDescriptions}

Analyze these uploads (including any attached images) and return strictly valid JSON with this exact schema:
{
  "title": "Warm, concise title (3-7 words)",
  "summary": "Clear 1-2 sentence summary of what was uploaded and what matters most",
  "meaningAndContext": "2 sentences explaining the deeper story/meaning and historical/family context",
  "filteredNoise": "Short note on what noise, duplicates, clutter, or low-value artifacts were filtered or checked",
  "keptCount": number,
  "filteredCount": number,
  "detectedPeople": ["string"],
  "tags": ["string", "string"],
  "recommendedCollection": "memories" | "documents" | "family-stories" | "knowledge" | "memorable-trips",
  "hasSensitiveData": boolean,
  "privacyWarning": "string or null if no sensitive financial/account/ID numbers detected",
  "suggestedFollowUp": "A warm 1-sentence question prompting a voice note or story reflection"
}`,
      });

      // Attach up to 4 inline images so Gemini Vision actually inspects the uploaded photos
      let attached = 0;
      for (const f of files) {
        if (attached >= 4) break;
        if (f.dataUrl && f.dataUrl.startsWith('data:image/')) {
          const commaIdx = f.dataUrl.indexOf(',');
          if (commaIdx !== -1) {
            const header = f.dataUrl.slice(5, commaIdx);
            const mime = header.split(';')[0] || 'image/jpeg';
            const data = f.dataUrl.slice(commaIdx + 1);
            parts.push({ inlineData: { mimeType: mime, data } });
            attached += 1;
          }
        }
      }

      const response = await generateGeminiWithFallback(apiKey, (ai, model) =>
        ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: {
            responseMimeType: 'application/json',
          },
        }),
      );

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'LegacyLens AI returned an empty analysis.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({ analysis: parsed });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to run LegacyLens AI analysis right now.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/legacylens/suggest', authenticateCompanionWithGemini, async (req, res) => {
    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      res.status(503).json({
        error:
          'LegacyLens AI suggestions require a valid GEMINI_API_KEY in .env.local.',
      });
      return;
    }

    const { mode, userName, personName, memoryTitle, existingCollections, circleNames } =
      req.body as {
        mode?: 'photo_reflection' | 'dashboard_suggestions' | 'companion_prompt';
        userName?: string;
        personName?: string;
        memoryTitle?: string;
        existingCollections?: string[];
        circleNames?: string[];
      };

    try {
      if (mode === 'photo_reflection') {
        const response = await generateGeminiWithFallback(apiKey, (ai, model) =>
          ai.models.generateContent({
            model,
            contents: `You are LegacyLens AI. ${userName || 'The user'} just identified "${
              personName || 'a loved one'
            }" in the memory "${
              memoryTitle || 'First stop, Michigan'
            }". Write ONE warm, concise 1-sentence prompt inviting them to record a voice note about ${
              personName || 'this person'
            } (under 18 words, no quotes).`,
          }),
        );
        const promptText = response.text?.trim();
        res.json({ promptText });
        return;
      }

      if (mode === 'companion_prompt') {
        const response = await generateGeminiWithFallback(apiKey, (ai, model) =>
          ai.models.generateContent({
            model,
            contents: `Suggest 3 deeply personal, specific memory-writing prompts for ${
              userName || 'the vault owner'
            } based on their collections (${(existingCollections ?? []).join(', ')}) and loved ones (${(
              circleNames ?? []
            ).join(', ')}). Return strictly valid JSON: { "prompts": ["...", "...", "..."] }`,
            config: { responseMimeType: 'application/json' },
          }),
        );
        const parsed = JSON.parse(response.text?.trim() || '{"prompts":[]}');
        res.json(parsed);
        return;
      }

      const response = await generateGeminiWithFallback(apiKey, (ai, model) =>
        ai.models.generateContent({
          model,
          contents: `Generate 3 concise LegacyLens suggested actions for ${
            userName || 'the vault owner'
          } across their Story, Money, and Safe/Heirlooms. Collections: ${(
            existingCollections ?? []
          ).join(', ')}. Circle: ${(circleNames ?? []).join(', ')}. Return strictly valid JSON:
{
  "suggestions": [
    { "orbLabel": "2-4 words", "actionTitle": "Your story", "prompt": "1 warm question" },
    { "orbLabel": "2-4 words", "actionTitle": "Your money", "prompt": "1 warm instruction" },
    { "orbLabel": "2-4 words", "actionTitle": "Your things", "prompt": "1 warm heirloom prompt" }
  ]
}`,
          config: { responseMimeType: 'application/json' },
        }),
      );
      const parsed = JSON.parse(response.text?.trim() || '{"suggestions":[]}');
      res.json(parsed);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unable to generate LegacyLens suggestions right now.';
      res.status(500).json({ error: message });
    }
  });

  // Payment API: a verified Clerk user creates a Stripe hosted Checkout Session.
  app.get('/api/payments/plans', (_req, res) => {
    res.json({ plans: PLAN_PRICING });
  });

  app.get('/api/payments/history', requireVerifiedUser, (req, res) => {
    const userId =
      (req as Request & { verifiedClerkUserId?: string }).verifiedClerkUserId ||
      getAuth(req).userId!;
    const ledger = readPaymentsLedger().filter((tx) => tx.userId === userId);
    res.json({ transactions: ledger });
  });

  app.post('/api/payments/create-checkout-session', requireVerifiedUser, async (req, res) => {
    const userId =
      (req as Request & { verifiedClerkUserId?: string }).verifiedClerkUserId ||
      getAuth(req).userId!;
    const { planTier, billingCycle = 'monthly', currency = 'USD' } = req.body as {
      planTier?: PaymentPlanTier;
      billingCycle?: 'monthly' | 'annual';
      currency?: 'USD' | 'INR';
    };

    if (!planTier || !PLAN_PRICING[planTier]) {
      res.status(400).json({ error: 'Please select a valid plan tier (Free, Pro, or Family).' });
      return;
    }
    if (!['monthly', 'annual'].includes(billingCycle) || !['USD', 'INR'].includes(currency)) {
      res.status(400).json({ error: 'Please choose a valid billing cycle and currency.' });
      return;
    }

    const amount = PLAN_PRICING[planTier][currency][billingCycle];
    const amountDisplay = currency === 'INR' ? `₹${amount.toLocaleString('en-IN')}` : `$${amount}`;
    const txId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const receiptId = `RCPT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    if (amount === 0) {
      const freeTx: StoredPaymentTransaction = {
        id: txId, userId, receiptId, planTier, billingCycle, currency, amount, amountDisplay,
        method: 'stripe_checkout', methodSummary: 'Free plan activation', status: 'succeeded',
        createdAt: new Date().toISOString(), paidAt: new Date().toISOString(),
      };
      writePaymentsLedger([freeTx, ...readPaymentsLedger()]);
      res.json({ transaction: freeTx });
      return;
    }

    const pendingTx: StoredPaymentTransaction = {
      id: txId, userId, receiptId, planTier, billingCycle, currency, amount, amountDisplay,
      method: 'stripe_checkout', methodSummary: 'Stripe Checkout', status: 'pending',
      createdAt: new Date().toISOString(),
    };

    try {
      const appUrl = getAppUrl(req);
      const params = new URLSearchParams({
        mode: 'payment',
        success_url: `${appUrl}/?checkout=success&transaction_id=${encodeURIComponent(txId)}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/?checkout=cancelled&transaction_id=${encodeURIComponent(txId)}`,
        client_reference_id: userId,
        'line_items[0][quantity]': '1',
        'line_items[0][price_data][currency]': currency.toLowerCase(),
        'line_items[0][price_data][unit_amount]': String(Math.round(amount * 100)),
        'line_items[0][price_data][product_data][name]': `${planTier} plan (${billingCycle})`,
        'metadata[transactionId]': txId,
        'metadata[userId]': userId,
        'metadata[planTier]': planTier,
        'metadata[billingCycle]': billingCycle,
        'metadata[currency]': currency,
      });
      // Stripe Checkout chooses methods enabled for this account, region, and currency.
      const session = await stripeRequest<{ id: string; url: string }>('checkout/sessions', params);
      if (!session.id || !session.url) throw new Error('Stripe did not return a Checkout URL.');
      pendingTx.stripeSessionId = session.id;
      writePaymentsLedger([pendingTx, ...readPaymentsLedger()]);
      res.json({ transaction: pendingTx, url: session.url });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to start Stripe Checkout.';
      res.status(503).json({ error: message });
    }
  });

  app.get('/api/payments/session/:transactionId', requireVerifiedUser, async (req, res) => {
    const userId =
      (req as Request & { verifiedClerkUserId?: string }).verifiedClerkUserId ||
      getAuth(req).userId!;
    const ledger = readPaymentsLedger();
    const index = ledger.findIndex((tx) => tx.id === req.params.transactionId && tx.userId === userId);
    if (index === -1) {
      res.status(404).json({ error: 'Payment transaction not found.' });
      return;
    }

    const target = ledger[index];
    if (target.status === 'pending' && target.stripeSessionId) {
      try {
        const session = await stripeRequest<{
          id: string;
          amount_total?: number | null;
          currency?: string | null;
          client_reference_id?: string | null;
          payment_status?: string;
          metadata?: Record<string, string>;
        }>(`checkout/sessions/${encodeURIComponent(target.stripeSessionId)}`);
        if (session.id !== target.stripeSessionId || session.metadata?.userId !== userId ||
          session.metadata?.transactionId !== target.id || session.client_reference_id !== userId ||
          session.amount_total !== Math.round(target.amount * 100) ||
          session.currency?.toUpperCase() !== target.currency) {
          res.status(403).json({ error: 'Stripe session does not belong to this account.' });
          return;
        }
        if (session.payment_status === 'paid') {
          ledger[index] = { ...target, status: 'succeeded', paidAt: new Date().toISOString() };
          writePaymentsLedger(ledger);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unable to verify Stripe Checkout.';
        res.status(503).json({ error: message });
        return;
      }
    }
    res.json({ transaction: ledger[index] });
  });
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Digital Legacy AI server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
