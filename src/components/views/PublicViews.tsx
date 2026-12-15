import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useClerkAuth } from '../../context/ClerkAuthContext';
import { RECOVERY_WORDS, STITCH_IMAGES } from '../../data/initialVault';
import { PlanTier, TransferPlan, UserProfile, ViewId } from '../../types/legacy';
import { ClerkAuthPanel } from '../ClerkAuthPanel';
import {
  EnvelopeTestimonialsSection,
  FannedArcCarouselSection,
  FuturisticBentoSection,
  FuturisticHeroSection,
} from '../FuturisticLandingSections';
import { ResilientImage } from '../ResilientImage';

interface PublicViewsProps {
  currentView: ViewId;
  initialAuthTab: 'login' | 'signup';
  profile: UserProfile;
  passkeyRequired: boolean;
  transferPlan: TransferPlan;
  recipientReplies: string[];
  setupStep: 1 | 2 | 3;
  onSetSetupStep: (step: 1 | 2 | 3) => void;
  onNavigate: (
    view: ViewId,
    options?: { authTab?: 'login' | 'signup'; sectionId?: string },
  ) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onSelectPlanTier: (tier: PlanTier) => void;
  onTogglePasskey: () => void;
  onAddRecipientReply: (reply: string) => void;
  onShowToast: (msg: string) => void;
}


