import { useEffect, useRef, useState } from 'react';
import { useClerkAuth } from '../../context/ClerkAuthContext';
import { STITCH_IMAGES } from '../../data/initialVault';
import {
  DocumentCategory,
  GuidedActionItem,
  LegacyVaultState,
  LibraryCategory,
  LibrarySubView,
  PersonalWish,
  VaultDocument,
  ViewId,
} from '../../types/legacy';
import { ResilientImage } from '../ResilientImage';

interface DashboardViewProps {
  vault: LegacyVaultState;
  onNavigate: (view: ViewId) => void;
  onSelectCollection: (collectionId: string) => void;
  onSelectLibrarySubView: (subView: LibrarySubView) => void;
  onOpenUpload: (step?: 1 | 2 | 3, presetLabel?: string) => void;
  onAcceptSmartAlbum: () => void;
  onCompleteGuidedAction: (actionId: GuidedActionItem['id'], noteText: string) => void;
  onUpdateQuote: (quote: string) => void;
  onShowToast: (msg: string) => void;
}

type DashFilter = 'All' | 'Story' | 'Wishes' | 'Values' | 'Documents';

export function DashboardView({
  vault,
  onNavigate,
  onSelectCollection,
  onSelectLibrarySubView,
  onOpenUpload,
  onAcceptSmartAlbum,
  onCompleteGuidedAction,
  onUpdateQuote,
  onShowToast,
}: DashboardViewProps) {
  const { getBearerToken } = useClerkAuth();
  const [dashFilter, setDashFilter] = useState<DashFilter>('All');
  const [editingQuote, setEditingQuote] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState(vault.profile.personalQuote);
  const [rvSummaryOpen, setRvSummaryOpen] = useState(false);
  const [actionsDrawerOpen, setActionsDrawerOpen] = useState(false);
  const [activeActionId, setActiveActionId] = useState<GuidedActionItem['id'] | null>(null);
  const [actionNoteDraft, setActionNoteDraft] = useState('');
  const [refreshingSuggestions, setRefreshingSuggestions] = useState(false);
  const [aiOverrides, setAiOverrides] = useState<
    Array<{ orbLabel: string; actionTitle: string; prompt: string }> | null
  >(null);

  const displayedGuidedActions = vault.guidedActions.map((act, idx) =>
    aiOverrides?.[idx] ? { ...act, ...aiOverrides[idx] } : act,
  );

  const handleAskLegacyLensSuggest = async () => {
    if (refreshingSuggestions || !vault.security.aiCanRead) return;
    setRefreshingSuggestions(true);
    try {
      const token = await getBearerToken();
      const res = await fetch('/api/legacylens/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          mode: 'dashboard_suggestions',
          userName: vault.profile.fullName,
          existingCollections: vault.collections.map((c) => c.title),
          circleNames: vault.circleMembers.map((m) => m.name),
        }),
      });
      const data = (await res.json()) as {
        suggestions?: Array<{ orbLabel: string; actionTitle: string; prompt: string }>;
        error?: string;
      };
      if (!res.ok || !data.suggestions?.length) {
        onShowToast(data.error || 'Configure GEMINI_API_KEY in .env.local for live AI suggestions.');
      } else {
        setAiOverrides(data.suggestions);
        onShowToast('LegacyLens Gemini AI refreshed your 3 suggested actions.');
      }
    } catch {
      onShowToast('Unable to reach LegacyLens AI right now.');
    } finally {
      setRefreshingSuggestions(false);
    }
  };

  const firstName = vault.profile.fullName.split(' ')[0] || 'Glenn';
  const checklist = vault.completedChecklist;
  const completedCount = [
    checklist.addedMemory,
    checklist.invitedTrustee,
    checklist.setConnorsPlan,
  ].filter(Boolean).length;
  const completenessPercent = checklist.setConnorsPlan
    ? 100
    : completedCount === 2
      ? 68
      : Math.round((completedCount / 3) * 100);

  return (
    <section className="panel-enter space-y-gutter-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Hello, <em className="italic">{firstName}</em>
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Your <em className="font-headline italic">Legacy</em> at a glance
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenUpload(1)}
          className="rounded-full px-gutter-lg py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform flex items-center gap-gutter-xs"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">Upload</span>
        </button>
      </div>

      {/* Category Filter Chips at Top */}
      <div className="flex flex-wrap items-center gap-gutter-sm" role="tablist" aria-label="Dashboard category filter">
        {(['All', 'Story', 'Wishes', 'Values', 'Documents'] as DashFilter[]).map((chip) => {
          const active = dashFilter === chip;
          return (
            <button
              key={chip}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDashFilter(chip)}
              className={
                active
                  ? 'rounded-full px-4 py-1.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm'
                  : 'rounded-full px-4 py-1.5 glass-card font-label text-label-sm hover:-translate-y-0.5 transition-transform'
              }
            >
              {chip}
            </button>
          );
        })}
      </div>

      {/* Personal Quote Banner Card */}
      <article className="glass-card rounded-2xl p-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
        <div className="space-y-1 flex-1">
          {editingQuote ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (quoteDraft.trim()) {
                  onUpdateQuote(quoteDraft.trim());
                  onShowToast('Personal legacy quote updated.');
                }
                setEditingQuote(false);
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={quoteDraft}
                onChange={(e) => setQuoteDraft(e.target.value)}
                className="flex-1 min-w-[220px] rounded-xl px-3 py-2 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 font-headline italic text-title-lg outline-none"
              />
              <button
                type="submit"
                className="rounded-full px-4 py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm"
              >
                Save
              </button>
            </form>
          ) : (
            <p className="font-headline italic text-title-lg md:text-headline-md text-light-on-surface dark:text-dark-on-surface">
              “{vault.profile.personalQuote}”
            </p>
          )}
          <p className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
            Shared with Brittney &amp; the kids
          </p>
        </div>
        {!editingQuote && (
          <button
            type="button"
            onClick={() => {
              setQuoteDraft(vault.profile.personalQuote);
              setEditingQuote(true);
            }}
            className="rounded-full px-4 py-2 glass-card font-label text-label-sm shrink-0 self-start md:self-center"
          >
            Edit quote
          </button>
        )}
      </article>

      {/* Legacy Completeness Card (68% + 3-Step Interactive Checklist) */}
      <article className="glass-card rounded-2xl p-gutter-xl">
        <div className="flex items-center justify-between gap-gutter-md mb-gutter-sm">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Legacy completeness
          </h2>
          <span className="font-title text-title-md text-light-primary dark:text-dark-primary tabular-nums">
            {completenessPercent}%
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container overflow-hidden mb-gutter-md">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-aqua via-mist-aqua to-mint-glow transition-all duration-500"
            style={{ width: `${completenessPercent}%` }}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
          <button
            type="button"
            onClick={() => onOpenUpload(1, 'Photos')}
            className="rounded-xl p-3 bg-light-surface-container-lowest/60 dark:bg-dark-surface-container/60 flex items-center gap-gutter-sm text-left hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
              check_circle
            </span>
            <span className="font-body text-body-md">1. Add your first memory</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('circle')}
            className="rounded-xl p-3 bg-light-surface-container-lowest/60 dark:bg-dark-surface-container/60 flex items-center gap-gutter-sm text-left hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
              check_circle
            </span>
            <span className="font-body text-body-md">2. Add someone to your Circle</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('transfer')}
            className="rounded-xl p-3 bg-light-surface-container-lowest/60 dark:bg-dark-surface-container/60 flex items-center gap-gutter-sm text-left hover:bg-light-surface-container-lowest dark:hover:bg-dark-surface-container-high transition-colors"
          >
            <span
              className={`material-symbols-outlined text-[18px] ${
                checklist.setConnorsPlan
                  ? 'text-light-secondary dark:text-dark-secondary'
                  : 'text-light-outline dark:text-dark-outline'
              }`}
              aria-hidden="true"
            >
              {checklist.setConnorsPlan ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span className="font-body text-body-md">3. Choose who gets what, and when</span>
          </button>
        </div>
      </article>

      {/* Floating Glowing Orb Canvas & Actions List Trigger */}
      <div className="glass-card rounded-2xl p-gutter-xl space-y-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
              auto_awesome
            </span>
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              We&apos;ve suggested {vault.guidedActions.length} actions for your legacy
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              disabled={refreshingSuggestions}
              onClick={() => void handleAskLegacyLensSuggest()}
              className="rounded-full px-4 py-1.5 glass-card font-label text-label-sm inline-flex items-center gap-1 hover:-translate-y-0.5 transition-transform disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[15px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                auto_awesome
              </span>
              <span>{refreshingSuggestions ? 'Thinking…' : 'Refresh with Gemini'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveActionId(displayedGuidedActions[0]?.id ?? 'military');
                setActionsDrawerOpen(true);
              }}
              className="rounded-full px-4 py-1.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm hover:-translate-y-0.5 transition-transform"
            >
              Open Actions list
            </button>
            <button
              type="button"
              onClick={() => onNavigate('companion')}
              className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
            >
              Open AI Companion
            </button>
          </div>
        </div>

        {/* Luminous Floating Glowing Orbs Stage */}
        <div className="relative rounded-2xl overflow-hidden min-h-[250px] p-gutter-lg bg-gradient-to-br from-[#D8EEF7]/90 via-[#E7F6F5]/85 to-[#C7EDE4]/90 dark:from-[#12242F] dark:via-[#142B33] dark:to-[#112A2A] border border-white/80 dark:border-dark-outline-variant/40 flex flex-col justify-between">
          <div className="flex justify-center">
            <span className="glass-card rounded-full px-4 py-1.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface shadow-sm">
              We&apos;ve suggested 3 actions for your legacy
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg items-center py-gutter-md">
            {displayedGuidedActions.map((action, index) => {
              const matchesFilter =
                dashFilter === 'All' ||
                (action.id === 'military' && (dashFilter === 'Story' || dashFilter === 'Values')) ||
                (action.id === 'money' && dashFilter === 'Documents') ||
                (action.id === 'safe' && (dashFilter === 'Documents' || dashFilter === 'Wishes'));
              const orbGradient =
                action.orbTone === 'sky'
                  ? 'from-[#A5DDF7] via-[#7CC8E8] to-[#3B7CC4]'
                  : action.orbTone === 'silver'
                    ? 'from-[#F8FCFE] via-[#D8E7EE] to-[#9EB4C2]'
                    : 'from-[#E4FAF3] via-[#9EEFD7] to-[#6BC7AA]';
              const verticalOffset =
                index === 0 ? 'sm:translate-y-4' : index === 1 ? 'sm:-translate-y-4' : 'sm:translate-y-6';

              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => {
                    setActiveActionId(action.id);
                    setActionNoteDraft(action.savedNote ?? '');
                    setActionsDrawerOpen(true);
                  }}
                  className={`orb-float flex flex-col items-center gap-2.5 text-center group transition-opacity ${verticalOffset} ${
                    matchesFilter ? 'opacity-100' : 'opacity-45 hover:opacity-90'
                  }`}
                  style={{ animationDelay: `${index * 1.1}s` }}
                >
                  <span className="font-title text-label-lg text-light-on-surface dark:text-dark-on-surface max-w-[140px]">
                    {action.orbLabel}
                  </span>
                  <span
                    className={`relative w-14 h-14 rounded-full bg-gradient-to-br ${orbGradient} flex items-center justify-center shadow-[0_10px_28px_rgba(18,32,43,0.14)] border border-white/85 group-hover:scale-110 transition-transform`}
                  >
                    <span className="material-symbols-outlined text-[20px] text-white drop-shadow-sm" aria-hidden="true">
                      {action.completed ? 'check' : 'auto_awesome'}
                    </span>
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {action.completed ? 'Saved to vault' : action.actionTitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md pt-1">
          <div className="rounded-xl p-gutter-md bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div>
              <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                Smart album suggestion
              </span>
              <p className="font-body text-body-md mt-0.5">
                14 new photos from summer 2025 — Add to Family road trips?
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!vault.smartAlbumAdded ? (
                <button
                  type="button"
                  onClick={() => {
                    onAcceptSmartAlbum();
                    onShowToast('14 summer 2025 photos added to Family road trips.');
                  }}
                  className="rounded-full px-4 py-1.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm"
                >
                  Add photos
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCollection('memories');
                    onNavigate('collection');
                  }}
                  className="rounded-full px-4 py-1.5 glass-card font-label text-label-sm"
                >
                  Added · View
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl p-gutter-md bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
            <div>
              <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                AI Summary ready
              </span>
              <p className="font-body text-body-md mt-0.5">
                AI Summary ready for your 3-week RV trip
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRvSummaryOpen((prev) => !prev)}
              className="rounded-full px-4 py-1.5 glass-card font-label text-label-sm shrink-0"
            >
              {rvSummaryOpen ? 'Hide summary' : 'Read summary'}
            </button>
          </div>
        </div>

        {rvSummaryOpen && (
          <div className="rounded-xl p-gutter-md bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 space-y-gutter-sm">
            <p className="font-body text-body-md">
              <strong>3-Week RV Trip Summary:</strong> Spanning Evanston, Lake Michigan dunes, and Toronto in July 2025. Key highlights include the lantern card game during the summer storm and Connor&apos;s first ferry crossing.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('companion')}
                className="rounded-full px-4 py-1.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm"
              >
                Refine in AI Companion
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectCollection('memories');
                  onNavigate('collection');
                }}
                className="rounded-full px-4 py-1.5 glass-card font-label text-label-sm"
              >
                Open Family road trips
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick-Open Featured Story Cards */}
      <div>
        <div className="flex items-center justify-between mb-gutter-sm">
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Featured stories
          </h2>
          <button
            type="button"
            onClick={() => {
              onSelectLibrarySubView('collections');
              onNavigate('library');
            }}
            className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
          >
            Browse all in Library
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
          {(dashFilter === 'All' || dashFilter === 'Story' || dashFilter === 'Values') && (
            <button
              type="button"
              onClick={() => {
                onSelectCollection('memories');
                onNavigate('collection');
              }}
              className="glass-card rounded-2xl p-gutter-md text-left hover:-translate-y-0.5 transition-transform flex flex-col sm:flex-row gap-gutter-md items-center"
            >
              <ResilientImage
                src={STITCH_IMAGES.familyMichigan}
                alt="Family road trips"
                className="w-full sm:w-36 h-32 object-cover rounded-xl shrink-0"
                fallbackIcon="luggage"
              />
              <div className="space-y-1.5 flex-1">
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary tabular-nums">
                  4 videos · 3 voice notes · 19 photos
                </span>
                <h3 className="font-headline text-title-lg">
                  Family road <em className="italic">trips</em>
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Jumping in the RV, Lake Michigan dunes, and Toronto stops.
                </p>
                <span className="inline-flex items-center rounded-full px-3.5 py-1 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm mt-1">
                  Explore
                </span>
              </div>
            </button>
          )}

          {(dashFilter === 'All' || dashFilter === 'Story' || dashFilter === 'Wishes') && (
            <button
              type="button"
              onClick={() => {
                onSelectCollection('family-stories');
                onNavigate('collection');
              }}
              className="glass-card rounded-2xl p-gutter-md text-left hover:-translate-y-0.5 transition-transform flex flex-col sm:flex-row gap-gutter-md items-center"
            >
              <ResilientImage
                src={STITCH_IMAGES.connorBornVideo}
                alt="Becoming a parent"
                className="w-full sm:w-36 h-32 object-cover rounded-xl shrink-0"
                fallbackIcon="favorite"
              />
              <div className="space-y-1">
                <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                  Family Stories · 9 stories
                </span>
                <h3 className="font-headline text-title-lg">
                  Becoming a <em className="italic">parent</em>
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  When Connor was born, voice reflections, and notes for Ava.
                </p>
              </div>
            </button>
          )}

          {dashFilter === 'Documents' && (
            <button
              type="button"
              onClick={() => {
                onSelectLibrarySubView('documents');
                onNavigate('library');
              }}
              className="glass-card rounded-2xl p-gutter-md text-left hover:-translate-y-0.5 transition-transform flex items-center justify-between md:col-span-2"
            >
              <div>
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  Documents Vault · {vault.documents.length} key records
                </span>
                <h3 className="font-headline text-title-lg mt-1">
                  Will &amp; testament, Home deed, Insurance policies
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Open encrypted Documents Vault to review status and sharing.
                </p>
              </div>
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                chevron_right
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Actions List Drawer / Modal ("Let's shape your story") */}
      {actionsDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Actions list"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActionsDrawerOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-cta-ink/35 backdrop-blur-sm"
        >
          <div className="glass-card rounded-2xl p-gutter-xl max-w-xl w-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 space-y-gutter-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  Actions list
                </h2>
                <p className="font-title text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  Let&apos;s shape your story
                </p>
              </div>
              <button
                type="button"
                aria-label="Close actions list"
                onClick={() => setActionsDrawerOpen(false)}
                className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="divide-y divide-light-outline-variant/30 dark:divide-dark-outline-variant/30 rounded-2xl overflow-hidden bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/60 border border-white/80 dark:border-dark-outline-variant/40">
              {displayedGuidedActions.map((action) => {
                const isSelected = activeActionId === action.id;
                const miniOrb =
                  action.orbTone === 'sky'
                    ? 'from-[#A5DDF7] to-[#3B7CC4]'
                    : action.orbTone === 'silver'
                      ? 'from-[#F8FCFE] to-[#9EB4C2]'
                      : 'from-[#E4FAF3] to-[#6BC7AA]';
                return (
                  <div key={action.id} className="p-gutter-md space-y-gutter-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveActionId(isSelected ? null : action.id);
                        setActionNoteDraft(action.savedNote ?? '');
                      }}
                      className="w-full flex items-center justify-between gap-gutter-md text-left"
                    >
                      <div className="flex items-start gap-gutter-md">
                        <span
                          className={`w-9 h-9 rounded-full bg-gradient-to-br ${miniOrb} flex items-center justify-center shrink-0 mt-0.5 shadow-sm`}
                        >
                          <span className="material-symbols-outlined text-[16px] text-white" aria-hidden="true">
                            {action.completed ? 'check' : 'auto_awesome'}
                          </span>
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                              {action.actionTitle}
                            </span>
                            {action.completed && (
                              <span className="rounded-full px-2.5 py-0.5 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                                Saved
                              </span>
                            )}
                          </div>
                          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                            {action.prompt}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`material-symbols-outlined text-[20px] text-light-on-surface-variant transition-transform ${
                          isSelected ? 'rotate-90' : ''
                        }`}
                        aria-hidden="true"
                      >
                        chevron_right
                      </span>
                    </button>

                    {isSelected && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!actionNoteDraft.trim()) return;
                          onCompleteGuidedAction(action.id, actionNoteDraft);
                          onShowToast(`Saved "${action.orbLabel}" to your encrypted vault.`);
                          setActiveActionId(null);
                        }}
                        className="pl-12 pt-1 space-y-gutter-sm"
                      >
                        <textarea
                          rows={3}
                          required
                          value={actionNoteDraft}
                          onChange={(e) => setActionNoteDraft(e.target.value)}
                          placeholder={`Write your thoughts for "${action.orbLabel}"...`}
                          className="w-full rounded-xl p-3 bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/60 font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActionsDrawerOpen(false);
                              onOpenUpload(1, action.targetMediaType);
                            }}
                            className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                          >
                            Or attach a file / voice recording
                          </button>
                          <button
                            type="submit"
                            className="rounded-full px-5 py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm"
                          >
                            Save to Vault
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

