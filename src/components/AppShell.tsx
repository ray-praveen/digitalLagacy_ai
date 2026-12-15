import { ReactNode, useMemo, useState } from 'react';
import { useClerkAuth } from '../context/ClerkAuthContext';
import { LegacyVaultState, LibrarySubView, ViewId } from '../types/legacy';
import { ResilientImage } from './ResilientImage';

interface AppShellProps {
  currentView: ViewId;
  vault: LegacyVaultState;
  onNavigate: (view: ViewId) => void;
  onSelectCollection: (collectionId: string) => void;
  onSelectLibrarySubView: (subView: LibrarySubView) => void;
  onOpenUpload: (step?: 1 | 2 | 3, presetLabel?: string) => void;
  children: ReactNode;
}

export function AppShell({
  currentView,
  vault,
  onNavigate,
  onSelectCollection,
  onSelectLibrarySubView,
  onOpenUpload,
  children,
}: AppShellProps) {
  const { userProfile, signOut } = useClerkAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const activeSideNav = currentView === 'collection' ? 'library' : currentView;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: {
      id: string;
      title: string;
      subtitle: string;
      icon: string;
      action: () => void;
    }[] = [];

    vault.collections.forEach((col) => {
      if (col.title.toLowerCase().includes(q) || col.subtitle.toLowerCase().includes(q)) {
        results.push({
          id: `col-${col.id}`,
          title: col.title,
          subtitle: `Collection · ${col.countLabel}`,
          icon: col.icon,
          action: () => {
            if (col.targetSubView) {
              onSelectLibrarySubView(col.targetSubView);
              onNavigate('library');
            } else {
              onSelectCollection(col.id);
              onNavigate(col.targetView ?? 'collection');
            }
            setSearchQuery('');
          },
        });
      }
    });

    vault.documents.forEach((doc) => {
      if (doc.title.toLowerCase().includes(q) || doc.category.toLowerCase().includes(q)) {
        results.push({
          id: `doc-${doc.id}`,
          title: doc.title,
          subtitle: `Documents Vault · ${doc.meta}`,
          icon: 'description',
          action: () => {
            onSelectLibrarySubView('documents');
            onNavigate('library');
            setSearchQuery('');
          },
        });
      }
    });

    vault.mediaItems.forEach((item) => {
      if (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.peopleTags?.some((p) => p.toLowerCase().includes(q))
      ) {
        results.push({
          id: `media-${item.id}`,
          title: item.title,
          subtitle: `${item.mediaType} · ${item.subtitle}`,
          icon: item.mediaType === 'Video' ? 'movie' : 'photo',
          action: () => {
            onSelectCollection(item.collectionId);
            onNavigate('collection');
            setSearchQuery('');
          },
        });
      }
    });

    vault.circleMembers.forEach((member) => {
      if (
        member.name.toLowerCase().includes(q) ||
        member.relationship.toLowerCase().includes(q)
      ) {
        results.push({
          id: `circle-${member.id}`,
          title: member.name,
          subtitle: `Circle · ${member.relationship} · ${member.releaseCondition}`,
          icon: 'group',
          action: () => {
            onNavigate('circle');
            setSearchQuery('');
          },
        });
      }
    });

    return results.slice(0, 6);
  }, [searchQuery, vault, onNavigate, onSelectCollection, onSelectLibrarySubView]);

  const navItems: { id: ViewId; icon: string; label: string }[] = [
    { id: 'dash', icon: 'home', label: 'Home' },
    { id: 'library', icon: 'auto_stories', label: 'Library' },
    { id: 'companion', icon: 'auto_awesome', label: 'AI Companion' },
    { id: 'circle', icon: 'group', label: 'Your Circle' },
    { id: 'transfer', icon: 'schedule_send', label: 'Transfer Plans' },
    { id: 'billing', icon: 'payments', label: 'Billing & Plans' },
    { id: 'settings', icon: 'verified_user', label: 'Settings & Trust' },
  ];

  return (
    <div className="relative z-10 min-h-screen flex flex-col md:flex-row">
      {/* Persistent Frosted-Glass Left Sidebar (Desktop) */}
      <aside className="hidden md:flex md:w-64 shrink-0 flex-col glass-card rounded-none border-y-0 border-l-0 p-gutter-lg min-h-screen sticky top-0">
        <button
          type="button"
          onClick={() => onNavigate('site')}
          className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface flex items-center gap-gutter-sm mb-gutter-xl px-2 text-left"
        >
          <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow p-1.5 flex items-center justify-center shadow-sm border border-white/80 shrink-0">
            <svg viewBox="0 0 24 24" className="w-full h-full" aria-hidden="true">
              <path d="M6 3.5h4.2v12.8H18.5V20.5H6V3.5Z" fill="#FFFFFF" />
            </svg>
          </span>
          <span className="whitespace-nowrap">Digital Legacy AI</span>
        </button>

        <nav className="flex flex-col gap-gutter-xs flex-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const isActive = activeSideNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'library') {
                    onSelectLibrarySubView('collections');
                  }
                  onNavigate(item.id);
                }}
                className={
                  isActive
                    ? 'flex items-center gap-gutter-md px-gutter-md py-3 rounded-xl font-label text-label-lg text-left transition-all bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm whitespace-nowrap'
                    : 'flex items-center gap-gutter-md px-gutter-md py-3 rounded-xl font-label text-label-lg text-left transition-all text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-lowest/50 dark:hover:bg-dark-surface-container-high/50 whitespace-nowrap'
                }
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => onOpenUpload(1)}
          className="w-full rounded-full py-3 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform flex items-center justify-center gap-gutter-xs mt-gutter-lg"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">Upload</span>
        </button>

        <button
          type="button"
          onClick={() => void signOut()}
          className="w-full rounded-full py-2.5 glass-card text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface font-label text-label-sm flex items-center justify-center gap-1.5 mt-gutter-sm"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            logout
          </span>
          <span>Sign out</span>
        </button>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-0">
        <header className="px-gutter-md md:px-gutter-xl pt-gutter-lg pb-gutter-sm flex items-center justify-between gap-gutter-md">
          <div className="relative flex-1 max-w-lg">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memories, documents, or ask LegacyLens AI..."
              className="w-full rounded-full pl-11 pr-gutter-md py-2.5 glass-card text-light-on-surface dark:text-dark-on-surface font-body text-body-md placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-2 focus:ring-light-primary border-0 outline-none"
            />
            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-2 glass-card rounded-2xl p-2 shadow-xl z-40">
                {searchResults.length > 0 ? (
                  <ul className="divide-y divide-light-outline-variant/25 dark:divide-dark-outline-variant/25">
                    {searchResults.map((result) => (
                      <li key={result.id}>
                        <button
                          type="button"
                          onMouseDown={result.action}
                          className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-light-surface-container-lowest/75 dark:hover:bg-dark-surface-container-high/75 flex items-center gap-3 transition-colors"
                        >
                          <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                            {result.icon}
                          </span>
                          <div className="min-w-0">
                            <p className="font-title text-body-md font-semibold truncate">
                              {result.title}
                            </p>
                            <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                              {result.subtitle}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <button
                    type="button"
                    onMouseDown={() => {
                      setSearchQuery('');
                      onNavigate('companion');
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-light-surface-container-lowest/75 flex items-center gap-2 font-body text-body-md text-light-primary dark:text-dark-primary"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      auto_awesome
                    </span>
                    Ask LegacyLens AI Companion about &ldquo;{searchQuery}&rdquo;
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0 relative">
            {userProfile && (
              <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-light-secondary-container/80 text-light-on-secondary-container font-label text-label-sm">
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  verified_user
                </span>
                <span>{userProfile.providerLabel} verified</span>
              </span>
            )}
            <button
              type="button"
              aria-label="Notifications"
              aria-expanded={notifOpen}
              onClick={() => setNotifOpen((prev) => !prev)}
              className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-light-on-surface dark:text-dark-on-surface relative"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
              <span className="w-2 h-2 rounded-full bg-light-secondary absolute top-2.5 right-2.5" />
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 glass-card rounded-2xl p-gutter-md shadow-xl z-40 space-y-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md">Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    Close
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onSelectCollection('memories');
                    onNavigate('collection');
                  }}
                  className="w-full text-left rounded-xl p-3 bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 hover:bg-light-surface-container-lowest transition-colors"
                >
                  <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                    LegacyLens AI
                  </p>
                  <p className="font-body text-body-md mt-0.5">
                    14 new photos from summer 2025 ready for “Family road trips”.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigate('companion');
                  }}
                  className="w-full text-left rounded-xl p-3 bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 hover:bg-light-surface-container-lowest transition-colors"
                >
                  <p className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                    AI Summary Ready
                  </p>
                  <p className="font-body text-body-md mt-0.5">
                    Your 3-week RV trip draft is waiting in AI Companion.
                  </p>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Open profile and settings"
              className="w-10 h-10 rounded-full overflow-hidden border-2 border-light-surface-container-lowest"
            >
              <ResilientImage
                src={vault.profile.avatarUrl}
                alt={vault.profile.fullName}
                className="w-full h-full object-cover"
                fallbackIcon="person"
              />
            </button>
          </div>
        </header>

        <main className="flex-1 px-gutter-md md:px-gutter-xl py-gutter-md max-w-5xl w-full">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 glass-card rounded-none border-x-0 border-b-0 px-2 py-2 flex items-center justify-around"
        aria-label="Mobile workspace navigation"
      >
        <button
          type="button"
          onClick={() => onNavigate('dash')}
          className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-full font-label text-label-sm ${
            currentView === 'dash'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            home
          </span>
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onSelectLibrarySubView('collections');
            onNavigate('library');
          }}
          className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-full font-label text-label-sm ${
            currentView === 'library' || currentView === 'collection'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            auto_stories
          </span>
          <span>Legacy</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenUpload(1)}
          aria-label="Upload"
          className="w-11 h-11 rounded-full bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink flex items-center justify-center shadow-md -mt-4"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            add
          </span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('companion')}
          className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-full font-label text-label-sm ${
            currentView === 'companion'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            auto_awesome
          </span>
          <span>AI</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('circle')}
          className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-full font-label text-label-sm ${
            currentView === 'circle' || currentView === 'transfer' || currentView === 'settings'
              ? 'text-light-primary dark:text-dark-primary'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            group
          </span>
          <span>Circle</span>
        </button>
      </nav>
    </div>
  );
}
