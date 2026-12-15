import { useEffect, useRef, useState } from 'react';
import { useClerkAuth } from '../../context/ClerkAuthContext';
import { CompanionMessage, LegacyVaultState, MediaItem, ViewId } from '../../types/legacy';

interface CompanionViewProps {
  vault: LegacyVaultState;
  onAppendMessage: (msg: Omit<CompanionMessage, 'id' | 'timestamp'>) => void;
  onSaveAsStory: (items: Omit<MediaItem, 'id'>[], summaryLog: string) => void;
  onNavigate: (view: ViewId) => void;
  onShowToast: (msg: string) => void;
}

const QUICK_PROMPTS = [
  'Write it as a letter',
  'Ask me more',
  'Add a life lesson',
];

export function CompanionView({
  vault,
  onAppendMessage,
  onSaveAsStory,
  onNavigate,
  onShowToast,
}: CompanionViewProps) {
  const { getBearerToken } = useClerkAuth();
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [loadingPrompts, setLoadingPrompts] = useState(false);
  const [quickPrompts, setQuickPrompts] = useState<string[]>(QUICK_PROMPTS);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [vault.companionMessages.length, isSending]);

  const sendToCompanion = async (text: string) => {
    const clean = text.trim();
    if (!clean || isSending) return;

    if (!vault.security.aiCanRead) {
      setErrorMsg(
        'LegacyLens AI reading is currently paused in Settings & Trust. Re-enable AI reading consent to continue.',
      );
      return;
    }

    setErrorMsg(null);
    setInput('');
    onAppendMessage({ role: 'user', content: clean });
    setIsSending(true);

    try {
      const token = await getBearerToken();
      const response = await fetch('/api/companion', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          messages: vault.companionMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          userMessage: clean,
          userName: vault.profile.fullName,
          contextNote: `User: ${vault.profile.fullName}. Family Circle: ${vault.circleMembers
            .map((m) => `${m.name} (${m.relationship})`)
            .join(', ')}. Collections: ${vault.collections
            .map((c) => c.title)
            .join(', ')}. Recent memories: ${vault.mediaItems
            .slice(-5)
            .map((item) => item.title)
            .join(', ')}.`,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        setErrorMsg(data.error || 'Unable to generate a response right now.');
      } else {
        onAppendMessage({ role: 'assistant', content: data.reply });
      }
    } catch {
      setErrorMsg('Network error reaching LegacyLens AI Companion. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleVoiceMic = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };

    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setInput((prev) =>
        prev
          ? prev
          : 'I want to share a lesson about patience from our 3-week RV trip...',
      );
      onShowToast('Voice dictation filled a starter prompt for you to edit.');
      return;
    }

    try {
      const recognition = new Recognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      setListening(true);
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => setListening(false);
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const handleRefreshPrompts = async () => {
    if (loadingPrompts || !vault.security.aiCanRead) return;
    setLoadingPrompts(true);
    setErrorMsg(null);
    try {
      const token = await getBearerToken();
      const response = await fetch('/api/legacylens/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          mode: 'companion_prompt',
          userName: vault.profile.fullName,
          existingCollections: vault.collections.map((c) => c.title),
          circleNames: vault.circleMembers.map((m) => m.name),
        }),
      });
      const data = (await response.json()) as { prompts?: string[]; error?: string };
      if (!response.ok || !data.prompts?.length) {
        setErrorMsg(data.error || 'Unable to generate suggestions right now.');
      } else {
        setQuickPrompts([...QUICK_PROMPTS, ...data.prompts.slice(0, 3)]);
        onShowToast('LegacyLens Gemini AI generated fresh memory prompts.');
      }
    } catch {
      setErrorMsg('Network error reaching LegacyLens AI.');
    } finally {
      setLoadingPrompts(false);
    }
  };

  const handleSaveLatestDraft = (content: string) => {
    onSaveAsStory(
      [
        {
          collectionId: 'family-stories',
          title: 'Story from AI Companion',
          subtitle: 'Written story · Saved from LegacyLens AI',
          mediaType: 'Write a story',
          quoteText: content.slice(0, 180) + (content.length > 180 ? '...' : ''),
          peopleTags: ['Glenn', 'Connor', 'Ava'],
        },
      ],
      'Saved story draft from LegacyLens AI Companion',
    );
    onShowToast('Draft saved to Family Stories.');
  };

  return (
    <section className="panel-enter flex flex-col h-[calc(100vh-155px)] min-h-[500px]">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              AI <em className="italic">Companion</em>
            </h1>
            <span className="rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
              Private to you
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Turn everyday memories and voice thoughts into written stories or letters for your family.
          </p>
        </div>

        {!vault.security.aiCanRead && (
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="rounded-full px-4 py-2 bg-light-tertiary-container/60 text-light-on-tertiary-container font-label text-label-sm"
          >
            AI paused · Manage in Settings
          </button>
        )}
      </div>

      {/* Frosted Chat Workspace */}
      <div className="glass-card rounded-2xl flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-gutter-lg space-y-gutter-md">
          {vault.companionMessages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={
                    isUser
                      ? 'max-w-xl rounded-2xl px-gutter-lg py-gutter-md bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm'
                      : 'max-w-2xl rounded-2xl px-gutter-lg py-gutter-md bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high/85 text-light-on-surface dark:text-dark-on-surface space-y-gutter-sm'
                  }
                >
                  <p className="font-body text-body-md whitespace-pre-line">
                    {msg.content}
                  </p>
                  {!isUser && (
                    <div className="flex items-center justify-between pt-1 border-t border-light-outline-variant/25 dark:border-dark-outline-variant/25">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {msg.timestamp}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSaveLatestDraft(msg.content)}
                        className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                      >
                        Save to Family Stories
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="flex items-start">
              <div className="rounded-2xl px-gutter-lg py-gutter-md bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high/85 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                LegacyLens AI is shaping your reflection...
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl p-gutter-md bg-light-error-container/80 text-light-on-error-container font-body text-body-md flex flex-wrap items-center justify-between gap-2">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="rounded-full px-3 py-1 bg-light-surface-container-lowest/80 text-light-on-error-container font-label text-label-sm"
              >
                Dismiss
              </button>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Quick-Action Prompt Chips + Input Bar */}
        <div className="p-gutter-md border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30 bg-light-surface-container-lowest/50 dark:bg-dark-surface-container/50 space-y-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-xs">
            {quickPrompts.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isSending}
                onClick={() => sendToCompanion(chip)}
                className="rounded-full px-3.5 py-1.5 glass-card font-label text-label-sm hover:-translate-y-0.5 transition-transform disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
            <button
              type="button"
              disabled={loadingPrompts || isSending}
              onClick={() => void handleRefreshPrompts()}
              className="rounded-full px-3.5 py-1.5 bg-light-secondary-container/80 text-light-on-secondary-container font-label text-label-sm inline-flex items-center gap-1 hover:-translate-y-0.5 transition-transform disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>{loadingPrompts ? 'Suggesting…' : 'AI Suggest'}</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendToCompanion(input);
            }}
            className="flex items-center gap-gutter-sm"
          >
            <button
              type="button"
              onClick={handleVoiceMic}
              aria-label="Dictate with voice microphone"
              className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                listening
                  ? 'bg-light-secondary text-light-on-secondary'
                  : 'glass-card text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {listening ? 'graphic_eq' : 'mic'}
              </span>
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Share a memory, ask for a letter draft, or reflect on a photo..."
              className="flex-1 rounded-full px-gutter-lg py-2.5 bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant/50 dark:border-dark-outline-variant font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
            />

            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="rounded-full px-gutter-lg py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm disabled:opacity-50 hover:-translate-y-0.5 transition-transform shrink-0"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
