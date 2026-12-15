import { useCallback, useEffect, useState } from 'react';
import { INITIAL_VAULT_STATE } from '../data/initialVault';
import {
  CircleMember,
  CompanionMessage,
  GuidedActionItem,
  LegacyVaultState,
  MediaItem,
  PersonalWish,
  PlanTier,
  SecuritySettings,
  TransferPlan,
  UserProfile,
} from '../types/legacy';

const STORAGE_KEY = 'digital_legacy_vault_v3';

function loadInitialState(): LegacyVaultState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_VAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<LegacyVaultState>;
    return {
      ...INITIAL_VAULT_STATE,
      ...parsed,
      profile: {
        ...INITIAL_VAULT_STATE.profile,
        ...(parsed.profile ?? {}),
      },
      transferPlan: {
        ...INITIAL_VAULT_STATE.transferPlan,
        ...(parsed.transferPlan ?? {}),
      },
      security: {
        ...INITIAL_VAULT_STATE.security,
        ...(parsed.security ?? {}),
      },
      completedChecklist: {
        ...INITIAL_VAULT_STATE.completedChecklist,
        ...(parsed.completedChecklist ?? {}),
      },
      guidedActions: parsed.guidedActions ?? INITIAL_VAULT_STATE.guidedActions,
      faceRegions: parsed.faceRegions ?? INITIAL_VAULT_STATE.faceRegions,
      voiceReflection: {
        ...INITIAL_VAULT_STATE.voiceReflection,
        ...(parsed.voiceReflection ?? {}),
        // Blob URLs don't survive page reloads
        audioUrl: undefined,
      },
    };
  } catch {
    return INITIAL_VAULT_STATE;
  }
}