export function PublicViews({
  currentView,
  initialAuthTab,
  profile,
  passkeyRequired,
  transferPlan,
  recipientReplies,
  setupStep,
  onSetSetupStep,
  onNavigate,
  onUpdateProfile,
  onSelectPlanTier,
  onTogglePasskey,
  onAddRecipientReply,
  onShowToast,
}: PublicViewsProps) {
  const { isVerifiedUser } = useClerkAuth();
  const [authTab, setAuthTab] = useState<'login' | 'signup'>(initialAuthTab);
  const [otpDigits, setOtpDigits] = useState(['4', '8', '1', '9', '2', '7']);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [recoveryConfirmed, setRecoveryConfirmed] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [aiPreviewMode, setAiPreviewMode] = useState<'orbs' | 'lens' | 'voice'>('orbs');
  const [previewOrbOpen, setPreviewOrbOpen] = useState(false);
  const [previewRingTagged, setPreviewRingTagged] = useState(false);
  const [previewVoiceStage, setPreviewVoiceStage] = useState<'idle' | 'breathing' | 'waveform'>('idle');
  const [recipientPreviewState, setRecipientPreviewState] = useState<'unlocked' | 'locked'>('unlocked');
  const [recipientPlaying, setRecipientPlaying] = useState(false);
  const [recipientSeconds, setRecipientSeconds] = useState(0);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');

  useEffect(() => {
    setAuthTab(initialAuthTab);
  }, [initialAuthTab]);

  useEffect(() => {
    if (currentView !== 'setup' || setupStep !== 2 || resendSeconds <= 0) return;
    const t = window.setInterval(() => {
      setResendSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [currentView, setupStep, resendSeconds]);

  useEffect(() => {
    if (!recipientPlaying) return;
    const timer = window.setInterval(() => {
      setRecipientSeconds((prev) => {
        if (prev >= 70) {
          setRecipientPlaying(false);
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recipientPlaying]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  if (currentView === 'site') {
    return (
      <section className="panel-enter space-y-section">
        <FuturisticHeroSection isVerifiedUser={isVerifiedUser} onNavigate={onNavigate} />
        <FuturisticBentoSection />
        <FannedArcCarouselSection />
        <section id="features" className="scroll-mt-24 space-y-gutter-lg">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Everything your family needs, <em className="italic">thoughtfully</em> connected
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            <article className="glass-card rounded-2xl p-gutter-xl space-y-gutter-sm">
              <span className="material-symbols-outlined text-light-primary" aria-hidden="true">lock</span>
              <h3 className="font-headline text-title-lg">Encrypted family vault</h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Keep documents, memories, and life lessons in one private, organized place.</p>
              <button type="button" onClick={() => onNavigate('auth', { authTab: 'signup' })} className="font-label text-label-sm text-light-primary dark:text-dark-primary">Explore the vault →</button>
            </article>
            <article id="ai-experience" className="glass-card rounded-2xl p-gutter-xl space-y-gutter-sm">
              <span className="material-symbols-outlined text-light-primary" aria-hidden="true">auto_awesome</span>
              <h3 className="font-headline text-title-lg">LegacyLens AI</h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Find meaning in photos, voice notes, and documents with a private AI companion.</p>
              <button type="button" onClick={() => onNavigate('auth', { authTab: 'signup' })} className="font-label text-label-sm text-light-primary dark:text-dark-primary">Meet LegacyLens →</button>
            </article>
            <article className="glass-card rounded-2xl p-gutter-xl space-y-gutter-sm">
              <span className="material-symbols-outlined text-light-primary" aria-hidden="true">schedule_send</span>
              <h3 className="font-headline text-title-lg">Thoughtful transfers</h3>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Choose who receives each story and when it should arrive.</p>
              <button type="button" onClick={() => onNavigate('auth', { authTab: 'signup' })} className="font-label text-label-sm text-light-primary dark:text-dark-primary">Plan a transfer →</button>
            </article>
          </div>
        </section>
        <section id="how-it-works" className="scroll-mt-24">
          <h2 className="font-headline text-headline-md text-center text-light-on-surface dark:text-dark-on-surface mb-gutter-lg">How it <em className="italic">works</em></h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {[
              ['01', 'Preserve', 'Save important memories, documents, and life lessons in your encrypted vault.'],
              ['02', 'Organize', 'Let LegacyLens AI help find the stories and meaning in what you choose to share.'],
              ['03', 'Pass it forward', 'Choose the people, moments, and safeguards that guide each future transfer.'],
            ].map(([number, title, detail]) => (
              <article key={number} className="glass-card rounded-xl p-gutter-lg flex items-start gap-gutter-md">
                <span className="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center font-label text-label-lg shrink-0 tabular-nums">{number}</span>
                <div><h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">{title}</h3><p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">{detail}</p></div>
              </article>
            ))}
          </div>
        </section>
        <EnvelopeTestimonialsSection />
      </section>
    );
  }
  if (currentView === 'security') {
    return (
      <section className="panel-enter">
        <div className="text-center max-w-2xl mx-auto py-gutter-lg">
          <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Built so you can <em className="italic">trust</em> it
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-md">
            Your family&apos;s history is deeply personal. Every layer of Digital Legacy AI is designed around consent, cryptography, and control.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg mt-gutter-lg">
          <article className="glass-card rounded-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <div className="w-12 h-12 rounded-md bg-gradient-to-br from-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                enhanced_encryption
              </span>
            </div>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              End-to-End Client-Side Encryption
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Files are encrypted on your device before they leave it. Only you—and the trustees you explicitly designate—hold the recovery keys.
            </p>
          </article>

          <article className="glass-card rounded-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <div className="w-12 h-12 rounded-md bg-gradient-to-br from-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                psychology
              </span>
            </div>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              User-Controlled AI
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              LegacyLens AI reads only what you grant permission for, item by item. Your memories and documents are never used to train external AI models.
            </p>
          </article>

          <article className="glass-card rounded-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <div className="w-12 h-12 rounded-md bg-gradient-to-br from-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                verified_user
              </span>
            </div>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Two-Trustee Posthumous Release
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Posthumous access is never triggered by guesswork. Two chosen trustees must independently confirm before locked legacy plans unlock.
            </p>
          </article>

          <article className="glass-card rounded-2xl p-gutter-xl flex flex-col gap-gutter-md">
            <div className="w-12 h-12 rounded-md bg-gradient-to-br from-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                download
              </span>
            </div>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Full Data Portability
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Export your entire vault in open formats or permanently erase your account and all backups at any moment with one confirmation.
            </p>
          </article>
        </div>
      </section>
    );
  }

  if (currentView === 'pricing') {
    const handlePickPlan = (tier: PlanTier) => {
      onSelectPlanTier(tier);
      onShowToast(`${tier} plan selected.`);
      if (isVerifiedUser) {
        onNavigate('billing');
      } else {
        onNavigate('auth', { authTab: 'signup' });
      }
    };

    return (
      <section className="panel-enter">
        <div className="text-center max-w-2xl mx-auto py-gutter-lg">
          <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
            Simple, <em className="italic">fair</em> pricing
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mt-gutter-md">
            Start preserving for free, and upgrade when your family&apos;s archive grows.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch mt-gutter-lg">
          <article className="glass-card rounded-2xl p-gutter-xl flex flex-col">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Free
            </h2>
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-gutter-sm tabular-nums">
              $0
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                /mo
              </span>
            </p>
            <ul className="space-y-gutter-sm my-gutter-lg flex-1">
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                2 GB encrypted storage
              </li>
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                1 trusted person
              </li>
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                Basic AI tagging
              </li>
            </ul>
            <button
              type="button"
              onClick={() => handlePickPlan('Free')}
              className="w-full rounded-full py-3 glass-card text-light-on-surface dark:text-dark-on-surface hover:-translate-y-0.5 transition-transform"
            >
              <span className="font-label text-label-lg">
                {profile.planTier === 'Free' ? 'Current plan · Free' : 'Start free'}
              </span>
            </button>
          </article>

          <article className="glass-card rounded-2xl p-gutter-xl flex flex-col ring-2 ring-sky-aqua">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Pro
              </h2>
              <span className="rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                Most Popular
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-gutter-sm tabular-nums">
              $9
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                /mo
              </span>
            </p>
            <ul className="space-y-gutter-sm my-gutter-lg flex-1">
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                100 GB encrypted storage
              </li>
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                5 trusted people
              </li>
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                Full LegacyLens AI companion
              </li>
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                Scheduled transfer plans
              </li>
            </ul>
            <button
              type="button"
              onClick={() => handlePickPlan('Pro')}
              className="w-full rounded-full py-3 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform"
            >
              <span className="font-label text-label-lg">
                {profile.planTier === 'Pro' ? 'Active · Pro' : 'Choose Pro'}
              </span>
            </button>
          </article>

          <article className="glass-card rounded-2xl p-gutter-xl flex flex-col">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Family
            </h2>
            <p className="font-headline text-headline-lg text-light-on-surface dark:text-dark-on-surface mt-gutter-sm tabular-nums">
              $19
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                /mo
              </span>
            </p>
            <ul className="space-y-gutter-sm my-gutter-lg flex-1">
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                1 TB encrypted storage
              </li>
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                Unlimited circle
              </li>
              <li className="flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                Shared family vault
              </li>
            </ul>
            <button
              type="button"
              onClick={() => handlePickPlan('Family')}
              className="w-full rounded-full py-3 glass-card text-light-on-surface dark:text-dark-on-surface hover:-translate-y-0.5 transition-transform"
            >
              <span className="font-label text-label-lg">
                {profile.planTier === 'Family' ? 'Active · Family' : 'Choose Family'}
              </span>
            </button>
          </article>
        </div>

        <div className="glass-card rounded-xl p-gutter-lg text-center mt-gutter-xl max-w-3xl mx-auto">
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary mr-1" aria-hidden="true">
              verified
            </span>
            Continuity Guarantee: Data and transfer plans stay protected for 12 months even if billing lapses.
          </p>
        </div>
      </section>
    );
  }

  if (currentView === 'auth') {
    return (
      <section className="panel-enter py-gutter-md">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch"
        >
          {/* Left Futuristic Security Visual Panel */}
          <div className="lg:col-span-5 relative overflow-hidden rounded-2xl p-gutter-xl bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow text-cta-ink flex flex-col justify-between min-h-[440px] shadow-lg futuristic-grid">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 rounded-full border border-white/45 orbit-spin"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 w-36 h-36 rounded-full border border-dashed border-white/60 orbit-spin-reverse"
            />

            <div className="relative z-10 flex items-center justify-between">
              <motion.div
                whileHover={{ scale: 1.08, rotate: -4 }}
                className="w-12 h-12 rounded-2xl bg-light-surface-container-lowest/85 flex items-center justify-center shadow-md border border-white"
              >
                <span className="material-symbols-outlined text-[24px] text-light-primary" aria-hidden="true">
                  shield_with_heart
                </span>
              </motion.div>
              <span className="rounded-full px-3 py-1 bg-light-surface-container-lowest/75 font-label text-label-sm flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                Zero-Trust Gate
              </span>
            </div>

            {/* Floating Futuristic Security Nodes */}
            <div className="relative z-10 my-gutter-md space-y-gutter-sm">
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.12 }}
                className="rounded-xl p-3 bg-light-surface-container-lowest/70 backdrop-blur-md border border-white/80 flex items-center gap-3 shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                  verified_user
                </span>
                <div>
                  <p className="font-title text-label-lg leading-tight">Clerk Verified Identity</p>
                  <p className="font-label text-[11px] text-cta-ink/75">
                    Real Google, Apple &amp; OTP verification only
                  </p>
                </div>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.22 }}
                className="rounded-xl p-3 bg-light-surface-container-lowest/70 backdrop-blur-md border border-white/80 flex items-center gap-3 shadow-sm"
              >
                <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                  auto_awesome
                </span>
                <div>
                  <p className="font-title text-label-lg leading-tight">LegacyLens Gemini AI</p>
                  <p className="font-label text-[11px] text-cta-ink/75">
                    Filter noise &amp; curate stories privately
                  </p>
                </div>
              </motion.div>
            </div>

            <div className="relative z-10">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-cta-ink">
                Your memories.
                <br />
                <em className="italic">Your legacy.</em>
              </h1>
              <p className="font-body text-body-md text-cta-ink/80 mt-gutter-xs">
                Authenticate with a verified account to unlock your encrypted vault.
              </p>
            </div>
          </div>

          {/* Right Animated Auth Panel */}
          <div className="lg:col-span-7 glass-card rounded-2xl p-gutter-xl flex flex-col justify-center">
            <div className="relative grid grid-cols-2 rounded-full p-1 bg-light-surface-container-low dark:bg-dark-surface-container mb-gutter-lg">
              {(['login', 'signup'] as const).map((tab) => {
                const active = authTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setAuthTab(tab)}
                    className={`relative z-10 rounded-full py-2.5 font-label text-label-lg transition-colors ${
                      active
                        ? 'text-cta-ink'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="authTabPill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-mist-aqua to-mint-glow shadow-sm -z-10"
                      />
                    )}
                    {tab === 'login' ? 'Log in' : 'Sign up'}
                  </button>
                );
              })}
            </div>

            <ClerkAuthPanel
              authTab={authTab}
              onChangeTab={setAuthTab}
              onAuthSuccess={(targetView, fullName, email) => {
                if (fullName || email) {
                  onUpdateProfile({
                    ...(fullName ? { fullName } : {}),
                    ...(email ? { email } : {}),
                  });
                }
                if (targetView === 'setup') {
                  onSetSetupStep(1);
                }
                onNavigate(targetView);
              }}
              onShowToast={onShowToast}
            />
          </div>
        </motion.div>
      </section>
    );
  }

  if (currentView === 'setup') {
    const handleOtpChange = (index: number, value: string) => {
      const char = value.slice(-1);
      const next = [...otpDigits];
      next[index] = char;
      setOtpDigits(next);
      if (char && index < 5) {
        otpRefs.current[index + 1]?.focus();
      }
    };

    return (
      <section className="panel-enter">
        <div className="max-w-2xl mx-auto py-gutter-lg">
          <div className="flex items-center justify-between gap-gutter-md mb-gutter-lg">
            <div>
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
                Secure your <em className="italic">vault</em>
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Three quick steps to personalize your profile and lock your encryption key.
              </p>
            </div>
            <span className="rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm tabular-nums whitespace-nowrap shrink-0">
              Step {setupStep} of 3
            </span>
          </div>

          {setupStep === 1 && (
            <div className="glass-card rounded-2xl p-gutter-xl space-y-gutter-md">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Tell Us About Yourself
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                <div>
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profile.fullName}
                    onChange={(e) => onUpdateProfile({ fullName: e.target.value })}
                    className="w-full rounded px-gutter-md py-2.5 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => onUpdateProfile({ phone: e.target.value })}
                    className="w-full rounded px-gutter-md py-2.5 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md tabular-nums outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Date of Birth
                  </label>
                  <input
                    type="text"
                    value={profile.dob}
                    onChange={(e) => onUpdateProfile({ dob: e.target.value })}
                    className="w-full rounded px-gutter-md py-2.5 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Country / Region
                  </label>
                  <input
                    type="text"
                    value={profile.country}
                    onChange={(e) => onUpdateProfile({ country: e.target.value })}
                    className="w-full rounded px-gutter-md py-2.5 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Address
                  </label>
                  <input
                    type="text"
                    value={profile.address}
                    onChange={(e) => onUpdateProfile({ address: e.target.value })}
                    className="w-full rounded px-gutter-md py-2.5 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => onSetSetupStep(2)}
                  className="rounded-full px-gutter-xl py-3 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform"
                >
                  <span className="font-label text-label-lg">Continue to verification</span>
                </button>
              </div>
            </div>
          )}

          {setupStep === 2 && (
            <div className="glass-card rounded-2xl p-gutter-xl space-y-gutter-lg">
              <div>
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Verify your email
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Enter the 6-digit verification code sent to {profile.email}.
                </p>
              </div>
              <div className="grid grid-cols-6 gap-gutter-sm max-w-md">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpRefs.current[index] = el;
                    }}
                    type="text"
                    maxLength={1}
                    aria-label={`Verification digit ${index + 1}`}
                    value={digit}
                    onChange={(e) => handleOtpChange(index, e.target.value)}
                    className="text-center rounded py-3.5 bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant font-headline text-title-lg tabular-nums text-light-on-surface dark:text-dark-on-surface outline-none focus:ring-2 focus:ring-light-primary"
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-label-sm font-label">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {resendSeconds > 0
                    ? `Resend code available in ${resendSeconds}s`
                    : 'Didn’t receive a code?'}
                </span>
                <button
                  type="button"
                  disabled={resendSeconds > 0}
                  onClick={() => {
                    setResendSeconds(30);
                    onShowToast(`Verification code resent to ${profile.email}.`);
                  }}
                  className="text-light-primary dark:text-dark-primary hover:underline disabled:opacity-45"
                >
                  Resend code
                </button>
              </div>
              <div className="flex items-center justify-between pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => onSetSetupStep(1)}
                  className="rounded-full px-gutter-lg py-2.5 glass-card font-label text-label-lg"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => onSetSetupStep(3)}
                  className="rounded-full px-gutter-xl py-3 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform"
                >
                  <span className="font-label text-label-lg">Verify code</span>
                </button>
              </div>
            </div>
          )}

          {setupStep === 3 && (
            <div className="glass-card rounded-2xl p-gutter-xl space-y-gutter-lg">
              <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    Save your recovery key
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                    Write down these 9 words in order. They are the only way back into your encrypted vault if you lose your device.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(RECOVERY_WORDS.join(' ')).catch(() => {});
                    onShowToast('9-word recovery phrase copied to clipboard.');
                  }}
                  className="rounded-full px-3 py-1.5 glass-card font-label text-label-sm inline-flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    content_copy
                  </span>
                  Copy
                </button>
              </div>
              <div className="grid grid-cols-3 gap-gutter-sm">
                {RECOVERY_WORDS.map((word) => (
                  <div
                    key={word}
                    className="rounded bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high p-3 text-center font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface"
                  >
                    {word}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between py-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  Require Passkey or Face ID to unlock
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={passkeyRequired}
                  onClick={onTogglePasskey}
                  className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                    passkeyRequired
                      ? 'bg-gradient-to-r from-mist-aqua to-mint-glow justify-end'
                      : 'bg-light-outline-variant dark:bg-dark-outline-variant justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-light-surface-container-lowest shadow-sm" />
                </button>
              </div>
              <div className="flex items-center justify-between text-label-sm font-label">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {resendSeconds > 0
                    ? `Resend code available in ${resendSeconds}s`
                    : 'Didn’t receive a code?'}
                </span>
                <button
                  type="button"
                  disabled={resendSeconds > 0}
                  onClick={() => {
                    setResendSeconds(30);
                    onShowToast(`Verification code resent to ${profile.email}.`);
                  }}
                  className="text-light-primary dark:text-dark-primary hover:underline disabled:opacity-45"
                >
                  Resend code
                </button>
              </div>
              <label className="flex items-center gap-3 rounded-xl p-3 bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recoveryConfirmed}
                  onChange={(e) => setRecoveryConfirmed(e.target.checked)}
                  className="w-4 h-4 accent-light-primary rounded"
                />
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                  I saved my 9-word recovery key in a safe place
                </span>
              </label>

              <div className="flex items-center justify-between pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => onSetSetupStep(2)}
                  className="rounded-full px-gutter-lg py-2.5 glass-card font-label text-label-lg"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={!recoveryConfirmed}
                  onClick={() => onNavigate('dash')}
                  className="rounded-full px-gutter-xl py-3 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform disabled:opacity-45 disabled:hover:translate-y-0"
                >
                  <span className="font-label text-label-lg">Open my vault</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // Recipient View (Distraction-free unlocked experience)
  const recipientName = transferPlan.who || 'Connor';
  const senderFirstName = profile.fullName.split(' ')[0] || 'Glenn';

  return (
    <section className="panel-enter">
      <div className="max-w-2xl mx-auto text-center py-gutter-lg space-y-gutter-lg">
        <div className="flex justify-center">
          <div className="glass-card rounded-full p-1 inline-flex gap-1">
            {(['unlocked', 'locked'] as const).map((state) => (
              <button
                key={state}
                type="button"
                onClick={() => setRecipientPreviewState(state)}
                className={
                  recipientPreviewState === state
                    ? 'rounded-full px-4 py-1.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm'
                    : 'rounded-full px-4 py-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }
              >
                {state === 'unlocked' ? 'Unlocked Milestone' : 'Locked Waiting Notice'}
              </button>
            ))}
          </div>
        </div>

        {recipientPreviewState === 'locked' ? (
          <div className="glass-card rounded-2xl p-gutter-xl space-y-gutter-md">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink shadow-sm">
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                lock_clock
              </span>
            </div>
            <span className="inline-flex items-center rounded-full px-4 py-1 bg-light-tertiary-container/50 text-light-on-tertiary-container font-label text-label-sm">
              Scheduled for {transferPlan.when}
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              A private legacy is waiting for <em className="italic">{recipientName}</em>
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md mx-auto">
              {senderFirstName} encrypted stories and wishes for you. They stay sealed until the scheduled milestone ({transferPlan.when}) or two-trustee verification completes.
            </p>
          </div>
        ) : (
          <>
            <span className="inline-flex items-center rounded-full px-4 py-1.5 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
              June 2031 · Unlocked Milestone
            </span>
        <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-light-on-surface dark:text-dark-on-surface text-balance">
          A message from <em className="italic">Dad</em>
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {senderFirstName} saved this for {recipientName}&apos;s 18th birthday ({transferPlan.when}).
        </p>

        <article className="glass-card rounded-2xl p-gutter-md text-left">
          <div className="relative rounded-xl overflow-hidden">
            <ResilientImage
              src={STITCH_IMAGES.connorBornVideo}
              alt="Glenn holding newborn Connor"
              className="w-full h-72 object-cover"
              fallbackIcon="movie"
              fallbackLabel="When you were born"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-cta-ink/75 via-transparent to-transparent flex items-end justify-between p-gutter-lg">
              <div className="flex-1 pr-4">
                <h2 className="font-headline text-title-lg text-light-surface-container-lowest">
                  When you were born
                </h2>
                <p className="font-label text-label-sm text-light-surface-container-lowest/80 tabular-nums">
                  Video · {recipientPlaying ? `${formatTimer(recipientSeconds)} / 1:10` : '1:10'}
                </p>
                {recipientPlaying && (
                  <div className="w-full max-w-xs h-1 rounded-full bg-light-surface-container-lowest/30 mt-2 overflow-hidden">
                    <div
                      className="h-full bg-mint-glow transition-all duration-300"
                      style={{ width: `${Math.min(100, (recipientSeconds / 70) * 100)}%` }}
                    />
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label={recipientPlaying ? 'Pause video message' : 'Play video message'}
                onClick={() => {
                  const next = !recipientPlaying;
                  setRecipientPlaying(next);
                  onShowToast(
                    next
                      ? `Playing video message from ${senderFirstName} (1:10)`
                      : 'Paused video message',
                  );
                }}
                className="w-12 h-12 rounded-full bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink flex items-center justify-center shadow-md hover:scale-105 transition-transform shrink-0"
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  {recipientPlaying ? 'pause' : 'play_arrow'}
                </span>
              </button>
            </div>
          </div>
          <p className="font-headline italic text-title-lg text-light-on-surface dark:text-dark-on-surface p-gutter-md">
            “When you came into my life, everything changed. Suddenly, the world felt a little brighter, my heart a little fuller...”
          </p>
        </article>

        <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('collection')}
            className="rounded-full px-gutter-xl py-3.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform"
          >
            <span className="font-label text-label-lg">Open all stories</span>
          </button>
          <button
            type="button"
            onClick={() => setReplyOpen((prev) => !prev)}
            className="rounded-full px-gutter-xl py-3.5 glass-card text-light-on-surface dark:text-dark-on-surface hover:-translate-y-0.5 transition-transform"
          >
            <span className="font-label text-label-lg">Reply to Dad&apos;s note</span>
          </button>
        </div>

        {(replyOpen || recipientReplies.length > 0) && (
          <div className="glass-card rounded-2xl p-gutter-lg text-left space-y-gutter-md">
            {recipientReplies.length > 0 && (
              <div className="space-y-gutter-xs">
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  Your saved gratitude notes
                </span>
                {recipientReplies.map((r, i) => (
                  <p
                    key={i}
                    className="rounded-xl p-3 bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 font-body text-body-md"
                  >
                    “{r}”
                  </p>
                ))}
              </div>
            )}
            {replyOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!replyDraft.trim()) return;
                  onAddRecipientReply(replyDraft);
                  setReplyDraft('');
                  setReplyOpen(false);
                  onShowToast('Your reply was saved to the family archive.');
                }}
                className="space-y-gutter-sm"
              >
                <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Write a reflection back to Dad
                </label>
                <textarea
                  rows={3}
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder="Thank you for saving this for me..."
                  className="w-full rounded-xl p-3 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setReplyOpen(false)}
                    className="rounded-full px-4 py-2 glass-card font-label text-label-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-full px-5 py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm"
                  >
                    Save reply
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
          </>
        )}
      </div>
    </section>
  );
}