interface LibraryViewProps {
  vault: LegacyVaultState;
  activeSubView: LibrarySubView;
  onChangeSubView: (subView: LibrarySubView) => void;
  onNavigate: (view: ViewId) => void;
  onSelectCollection: (collectionId: string) => void;
  onOpenUpload: (step?: 1 | 2 | 3, presetLabel?: string) => void;
  onAddWish: (wish: Omit<PersonalWish, 'id'>) => void;
  onToggleWishesReminder: () => void;
  onShowToast: (msg: string) => void;
}

const LIBRARY_FILTERS: { id: LibraryCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'story', label: 'Story' },
  { id: 'wishes', label: 'Wishes' },
  { id: 'values', label: 'Values' },
  { id: 'memories', label: 'Memories' },
  { id: 'documents', label: 'Documents' },
  { id: 'knowledge', label: 'Knowledge' },
];

export function LibraryView({
  vault,
  activeSubView,
  onChangeSubView,
  onNavigate,
  onSelectCollection,
  onOpenUpload,
  onAddWish,
  onToggleWishesReminder,
  onShowToast,
}: LibraryViewProps) {
  const [activeCategory, setActiveCategory] = useState<LibraryCategory>('all');
  const [docFilter, setDocFilter] = useState<DocumentCategory>('All');
  const [selectedDoc, setSelectedDoc] = useState<VaultDocument | null>(null);
  const [creatingWish, setCreatingWish] = useState(false);
  const [wishTitle, setWishTitle] = useState('');
  const [wishRecipient, setWishRecipient] = useState('Connor');
  const [wishUnlock, setWishUnlock] = useState('On 21st birthday');
  const [wishMessage, setWishMessage] = useState('');

  const visibleCollections = vault.collections.filter(
    (col) => activeCategory === 'all' || col.categories.includes(activeCategory),
  );

  const visibleDocuments = vault.documents.filter(
    (doc) => docFilter === 'All' || doc.category === docFilter,
  );

  const extraItemsCount = Math.max(0, vault.mediaItems.length - 3);

  return (
    <section className="panel-enter space-y-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Your <em className="italic">Legacy</em>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Everything you have preserved, organized into encrypted vault collections, essential documents, and future wishes.
          </p>
        </div>

        {/* Sub-navigation tabs inside Library */}
        <div className="glass-card rounded-full p-1 inline-flex items-center gap-1" role="tablist">
          {(
            [
              { id: 'collections', label: 'Collections' },
              { id: 'documents', label: 'Documents Vault' },
              { id: 'wishes', label: 'Personal Wishes' },
            ] as { id: LibrarySubView; label: string }[]
          ).map((tab) => {
            const active = activeSubView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeSubView(tab.id)}
                className={
                  active
                    ? 'rounded-full px-4 py-1.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm whitespace-nowrap'
                    : 'rounded-full px-4 py-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-View 1: Collections Grid */}
      {activeSubView === 'collections' && (
        <>
          <div
            className="flex flex-wrap items-center gap-gutter-sm"
            role="tablist"
            aria-label="Filter collections"
          >
            {LIBRARY_FILTERS.map((f) => {
              const isActive = activeCategory === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(f.id)}
                  className={
                    isActive
                      ? 'rounded-full px-4 py-1.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm whitespace-nowrap'
                      : 'rounded-full px-4 py-1.5 glass-card font-label text-label-sm whitespace-nowrap'
                  }
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
            <div className="lg:col-span-5 glass-card rounded-2xl p-gutter-lg flex flex-col justify-between gap-gutter-md">
              <div className="space-y-2">
                <p className="font-headline italic text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  “{vault.profile.personalQuote}”
                </p>
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 bg-light-secondary-container/80 text-light-on-secondary-container font-label text-label-sm">
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    group
                  </span>
                  Shared with Brittney &amp; the kids
                </span>
              </div>
              <div className="rounded-xl p-3 bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                LegacyLens AI curates meaning, filters noise, and keeps every story linked to the people you choose.
              </div>
            </div>

            <div className="lg:col-span-7 glass-card rounded-2xl p-gutter-md flex flex-col sm:flex-row items-center gap-gutter-lg overflow-hidden">
              <ResilientImage
                src={STITCH_IMAGES.familyMichigan}
                alt="Family road trips"
                className="w-full sm:w-56 h-44 object-cover rounded-xl shrink-0"
                fallbackIcon="luggage"
              />
              <div className="flex-1 space-y-2 text-center sm:text-left">
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  Family road <em className="italic">trips</em>
                </h2>
                <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  4 videos · 3 voice notes · 19 photos
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Jumping in the RV, Lake Michigan dunes, and Toronto stops.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCollection('memories');
                    onNavigate('collection');
                  }}
                  className="rounded-full px-6 py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm hover:-translate-y-0.5 transition-transform"
                >
                  Explore
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {visibleCollections.map((col) => {
              const dynamicLabel =
                col.id === 'memories' && extraItemsCount > 0
                  ? `${412 + extraItemsCount} items · Photos & videos`
                  : col.countLabel;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => {
                    if (col.targetSubView) {
                      onChangeSubView(col.targetSubView);
                    } else {
                      onSelectCollection(col.id);
                      onNavigate(col.targetView ?? 'collection');
                    }
                  }}
                  className="glass-card rounded-2xl p-gutter-lg text-left hover:-translate-y-0.5 transition-transform flex flex-col gap-gutter-sm"
                >
                  {col.coverImageUrl ? (
                    <ResilientImage
                      src={col.coverImageUrl}
                      alt={col.coverImageAlt || col.title}
                      className="w-full h-36 object-cover rounded-xl mb-1"
                      fallbackIcon={col.icon}
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-md bg-gradient-to-br from-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink">
                      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                        {col.icon}
                      </span>
                    </div>
                  )}
                  <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {col.title}
                  </h2>
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {dynamicLabel}
                  </p>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Sub-View 2: Documents Vault */}
      {activeSubView === 'documents' && (
        <div className="space-y-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {(['All', 'Legal', 'Financial', 'Property'] as DocumentCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDocFilter(cat)}
                  className={
                    docFilter === cat
                      ? 'rounded-full px-4 py-1.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm'
                      : 'rounded-full px-4 py-1.5 glass-card font-label text-label-sm'
                  }
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onOpenUpload(1, 'Document')}
              className="rounded-full px-4 py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm inline-flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              Add document
            </button>
          </div>

          <div className="glass-card rounded-2xl divide-y divide-light-outline-variant/30 dark:divide-dark-outline-variant/30 overflow-hidden">
            {visibleDocuments.map((doc) => {
              const toneClass =
                doc.statusTone === 'shared'
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : doc.statusTone === 'locked'
                    ? 'bg-light-tertiary-container/50 text-light-on-tertiary-container'
                    : 'bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant';
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDoc(selectedDoc?.id === doc.id ? null : doc)}
                  className="w-full text-left p-gutter-lg hover:bg-light-surface-container-lowest/45 dark:hover:bg-dark-surface-container-high/45 transition-colors flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-md">
                      <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink shrink-0">
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          description
                        </span>
                      </span>
                      <div>
                        <h2 className="font-headline text-title-lg">{doc.title}</h2>
                        <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {doc.category} · {doc.meta}
                        </p>
                      </div>
                    </div>
                    <span className={`rounded-full px-3 py-1 font-label text-label-sm ${toneClass}`}>
                      {doc.statusTag}
                    </span>
                  </div>
                  {selectedDoc?.id === doc.id && (
                    <div className="rounded-xl p-gutter-md bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      <strong className="text-light-on-surface dark:text-dark-on-surface">
                        AI Summary:
                      </strong>{' '}
                      {doc.summary}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sub-View 3: Personal Wishes / Messages for Later */}
      {activeSubView === 'wishes' && (
        <div className="space-y-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md glass-card rounded-2xl p-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <span className="font-body text-body-md">
                6-month check-in reminder to review and update future wishes
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={vault.wishesCheckInReminder}
                onClick={() => {
                  onToggleWishesReminder();
                  onShowToast(
                    !vault.wishesCheckInReminder
                      ? '6-month check-in reminder enabled.'
                      : '6-month check-in reminder paused.',
                  );
                }}
                className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
                  vault.wishesCheckInReminder
                    ? 'bg-gradient-to-r from-mist-aqua to-mint-glow justify-end'
                    : 'bg-light-outline-variant dark:bg-dark-outline-variant justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-light-surface-container-lowest shadow-sm" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCreatingWish((prev) => !prev)}
              className="rounded-full px-gutter-lg py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm"
            >
              + Create Wish
            </button>
          </div>

          {creatingWish && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!wishTitle.trim() || !wishMessage.trim()) return;
                onAddWish({
                  title: wishTitle.trim(),
                  formatLabel: 'Written wish',
                  recipient: wishRecipient,
                  unlockTrigger: `To ${wishRecipient} · ${wishUnlock}`,
                  durationOrLength: '2 min read',
                  previewText: wishMessage.trim(),
                });
                onShowToast(`Saved future wish "${wishTitle.trim()}" for ${wishRecipient}.`);
                setWishTitle('');
                setWishMessage('');
                setCreatingWish(false);
              }}
              className="glass-card rounded-2xl p-gutter-xl space-y-gutter-md"
            >
              <h2 className="font-headline text-title-lg">Create a future wish</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                <div>
                  <label className="block font-label text-label-sm mb-1">Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. For your first home"
                    value={wishTitle}
                    onChange={(e) => setWishTitle(e.target.value)}
                    className="w-full rounded px-3 py-2 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 font-body text-body-md outline-none"
                  />
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Recipient</label>
                  <select
                    value={wishRecipient}
                    onChange={(e) => setWishRecipient(e.target.value)}
                    className="w-full rounded px-3 py-2 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 font-body text-body-md outline-none"
                  >
                    {vault.circleMembers.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-label text-label-sm mb-1">Unlock moment</label>
                  <input
                    type="text"
                    value={wishUnlock}
                    onChange={(e) => setWishUnlock(e.target.value)}
                    className="w-full rounded px-3 py-2 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 font-body text-body-md outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-label text-label-sm mb-1">Your message</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Write what you want them to hear in that moment..."
                  value={wishMessage}
                  onChange={(e) => setWishMessage(e.target.value)}
                  className="w-full rounded-xl p-3 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 font-body text-body-md outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreatingWish(false)}
                  className="rounded-full px-4 py-2 glass-card font-label text-label-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full px-5 py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm"
                >
                  Encrypt &amp; schedule wish
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            {vault.wishes.map((wish) => (
              <article
                key={wish.id}
                className="glass-card rounded-2xl p-gutter-xl flex flex-col justify-between gap-gutter-md"
              >
                <div className="space-y-gutter-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                      {wish.formatLabel}
                    </span>
                    <span className="rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                      {wish.unlockTrigger}
                    </span>
                  </div>
                  <h2 className="font-headline text-title-lg">{wish.title}</h2>
                  <p className="font-headline italic text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {wish.previewText}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
                  <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    For {wish.recipient}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('transfer')}
                    className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                  >
                    Manage unlock rule
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

interface CollectionDetailViewProps {
  vault: LegacyVaultState;
  selectedCollectionId: string;
  onNavigate: (view: ViewId) => void;
  onSelectLibrarySubView: (subView: LibrarySubView) => void;
  onOpenUpload: (step?: 1 | 2 | 3, presetLabel?: string) => void;
  onAddFaceTag: (tag: string, regionId?: string) => void;
  onSaveVoiceReflection: (durationSeconds: number, audioUrl?: string) => void;
  onAddNoteToMediaItem: (itemId: string, note: string) => void;
  onShowToast: (msg: string) => void;
}

const WAVE_BARS = [
  { heightClass: 'h-3', delay: '0.0s' },
  { heightClass: 'h-6', delay: '0.1s' },
  { heightClass: 'h-4', delay: '0.2s' },
  { heightClass: 'h-7', delay: '0.3s' },
  { heightClass: 'h-5', delay: '0.4s' },
  { heightClass: 'h-8', delay: '0.15s' },
  { heightClass: 'h-4', delay: '0.25s' },
  { heightClass: 'h-6', delay: '0.35s' },
  { heightClass: 'h-3', delay: '0.45s' },
  { heightClass: 'h-5', delay: '0.2s' },
  { heightClass: 'h-7', delay: '0.1s' },
  { heightClass: 'h-4', delay: '0.3s' },
  { heightClass: 'h-6', delay: '0.2s' },
];

export function CollectionDetailView({
  vault,
  selectedCollectionId,
  onNavigate,
  onSelectLibrarySubView,
  onOpenUpload,
  onAddFaceTag,
  onSaveVoiceReflection,
  onAddNoteToMediaItem,
  onShowToast,
}: CollectionDetailViewProps) {
  const { getBearerToken } = useClerkAuth();
  const [wavePlaying, setWavePlaying] = useState(false);
  const [waveSeconds, setWaveSeconds] = useState(vault.voiceReflection.durationSeconds);
  const [lensActive, setLensActive] = useState(true);
  const [activeRegionId, setActiveRegionId] = useState<string | null>(
    vault.faceRegions.find((r) => !r.identified)?.id ?? null,
  );
  const [addingTag, setAddingTag] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');
  const [lensPrompt, setLensPrompt] = useState(
    'Someone new joined the memory, want to say a few words about him?',
  );
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  // 3-state Voice Note Recorder (idle -> recording -> ready)
  const [recorderState, setRecorderState] = useState<'idle' | 'recording' | 'ready'>(
    vault.voiceReflection.hasRecordedCustom ? 'ready' : 'idle',
  );
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setWaveSeconds(vault.voiceReflection.durationSeconds);
  }, [vault.voiceReflection.durationSeconds]);

  useEffect(() => {
    if (!wavePlaying) return;
    const total = vault.voiceReflection.durationSeconds;
    const interval = window.setInterval(() => {
      setWaveSeconds((prev) => {
        if (prev <= 1) {
          setWavePlaying(false);
          return total;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [wavePlaying, vault.voiceReflection.durationSeconds]);

  useEffect(() => {
    if (recorderState !== 'recording') return;
    const timer = window.setInterval(() => {
      setRecordSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recorderState]);

  useEffect(() => {
    return () => {
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioElRef.current?.pause();
    };
  }, []);

  const handleStartRecording = async () => {
    setWavePlaying(false);
    setRecordSeconds(0);
    setRecorderState('recording');
    chunksRef.current = [];
    try {
      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunksRef.current.push(ev.data);
        };
        recorder.start();
      }
    } catch {
      // Preview iframes may block microphone access; fall back silently to simulated orb timer
    }
  };

  const handleStopRecording = () => {
    const finalSeconds = Math.max(2, recordSeconds);
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const url = blob.size > 0 ? URL.createObjectURL(blob) : undefined;
        onSaveVoiceReflection(finalSeconds, url);
        setRecorderState('ready');
        onShowToast('Voice reflection saved to this memory.');
      };
      recorder.stop();
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
    } else {
      onSaveVoiceReflection(finalSeconds);
      setRecorderState('ready');
      onShowToast('Voice reflection saved to this memory.');
    }
  };

  const handleTogglePlay = () => {
    if (vault.voiceReflection.audioUrl) {
      if (!audioElRef.current || audioElRef.current.src !== vault.voiceReflection.audioUrl) {
        audioElRef.current = new Audio(vault.voiceReflection.audioUrl);
        audioElRef.current.onended = () => {
          setWavePlaying(false);
          setWaveSeconds(vault.voiceReflection.durationSeconds);
        };
      }
      if (wavePlaying) {
        audioElRef.current.pause();
        setWavePlaying(false);
      } else {
        audioElRef.current.play().catch(() => {});
        setWavePlaying(true);
      }
      return;
    }
    setWavePlaying((prev) => !prev);
  };

  const activeCollection =
    vault.collections.find((c) => c.id === selectedCollectionId) ??
    vault.collections[0];

  const matchingItems = vault.mediaItems.filter(
    (item) => item.collectionId === activeCollection.id,
  );
  const displayedItems =
    matchingItems.length > 0 ? matchingItems : vault.mediaItems;

  const formatDuration = (total: number) => {
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <section className="panel-enter">
      <button
        type="button"
        onClick={() => {
          onSelectLibrarySubView('collections');
          onNavigate('library');
        }}
        className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface mb-gutter-sm"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          chevron_left
        </span>
        <span>Library › {activeCollection.title}</span>
      </button>

      <div className="flex flex-wrap items-end justify-between gap-gutter-md mb-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            {activeCollection.detailHeadlinePrefix || 'Family road'}{' '}
            <em className="italic">{activeCollection.detailHeadlineEm || 'trips'}</em>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            {activeCollection.detailDescription ||
              'Jumping in the RV, visiting friends and exploring new places.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onOpenUpload(1, 'Write a story')}
            className="rounded-full px-4 py-2 glass-card font-label text-label-lg hover:-translate-y-0.5 transition-transform"
          >
            New story
          </button>
          <button
            type="button"
            onClick={() => onOpenUpload(1)}
            className="rounded-full px-gutter-lg py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm hover:-translate-y-0.5 transition-transform flex items-center gap-gutter-xs"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">Add to this collection</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onShowToast(`${activeCollection.title} updates saved.`);
              onSelectLibrarySubView('collections');
              onNavigate('library');
            }}
            className="rounded-full px-4 py-2 glass-card font-label text-label-lg hover:-translate-y-0.5 transition-transform"
          >
            Done
          </button>
        </div>
      </div>

      {/* Media Cards with Quote Block & Add a Note Input */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch mb-gutter-xl">
        {displayedItems.map((item) => (
          <article
            key={item.id}
            className="glass-card rounded-2xl p-gutter-md flex flex-col justify-between gap-gutter-sm"
          >
            <div className="space-y-gutter-sm">
              <div className="relative">
                <ResilientImage
                  src={item.imageUrl}
                  alt={item.imageAlt || item.title}
                  className="w-full h-44 object-cover rounded-xl"
                  fallbackIcon={item.mediaType === 'Document' ? 'description' : 'photo_library'}
                  fallbackLabel={item.title}
                />
                {item.videoDuration && (
                  <span className="absolute bottom-2 left-2 rounded-full px-2.5 py-0.5 bg-cta-ink/75 text-light-surface-container-lowest font-label text-label-sm tabular-nums">
                    ▶ {item.videoDuration}
                  </span>
                )}
              </div>
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                {item.title}
              </h2>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                {item.subtitle}
              </p>
              {item.quoteText && (
                <p className="font-headline italic text-body-md text-light-on-surface dark:text-dark-on-surface pt-1">
                  {item.quoteText}
                </p>
              )}
              {item.analysis && (
                <div className="rounded-xl p-2.5 bg-light-secondary-container/45 text-light-on-secondary-container font-label text-label-sm space-y-1">
                  <p>
                    <strong>LegacyLens:</strong> {item.analysis.filteredNoise}
                  </p>
                </div>
              )}
              {item.notes && item.notes.length > 0 && (
                <div className="space-y-1 pt-1">
                  {item.notes.map((n, idx) => (
                    <p
                      key={idx}
                      className="rounded-lg px-2.5 py-1.5 bg-light-surface-container-lowest/70 dark:bg-dark-surface-container-high/70 font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      {n}
                    </p>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const draft = noteDrafts[item.id] ?? '';
                if (!draft.trim()) return;
                onAddNoteToMediaItem(item.id, draft);
                setNoteDrafts((prev) => ({ ...prev, [item.id]: '' }));
                onShowToast(`Note added to "${item.title}".`);
              }}
              className="flex items-center gap-1.5 pt-1"
            >
              <input
                type="text"
                value={noteDrafts[item.id] ?? ''}
                onChange={(e) =>
                  setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                }
                placeholder="Add a note..."
                className="flex-1 min-w-0 rounded-full px-3 py-1.5 bg-light-surface-container-lowest/75 dark:bg-dark-surface-container-high/75 border border-light-outline-variant/40 font-body text-label-sm outline-none focus:ring-2 focus:ring-light-primary"
              />
              <button
                type="submit"
                aria-label={`Save note for ${item.title}`}
                className="w-7 h-7 rounded-full bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  check
                </span>
              </button>
            </form>
          </article>
        ))}
      </div>

      {/* LegacyLens AI Interactive Panel + Face Rings + 3-State Voice Note Recorder */}
      <article className="glass-card rounded-2xl p-gutter-xl grid grid-cols-1 md:grid-cols-2 gap-gutter-xl items-center">
        <div className="relative rounded-xl overflow-hidden">
          <ResilientImage
            src={STITCH_IMAGES.familyMichigan}
            alt="Lake Michigan family photo with face tags"
            className="w-full h-72 md:h-80 object-cover"
            fallbackIcon="face"
          />

          {/* Interactive Clickable Face-Highlight Rings */}
          {lensActive &&
            vault.faceRegions.map((region) => {
              const isSelected = activeRegionId === region.id;
              return (
                <button
                  key={region.id}
                  type="button"
                  aria-label={
                    region.identified
                      ? `Identified: ${region.label}`
                      : 'Identify unrecognized person in photo'
                  }
                  onClick={() => {
                    setActiveRegionId(region.id);
                    if (!region.identified) {
                      setAddingTag(true);
                    } else {
                      onShowToast(`LegacyLens identified ${region.label}.`);
                    }
                  }}
                  style={{
                    left: `${region.xPercent}%`,
                    top: `${region.yPercent}%`,
                    width: `${region.sizePx}px`,
                    height: `${region.sizePx}px`,
                    transform: 'translate(-50%, -50%)',
                  }}
                  className={`absolute rounded-full transition-all flex items-end justify-center ${
                    !region.identified
                      ? 'border-2 border-white shadow-[0_0_24px_rgba(255,255,255,0.92)] bg-white/10 hover:scale-105'
                      : isSelected
                        ? 'border-2 border-mint-glow shadow-[0_0_18px_rgba(143,224,200,0.85)]'
                        : 'border border-white/55 hover:border-white'
                  }`}
                >
                  {isSelected && region.identified && (
                    <span className="translate-y-6 rounded-full px-2 py-0.5 bg-cta-ink/80 text-white font-label text-[11px] whitespace-nowrap">
                      {region.label}
                    </span>
                  )}
                </button>
              );
            })}

          {/* Bottom-Left LegacyLens Toggle + Frosted Face-Tag Bar */}
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center gap-gutter-xs">
            <button
              type="button"
              aria-label={lensActive ? 'Hide LegacyLens face highlights' : 'Scan faces with LegacyLens'}
              aria-pressed={lensActive}
              onClick={() => setLensActive((prev) => !prev)}
              className={`w-9 h-9 rounded-full flex items-center justify-center shadow-md border transition-all shrink-0 ${
                lensActive
                  ? 'bg-gradient-to-br from-sky-aqua to-mint-glow text-cta-ink border-white'
                  : 'bg-cta-ink/70 text-white border-white/60'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                center_focus_strong
              </span>
            </button>

            {vault.faceTags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 bg-light-surface-container-lowest/92 text-cta-ink font-label text-label-sm shadow-sm"
              >
                <span className="material-symbols-outlined text-[14px] text-light-secondary" aria-hidden="true">
                  auto_awesome
                </span>
                {tag}
              </span>
            ))}

            {addingTag ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const taggedName = newPersonName.trim();
                  if (taggedName) {
                    onAddFaceTag(taggedName, activeRegionId ?? undefined);
                    onShowToast(`Identified "${taggedName}" in Lake Michigan photo.`);
                    setNewPersonName('');
                    setActiveRegionId(null);
                    // Ask Gemini LegacyLens AI for a personalized voice reflection prompt
                    void (async () => {
                      try {
                        const token = await getBearerToken();
                        const res = await fetch('/api/legacylens/suggest', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            ...(token ? { Authorization: `Bearer ${token}` } : {}),
                          },
                          body: JSON.stringify({
                            mode: 'photo_reflection',
                            userName: vault.profile.fullName,
                            personName: taggedName,
                            memoryTitle: 'First stop, Michigan (Summer 2025)',
                          }),
                        });
                        const data = (await res.json()) as { promptText?: string };
                        if (res.ok && data.promptText) {
                          setLensPrompt(data.promptText);
                        }
                      } catch {
                        // Keep default prompt if Gemini is offline/unconfigured
                      }
                    })();
                  }
                  setAddingTag(false);
                }}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 bg-light-surface-container-lowest/95 shadow-sm"
              >
                <input
                  type="text"
                  autoFocus
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  placeholder="Person name..."
                  className="w-28 bg-transparent text-cta-ink font-label text-label-sm px-2 py-0.5 outline-none"
                />
                <button
                  type="submit"
                  className="rounded-full px-2.5 py-0.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm"
                >
                  Save
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingTag(true)}
                className="rounded-full px-3 py-1 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm hover:-translate-y-0.5 transition-transform"
              >
                + Identify new person
              </button>
            )}
          </div>
        </div>

        <div className="space-y-gutter-md">
          <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              auto_awesome
            </span>
            LegacyLens AI · Becoming a parent
          </span>
          <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
            {lensPrompt}
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Attach a personal voice reflection so Connor and Ava hear the story behind the photo in your own voice.
          </p>

          {/* 3-State Voice Note Recorder: idle -> recording (breathing orb) -> ready (waveform capsule) */}
          {recorderState === 'idle' && (
            <div className="space-y-gutter-sm">
              <button
                type="button"
                onClick={handleStartRecording}
                className="w-full rounded-full py-3.5 px-gutter-lg bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high/90 border border-white/90 dark:border-dark-outline-variant/50 shadow-sm hover:-translate-y-0.5 transition-transform flex items-center justify-center gap-gutter-sm text-light-on-surface dark:text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                  graphic_eq
                </span>
                <span className="font-label text-label-lg">Add a voice note</span>
              </button>
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => setRecorderState('ready')}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                >
                  Or play saved reflection ({formatDuration(vault.voiceReflection.durationSeconds)})
                </button>
              </div>
            </div>
          )}

          {recorderState === 'recording' && (
            <div className="rounded-2xl p-gutter-lg bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high/85 border border-white/90 dark:border-dark-outline-variant/40 flex flex-col items-center gap-gutter-md">
              <button
                type="button"
                onClick={handleStopRecording}
                aria-label="Stop recording voice note"
                className="orb-breathing w-20 h-20 rounded-full bg-gradient-to-br from-sky-aqua via-mist-aqua to-mint-glow flex items-center justify-center border-2 border-white/90 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[26px] text-white drop-shadow" aria-hidden="true">
                  stop
                </span>
              </button>
              <div className="text-center space-y-1">
                <p className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  Listening · {formatDuration(recordSeconds)}
                </p>
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                >
                  Tap orb to save voice note
                </button>
              </div>
            </div>
          )}

          {recorderState === 'ready' && (
            <div className="space-y-gutter-xs">
              <div
                className={`rounded-full px-gutter-md py-3 bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-high/85 border border-white/90 dark:border-dark-outline-variant/40 shadow-sm flex items-center gap-gutter-md ${
                  wavePlaying ? 'wave-playing' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={wavePlaying ? 'Pause voice note' : 'Play voice note'}
                  className="w-10 h-10 rounded-full bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink flex items-center justify-center shrink-0 hover:scale-105 transition-transform"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {wavePlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                <div className="flex-1 flex items-center justify-center gap-1 h-8">
                  {WAVE_BARS.map((bar, idx) => (
                    <span
                      key={idx}
                      className={`wave-bar w-1.5 bg-cta-ink/80 dark:bg-dark-primary rounded-full ${bar.heightClass}`}
                      style={{ animationDelay: bar.delay }}
                    />
                  ))}
                </div>
                <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface tabular-nums pr-1">
                  {formatDuration(waveSeconds)}
                </span>
              </div>
              <div className="flex items-center justify-between px-2">
                <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {vault.voiceReflection.hasRecordedCustom
                    ? 'Custom reflection recorded'
                    : 'Lake Michigan voice reflection'}
                </span>
                <button
                  type="button"
                  onClick={handleStartRecording}
                  className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                >
                  Record again
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    </section>
  );
}
