export type ViewId =
  | 'site'
  | 'security'
  | 'pricing'
  | 'auth'
  | 'setup'
  | 'dash'
  | 'library'
  | 'collection'
  | 'companion'
  | 'circle'
  | 'transfer'
  | 'billing'
  | 'settings'
  | 'recipient';

export type PaymentMethodId = 'upi' | 'card' | 'atm_card' | 'netbanking' | 'wallet' | 'stripe_checkout';

export interface PaymentTransaction {
  id: string;
  receiptId: string;
  planTier: PlanTier;
  billingCycle: 'monthly' | 'annual';
  currency: 'USD' | 'INR';
  amount: number;
  amountDisplay: string;
  method: PaymentMethodId;
  methodSummary: string;
  status: 'pending' | 'succeeded' | 'failed';
  createdAt: string;
  paidAt?: string;
}

export type LibrarySubView = 'collections' | 'documents' | 'wishes';

export type LibraryCategory =
  | 'all'
  | 'story'
  | 'wishes'
  | 'values'
  | 'memories'
  | 'documents'
  | 'knowledge';

export type DocumentCategory = 'All' | 'Legal' | 'Financial' | 'Property';

export type PlanTier = 'Free' | 'Pro' | 'Family';

export interface UserProfile {
  fullName: string;
  email: string;
  phone: string;
  dob: string;
  country: string;
  address: string;
  planTier: PlanTier;
  avatarUrl: string;
  personalQuote: string;
}

export interface GuidedActionItem {
  id: 'military' | 'money' | 'safe';
  orbLabel: string;
  actionTitle: string;
  prompt: string;
  orbTone: 'sky' | 'silver' | 'mint';
  targetMediaType: MediaItem['mediaType'];
  completed: boolean;
  savedNote?: string;
}

export interface FaceRegion {
  id: string;
  xPercent: number;
  yPercent: number;
  sizePx: number;
  label: string;
  identified: boolean;
}

export interface VoiceReflection {
  durationSeconds: number;
  hasRecordedCustom: boolean;
  audioUrl?: string;
}

export interface CircleMember {
  id: string;
  name: string;
  relationship: string;
  accessScope: string;
  releaseCondition: string;
  invitationStatus: string;
  assignedItems: string[];
  unlockRule: string;
  initial: string;
  badgeStyle: 'secondary' | 'neutral';
  avatarTone: 'tertiary' | 'primary' | 'secondary' | 'neutral';
}

export interface LegacyLensAnalysis {
  title: string;
  summary: string;
  meaningAndContext: string;
  filteredNoise: string;
  keptCount: number;
  filteredCount: number;
  detectedPeople: string[];
  tags: string[];
  recommendedCollection: 'memories' | 'documents' | 'family-stories' | 'knowledge' | 'memorable-trips';
  hasSensitiveData: boolean;
  privacyWarning: string | null;
  suggestedFollowUp: string;
}

export interface MediaItem {
  id: string;
  collectionId: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  imageAlt?: string;
  videoDuration?: string;
  quoteText?: string;
  notes?: string[];
  mediaType: 'Photos' | 'Video' | 'Voice note' | 'Document' | 'Write a story' | 'Life lesson';
  peopleTags?: string[];
  hasAccountWarning?: boolean;
  analysis?: LegacyLensAnalysis;
}

export interface VaultDocument {
  id: string;
  title: string;
  category: Exclude<DocumentCategory, 'All'>;
  meta: string;
  statusTag: string;
  statusTone: 'locked' | 'shared' | 'private';
  summary: string;
}

export interface PersonalWish {
  id: string;
  title: string;
  formatLabel: string;
  recipient: string;
  unlockTrigger: string;
  durationOrLength: string;
  previewText: string;
}

export interface CompanionMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface VaultCollection {
  id: string;
  title: string;
  subtitle: string;
  countLabel: string;
  categories: Exclude<LibraryCategory, 'all'>[];
  icon: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  targetView?: 'collection' | 'transfer';
  targetSubView?: LibrarySubView;
  detailHeadlinePrefix?: string;
  detailHeadlineEm?: string;
  detailDescription?: string;
}

export interface TransferPlan {
  who: string;
  what: string[];
  when: string;
  approver: string;
  sixMonthReminder: boolean;
  savedAt?: string;
}

export interface ActivityEntry {
  id: string;
  text: string;
}

export interface SecuritySettings {
  passkeyRequired: boolean;
  aiCanRead: boolean;
  twoTrusteeRelease: boolean;
}

export interface LegacyVaultState {
  profile: UserProfile;
  guidedActions: GuidedActionItem[];
  collections: VaultCollection[];
  mediaItems: MediaItem[];
  documents: VaultDocument[];
  wishes: PersonalWish[];
  wishesCheckInReminder: boolean;
  companionMessages: CompanionMessage[];
  faceTags: string[];
  faceRegions: FaceRegion[];
  voiceReflection: VoiceReflection;
  circleMembers: CircleMember[];
  transferPlan: TransferPlan;
  planSaved: boolean;
  smartAlbumAdded: boolean;
  recipientReplies: string[];
  activityLog: ActivityEntry[];
  security: SecuritySettings;
  completedChecklist: {
    addedMemory: boolean;
    invitedTrustee: boolean;
    setConnorsPlan: boolean;
  };
}
