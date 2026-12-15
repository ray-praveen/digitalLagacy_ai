import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { PublicShell } from './components/PublicShell';
import { UploadModal } from './components/UploadModal';
import { CompanionView } from './components/views/CompanionView';
import { PaymentDashboardView } from './components/views/PaymentDashboardView';
import { PublicViews } from './components/views/PublicViews';
import {
  CircleView,
  SettingsView,
  TransferPlansView,
} from './components/views/WorkspaceCircleSettings';
import {
  CollectionDetailView,
  DashboardView,
  LibraryView,
} from './components/views/WorkspaceDashboardLibrary';
import { useClerkAuth } from './context/ClerkAuthContext';
import { APP_VIEWS } from './data/initialVault';
import { useLegacyVault } from './hooks/useLegacyVault';
import { LibrarySubView, MediaItem, ViewId } from './types/legacy';

const PROTECTED_VIEWS: ViewId[] = [...APP_VIEWS, 'setup'];

export default function App() {
  const { isLoaded: authLoaded, isVerifiedUser, userProfile } = useClerkAuth();
  const {
    vault,
    updateProfile,
    selectPlanTier,
    completeGuidedAction,
    addMediaItems,
    addNoteToMediaItem,
    acceptSmartAlbum,
    addWish,
    toggleWishesReminder,
    appendCompanionMessage,
    addFaceTag,
    saveVoiceReflection,
    addCircleMember,
    updateTransferPlan,
    saveTransferPlan,
    addRecipientReply,
    toggleSecuritySetting,
    resetVault,
  } = useLegacyVault();

  const [currentView, setCurrentView] = useState<ViewId>('site');
  const [authTab, setAuthTab] = useState<'login' | 'signup'>('signup');
  const [setupStep, setSetupStep] = useState<1 | 2 | 3>(1);
  const [selectedCollectionId, setSelectedCollectionId] = useState('memories');
  const [librarySubView, setLibrarySubView] = useState<LibrarySubView>('collections');
  const [isDark, setIsDark] = useState(true);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadStep, setUploadStep] = useState<1 | 2 | 3>(1);
  const [uploadPresetType, setUploadPresetType] = useState<
    MediaItem['mediaType'] | undefined
  >(undefined);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Sync verified Clerk user identity into vault profile
  useEffect(() => {
    if (!isVerifiedUser || !userProfile) return;
    updateProfile({
      fullName: userProfile.fullName,
      email: userProfile.email,
      ...(userProfile.avatarUrl ? { avatarUrl: userProfile.avatarUrl } : {}),
    });
  }, [isVerifiedUser, userProfile, updateProfile]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  // Complete Clerk OAuth return redirect (?auth=complete | ?auth=setup) and enforce strict access control
  useEffect(() => {
    if (!authLoaded) return;
    const params = new URLSearchParams(window.location.search);
    const authRedirect = params.get('auth');
    const checkoutRedirect = params.get('checkout');

    if (isVerifiedUser) {
      if (checkoutRedirect === 'success' || checkoutRedirect === 'cancelled') {
        setCurrentView('billing');
      } else if (authRedirect === 'setup') {
        setSetupStep(1);
        setCurrentView('setup');
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Account verified with Clerk. Let’s secure your vault.');
      } else if (authRedirect === 'complete') {
        setCurrentView('dash');
        window.history.replaceState({}, '', window.location.pathname);
        showToast(
          `Welcome back, ${userProfile?.fullName?.split(' ')[0] || 'Glenn'}.`,
        );
      }
      return;
    }

    if (PROTECTED_VIEWS.includes(currentView)) {
      setCurrentView('auth');
      setAuthTab('login');
      showToast('Verified Clerk account required before accessing the vault.');
    }
  }, [authLoaded, isVerifiedUser, currentView, userProfile, showToast]);

  const handleNavigate = useCallback(
    (
      view: ViewId,
      options?: { authTab?: 'login' | 'signup'; sectionId?: string },
    ) => {
      if (PROTECTED_VIEWS.includes(view) && !isVerifiedUser) {
        setAuthTab(options?.authTab ?? 'login');
        setCurrentView('auth');
        showToast('Only verified Clerk accounts (Google, Apple, or verified email) can access the vault.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (view === 'auth' && isVerifiedUser) {
        setCurrentView('dash');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      if (options?.authTab) {
        setAuthTab(options.authTab);
      }
      setCurrentView(view);
      if (options?.sectionId) {
        window.setTimeout(() => {
          document
            .getElementById(options.sectionId!)
            ?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [isVerifiedUser, showToast],
  );

  const handleOpenUpload = useCallback(
    (step: 1 | 2 | 3 = 1, presetLabel?: string) => {
      setUploadStep(step);
      if (
        presetLabel === 'Photos' ||
        presetLabel === 'Video' ||
        presetLabel === 'Voice note' ||
        presetLabel === 'Document' ||
        presetLabel === 'Write a story' ||
        presetLabel === 'Life lesson'
      ) {
        setUploadPresetType(presetLabel);
      } else {
        setUploadPresetType(undefined);
      }
      setUploadOpen(true);
    },
    [],
  );

  const isAppShell = isVerifiedUser && APP_VIEWS.includes(currentView);

  return (
    <div className="min-h-screen relative">
      {/* Subtle Floating Radial Light Highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-light-surface-container-lowest/55 dark:bg-sky-aqua/10 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-mint-glow/25 dark:bg-mint-glow/10 blur-3xl" />
        <div className="absolute -bottom-24 left-1/3 w-96 h-96 rounded-full bg-sky-aqua/20 dark:bg-light-primary/10 blur-3xl" />
      </div>

      {!isAppShell ? (
        <PublicShell
          currentView={currentView}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onNavigate={handleNavigate}
        >
          <PublicViews
            currentView={currentView}
            initialAuthTab={authTab}
            profile={vault.profile}
            passkeyRequired={vault.security.passkeyRequired}
            transferPlan={vault.transferPlan}
            recipientReplies={vault.recipientReplies}
            setupStep={setupStep}
            onSetSetupStep={setSetupStep}
            onNavigate={handleNavigate}
            onUpdateProfile={updateProfile}
            onSelectPlanTier={selectPlanTier}
            onTogglePasskey={() => toggleSecuritySetting('passkeyRequired')}
            onAddRecipientReply={addRecipientReply}
            onShowToast={showToast}
          />
        </PublicShell>
      ) : (
        <AppShell
          currentView={currentView}
          vault={vault}
          onNavigate={(v) => handleNavigate(v)}
          onSelectCollection={setSelectedCollectionId}
          onSelectLibrarySubView={setLibrarySubView}
          onOpenUpload={handleOpenUpload}
        >
          {currentView === 'dash' && (
            <DashboardView
              vault={vault}
              onNavigate={(v) => handleNavigate(v)}
              onSelectCollection={setSelectedCollectionId}
              onSelectLibrarySubView={setLibrarySubView}
              onOpenUpload={handleOpenUpload}
              onAcceptSmartAlbum={acceptSmartAlbum}
              onCompleteGuidedAction={completeGuidedAction}
              onUpdateQuote={(personalQuote) => updateProfile({ personalQuote })}
              onShowToast={showToast}
            />
          )}
          {currentView === 'library' && (
            <LibraryView
              vault={vault}
              activeSubView={librarySubView}
              onChangeSubView={setLibrarySubView}
              onNavigate={(v) => handleNavigate(v)}
              onSelectCollection={setSelectedCollectionId}
              onOpenUpload={handleOpenUpload}
              onAddWish={addWish}
              onToggleWishesReminder={toggleWishesReminder}
              onShowToast={showToast}
            />
          )}
          {currentView === 'collection' && (
            <CollectionDetailView
              vault={vault}
              selectedCollectionId={selectedCollectionId}
              onNavigate={(v) => handleNavigate(v)}
              onSelectLibrarySubView={setLibrarySubView}
              onOpenUpload={handleOpenUpload}
              onAddFaceTag={addFaceTag}
              onSaveVoiceReflection={saveVoiceReflection}
              onAddNoteToMediaItem={addNoteToMediaItem}
              onShowToast={showToast}
            />
          )}
          {currentView === 'companion' && (
            <CompanionView
              vault={vault}
              onAppendMessage={appendCompanionMessage}
              onSaveAsStory={addMediaItems}
              onNavigate={(v) => handleNavigate(v)}
              onShowToast={showToast}
            />
          )}
          {currentView === 'circle' && (
            <CircleView
              vault={vault}
              onNavigate={(v) => handleNavigate(v)}
              onAddCircleMember={addCircleMember}
              onSelectTransferRecipient={(who) => updateTransferPlan({ who })}
              onToggleTwoTrustee={() => toggleSecuritySetting('twoTrusteeRelease')}
              onShowToast={showToast}
            />
          )}
          {currentView === 'transfer' && (
            <TransferPlansView
              vault={vault}
              onUpdatePlan={updateTransferPlan}
              onSavePlan={saveTransferPlan}
              onNavigate={(v) => handleNavigate(v)}
              onShowToast={showToast}
            />
          )}
          {currentView === 'billing' && (
            <PaymentDashboardView
              vault={vault}
              onSelectPlanTier={selectPlanTier}
              onShowToast={showToast}
            />
          )}
          {currentView === 'settings' && (
            <SettingsView
              vault={vault}
              isDark={isDark}
              onToggleTheme={() => setIsDark((prev) => !prev)}
              onNavigate={(v) => handleNavigate(v)}
              onSetSetupStep={setSetupStep}
              onToggleSecurity={toggleSecuritySetting}
              onResetVault={resetVault}
              onShowToast={showToast}
            />
          )}
        </AppShell>
      )}

      <UploadModal
        isOpen={uploadOpen}
        step={uploadStep}
        presetType={uploadPresetType}
        selectedCollectionId={selectedCollectionId}
        aiEnabled={vault.security.aiCanRead}
        userName={vault.profile.fullName}
        circleNames={vault.circleMembers.map((m) => m.name)}
        onChangeStep={setUploadStep}
        onClose={() => setUploadOpen(false)}
        onSaveItems={addMediaItems}
        onShowToast={showToast}
      />

      {/* Subtle Notification Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-20 md:bottom-6 right-6 z-50 glass-card rounded-full px-gutter-lg py-3 font-label text-label-lg shadow-lg transition-all duration-300 ${
          toastMessage
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        {toastMessage}
      </div>
    </div>
  );
}