export function useLegacyVault() {
  const [vault, setVault] = useState<LegacyVaultState>(loadInitialState);

  useEffect(() => {
    try {
      const serializable: LegacyVaultState = {
        ...vault,
        voiceReflection: {
          ...vault.voiceReflection,
          audioUrl: undefined,
        },
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota errors
    }
  }, [vault]);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setVault((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  }, []);

  const selectPlanTier = useCallback((planTier: PlanTier) => {
    setVault((prev) => ({
      ...prev,
      profile: { ...prev.profile, planTier },
      activityLog: [
        { id: `act-${Date.now()}`, text: `Just now · Selected ${planTier} plan` },
        ...prev.activityLog,
      ],
    }));
  }, []);

  const completeGuidedAction = useCallback(
    (actionId: GuidedActionItem['id'], noteText: string) => {
      const clean = noteText.trim();
      if (!clean) return;
      setVault((prev) => {
        const target = prev.guidedActions.find((a) => a.id === actionId);
        const targetCollection =
          actionId === 'money' ? 'documents' : 'family-stories';
        return {
          ...prev,
          guidedActions: prev.guidedActions.map((a) =>
            a.id === actionId ? { ...a, completed: true, savedNote: clean } : a,
          ),
          mediaItems: [
            ...prev.mediaItems,
            {
              id: `action-item-${Date.now()}`,
              collectionId: targetCollection,
              title: target?.orbLabel || 'Guided legacy note',
              subtitle: `${target?.actionTitle || 'Legacy action'} · Encrypted & saved`,
              quoteText: clean,
              mediaType: target?.targetMediaType || 'Write a story',
              peopleTags: ['Glenn'],
            },
          ],
          completedChecklist: {
            ...prev.completedChecklist,
            addedMemory: true,
          },
          activityLog: [
            {
              id: `act-${Date.now()}`,
              text: `Just now · Completed "${target?.orbLabel || actionId}" action`,
            },
            ...prev.activityLog,
          ],
        };
      });
    },
    [],
  );

  const addMediaItems = useCallback(
    (items: Omit<MediaItem, 'id'>[], summaryLog: string) => {
      const created: MediaItem[] = items.map((item, idx) => ({
        ...item,
        id: `item-${Date.now()}-${idx}`,
      }));

      setVault((prev) => ({
        ...prev,
        mediaItems: [...prev.mediaItems, ...created],
        completedChecklist: {
          ...prev.completedChecklist,
          addedMemory: true,
        },
        activityLog: [
          { id: `act-${Date.now()}`, text: `Just now · ${summaryLog}` },
          ...prev.activityLog,
        ],
      }));
    },
    [],
  );

  const addNoteToMediaItem = useCallback((itemId: string, note: string) => {
    const clean = note.trim();
    if (!clean) return;
    setVault((prev) => ({
      ...prev,
      mediaItems: prev.mediaItems.map((item) =>
        item.id === itemId
          ? { ...item, notes: [...(item.notes ?? []), clean] }
          : item,
      ),
      activityLog: [
        { id: `act-${Date.now()}`, text: `Just now · Added personal note to memory` },
        ...prev.activityLog,
      ],
    }));
  }, []);

  const acceptSmartAlbum = useCallback(() => {
    setVault((prev) => {
      if (prev.smartAlbumAdded) return prev;
      return {
        ...prev,
        smartAlbumAdded: true,
        activityLog: [
          {
            id: `act-${Date.now()}`,
            text: 'Just now · Added 14 summer 2025 photos to Family road trips',
          },
          ...prev.activityLog,
        ],
      };
    });
  }, []);

  const addWish = useCallback((wish: Omit<PersonalWish, 'id'>) => {
    setVault((prev) => ({
      ...prev,
      wishes: [{ ...wish, id: `wish-${Date.now()}` }, ...prev.wishes],
      activityLog: [
        {
          id: `act-${Date.now()}`,
          text: `Just now · Created future wish "${wish.title}" for ${wish.recipient}`,
        },
        ...prev.activityLog,
      ],
    }));
  }, []);

  const toggleWishesReminder = useCallback(() => {
    setVault((prev) => ({
      ...prev,
      wishesCheckInReminder: !prev.wishesCheckInReminder,
    }));
  }, []);

  const appendCompanionMessage = useCallback(
    (msg: Omit<CompanionMessage, 'id' | 'timestamp'>) => {
      setVault((prev) => ({
        ...prev,
        companionMessages: [
          ...prev.companionMessages,
          {
            ...msg,
            id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: 'Just now',
          },
        ],
      }));
    },
    [],
  );

  const addFaceTag = useCallback((tag: string, regionId?: string) => {
    const clean = tag.trim();
    if (!clean) return;
    setVault((prev) => {
      const nextTags = prev.faceTags.includes(clean)
        ? prev.faceTags
        : [...prev.faceTags, clean];
      const nextRegions = regionId
        ? prev.faceRegions.map((r) =>
            r.id === regionId ? { ...r, label: clean, identified: true } : r,
          )
        : prev.faceRegions.map((r) =>
            !r.identified ? { ...r, label: clean, identified: true } : r,
          );
      return {
        ...prev,
        faceTags: nextTags,
        faceRegions: nextRegions,
        activityLog: [
          { id: `act-${Date.now()}`, text: `Just now · Identified "${clean}" in Lake Michigan photo` },
          ...prev.activityLog,
        ],
      };
    });
  }, []);

  const saveVoiceReflection = useCallback((durationSeconds: number, audioUrl?: string) => {
    setVault((prev) => ({
      ...prev,
      voiceReflection: {
        durationSeconds: Math.max(1, durationSeconds),
        hasRecordedCustom: true,
        audioUrl,
      },
      activityLog: [
        {
          id: `act-${Date.now()}`,
          text: `Just now · Recorded personal voice reflection on Lake Michigan photo`,
        },
        ...prev.activityLog,
      ],
    }));
  }, []);

  const addCircleMember = useCallback(
    (
      member: Omit<
        CircleMember,
        'id' | 'initial' | 'badgeStyle' | 'avatarTone' | 'invitationStatus' | 'assignedItems' | 'unlockRule'
      >,
    ) => {
      const initial = member.name.trim().charAt(0).toUpperCase() || 'M';
      const tones: CircleMember['avatarTone'][] = ['tertiary', 'primary', 'secondary', 'neutral'];
      setVault((prev) => ({
        ...prev,
        circleMembers: [
          ...prev.circleMembers,
          {
            ...member,
            id: `member-${Date.now()}`,
            initial,
            invitationStatus: 'Invite sent · Pending verification',
            assignedItems: [`${member.accessScope} (draft)`],
            unlockRule: member.releaseCondition,
            badgeStyle: member.releaseCondition.toLowerCase().includes('trustee')
              ? 'secondary'
              : 'neutral',
            avatarTone: tones[prev.circleMembers.length % tones.length],
          },
        ],
        completedChecklist: {
          ...prev.completedChecklist,
          invitedTrustee: true,
        },
        activityLog: [
          {
            id: `act-${Date.now()}`,
            text: `Just now · Invited ${member.name} (${member.relationship}) to Circle`,
          },
          ...prev.activityLog,
        ],
      }));
    },
    [],
  );

  const updateTransferPlan = useCallback((patch: Partial<TransferPlan>) => {
    setVault((prev) => ({
      ...prev,
      transferPlan: { ...prev.transferPlan, ...patch },
    }));
  }, []);

  const saveTransferPlan = useCallback(() => {
    setVault((prev) => ({
      ...prev,
      planSaved: true,
      completedChecklist: {
        ...prev.completedChecklist,
        setConnorsPlan: true,
      },
      transferPlan: {
        ...prev.transferPlan,
        savedAt: new Date().toISOString(),
      },
      activityLog: [
        {
          id: `act-${Date.now()}`,
          text: `Just now · Transfer plan saved for ${prev.transferPlan.who}`,
        },
        ...prev.activityLog,
      ],
    }));
  }, []);

  const addRecipientReply = useCallback((reply: string) => {
    const clean = reply.trim();
    if (!clean) return;
    setVault((prev) => ({
      ...prev,
      recipientReplies: [...prev.recipientReplies, clean],
    }));
  }, []);

  const toggleSecuritySetting = useCallback((key: keyof SecuritySettings) => {
    setVault((prev) => {
      const nextValue = !prev.security[key];
      const label =
        key === 'passkeyRequired'
          ? 'Passkey or Face ID'
          : key === 'aiCanRead'
            ? 'LegacyLens AI reading permission'
            : 'Two-trustee release confirmation';
      return {
        ...prev,
        security: {
          ...prev.security,
          [key]: nextValue,
        },
        activityLog: [
          {
            id: `act-${Date.now()}`,
            text: `Just now · ${label} ${nextValue ? 'enabled' : 'paused'}`,
          },
          ...prev.activityLog,
        ],
      };
    });
  }, []);

  const resetVault = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setVault(INITIAL_VAULT_STATE);
  }, []);

  return {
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
  };
}
