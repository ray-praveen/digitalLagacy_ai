import { ReactNode, useState } from 'react';
import { useClerkAuth } from '../context/ClerkAuthContext';
import { ViewId } from '../types/legacy';

interface PublicShellProps {
  currentView: ViewId;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: ViewId, options?: { authTab?: 'login' | 'signup'; sectionId?: string }) => void;
  children: ReactNode;
}

export function PublicShell({
  currentView,
  isDark,
  onToggleTheme,
  onNavigate,
  children,
}: PublicShellProps) {
  const { isVerifiedUser, userProfile, signOut } = useClerkAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const isRecipient = currentView === 'recipient';

  if (isRecipient) {
    return (
      <div className="relative z-10 min-h-screen flex flex-col">
        <header className="max-w-5xl w-full mx-auto px-gutter-md md:px-gutter-lg pt-gutter-lg flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('site')}
            className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-sm"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow p-1.5 flex items-center justify-center shadow-sm border border-white/80">
              <svg viewBox="0 0 24 24" className="w-full h-full" aria-hidden="true">
                <defs>
                  <linearGradient id="lMarkRec" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                    <stop offset="100%" stopColor="#E7F9F5" stopOpacity="0.82" />
                  </linearGradient>
                </defs>
                <path d="M6 3.5h4.2v12.8H18.5V20.5H6V3.5Z" fill="url(#lMarkRec)" />
              </svg>
            </span>
            <span>Digital Legacy AI</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('transfer')}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 glass-card font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:-translate-y-0.5 transition-transform"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Back to Transfer Plans</span>
          </button>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <header className="sticky top-4 z-30 mx-gutter-md md:mx-auto md:max-w-6xl md:w-full mt-gutter-md">
        <nav className="glass-card rounded-full px-gutter-lg py-3 flex items-center justify-between gap-gutter-md">
          <button
            type="button"
            onClick={() => onNavigate('site')}
            className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-sm shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow p-1.5 flex items-center justify-center shadow-sm border border-white/80">
              <svg viewBox="0 0 24 24" className="w-full h-full" aria-hidden="true">
                <defs>
                  <linearGradient id="lMarkNav" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                    <stop offset="100%" stopColor="#E7F9F5" stopOpacity="0.82" />
                  </linearGradient>
                </defs>
                <path d="M6 3.5h4.2v12.8H18.5V20.5H6V3.5Z" fill="url(#lMarkNav)" />
              </svg>
            </span>
            <span className="whitespace-nowrap">Digital Legacy AI</span>
          </button>

          <div className="hidden md:flex items-center gap-gutter-xl">
            <button
              type="button"
              onClick={() => onNavigate('site', { sectionId: 'features' })}
              className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => onNavigate('security')}
              className={`font-label text-label-lg transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'security'
                  ? 'text-light-on-surface dark:text-dark-on-surface underline underline-offset-4'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Security
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className={`font-label text-label-lg transition-colors whitespace-nowrap shrink-0 ${
                currentView === 'pricing'
                  ? 'text-light-on-surface dark:text-dark-on-surface underline underline-offset-4'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Pricing
            </button>
          </div>

          <div className="flex items-center gap-gutter-sm">
            {isVerifiedUser ? (
              <>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="hidden sm:inline-flex font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface px-3 py-2 transition-colors whitespace-nowrap shrink-0"
                >
                  Sign out
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('dash')}
                  className="whitespace-nowrap shrink-0 rounded-full px-gutter-md md:px-gutter-lg py-2 md:py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform duration-state-change"
                >
                  <span className="font-label text-label-lg">
                    Open vault{userProfile?.fullName ? ` · ${userProfile.fullName.split(' ')[0]}` : ''}
                  </span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('auth', { authTab: 'login' })}
                  className="hidden sm:inline-flex font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface px-3 py-2 transition-colors whitespace-nowrap shrink-0"
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth', { authTab: 'signup' })}
                  className="whitespace-nowrap shrink-0 rounded-full px-gutter-md md:px-gutter-lg py-2 md:py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform duration-state-change"
                >
                  <span className="font-label text-label-lg">Get started</span>
                </button>
              </>
            )}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden w-9 h-9 rounded-full bg-light-surface-container-lowest/70 dark:bg-dark-surface-container-high flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="md:hidden mt-2 glass-card rounded-2xl p-gutter-md flex flex-col gap-gutter-xs">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('site', { sectionId: 'features' });
              }}
              className="text-left px-3 py-2 rounded-xl font-label text-label-lg hover:bg-light-surface-container-lowest/60"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('security');
              }}
              className="text-left px-3 py-2 rounded-xl font-label text-label-lg hover:bg-light-surface-container-lowest/60"
            >
              Security
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('pricing');
              }}
              className="text-left px-3 py-2 rounded-xl font-label text-label-lg hover:bg-light-surface-container-lowest/60"
            >
              Pricing
            </button>
            {isVerifiedUser ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onNavigate('dash');
                  }}
                  className="text-left px-3 py-2 rounded-xl font-label text-label-lg hover:bg-light-surface-container-lowest/60"
                >
                  Open vault
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void signOut();
                  }}
                  className="text-left px-3 py-2 rounded-xl font-label text-label-lg hover:bg-light-surface-container-lowest/60"
                >
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate('auth', { authTab: 'login' });
                }}
                className="text-left px-3 py-2 rounded-xl font-label text-label-lg hover:bg-light-surface-container-lowest/60"
              >
                Log in
              </button>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-gutter-md md:px-gutter-lg py-gutter-xl">
        {children}
      </main>

      <footer className="max-w-6xl w-full mx-auto px-gutter-md md:px-gutter-lg pt-gutter-xl pb-4 overflow-hidden">
        <div className="glass-card rounded-2xl p-gutter-xl pb-0 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-gutter-xl">
            <div className="md:col-span-5 space-y-gutter-sm">
              <div className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-sm">
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow p-1.5 flex items-center justify-center shadow-sm border border-white/80">
                  <svg viewBox="0 0 24 24" className="w-full h-full" aria-hidden="true">
                    <path d="M6 3.5h4.2v12.8H18.5V20.5H6V3.5Z" fill="#FFFFFF" />
                  </svg>
                </span>
                <span>Digital Legacy AI</span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
                Digital Legacy AI is the encrypted family vault &amp; LegacyLens AI companion built to preserve what matters and pass it forward.
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-3 gap-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <div className="space-y-2 flex flex-col items-start">
                <span className="text-light-on-surface dark:text-dark-on-surface font-semibold mb-1">
                  Product
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('site', { sectionId: 'features' })}
                  className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                >
                  Legacy Vault
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('site', { sectionId: 'ai-experience' })}
                  className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                >
                  LegacyLens AI
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('recipient')}
                  className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                >
                  Recipient View
                </button>
              </div>

              <div className="space-y-2 flex flex-col items-start">
                <span className="text-light-on-surface dark:text-dark-on-surface font-semibold mb-1">
                  Trust &amp; Plans
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('security')}
                  className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                >
                  Security
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('pricing')}
                  className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                >
                  Pricing
                </button>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                >
                  Privacy
                </button>
              </div>

              <div className="space-y-2 flex flex-col items-start">
                <span className="text-light-on-surface dark:text-dark-on-surface font-semibold mb-1">
                  Preferences
                </span>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                >
                  Terms
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="Toggle theme appearance"
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface"
                >
                  <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                    {isDark ? 'light_mode' : 'dark_mode'}
                  </span>
                  <span>{isDark ? 'Light' : 'Dark'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Oversized Futuristic Brand Wordmark (Inspired by reference video 00:15-00:17) */}
          <div
            aria-hidden="true"
            className="select-none pointer-events-none pt-2 -mb-4 md:-mb-7 text-center overflow-hidden"
          >
            <p className="font-headline font-medium tracking-tight text-[44px] sm:text-[72px] md:text-[104px] lg:text-[124px] leading-none bg-gradient-to-r from-[#006783]/85 via-[#439FC9]/75 to-[#0A6B58]/80 dark:from-[#A4E3FF]/75 dark:via-[#7CC8E8]/60 dark:to-[#8FE0C8]/75 bg-clip-text text-transparent">
              Digital Legacy AI
            </p>
          </div>
        </div>
      </footer>

      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLegalModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-cta-ink/40 backdrop-blur-sm"
        >
          <div className="glass-card rounded-2xl p-gutter-xl max-w-lg w-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 space-y-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg">
                {legalModal === 'privacy' ? 'Privacy Commitment' : 'Terms of Stewardship'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {legalModal === 'privacy'
                ? 'Your memories, documents, and voice notes are encrypted on your device before upload. LegacyLens AI only processes items you explicitly permit, and your family archive is never used to train external AI models.'
                : 'You retain 100% ownership of every story, document, and transfer rule stored in Digital Legacy AI. Even if billing lapses, your archive and scheduled transfer plans stay preserved for 12 months.'}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-full px-gutter-lg py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
