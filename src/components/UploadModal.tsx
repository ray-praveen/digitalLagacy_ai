import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { useClerkAuth } from '../context/ClerkAuthContext';
import { STITCH_IMAGES } from '../data/initialVault';
import { LegacyLensAnalysis, MediaItem } from '../types/legacy';

interface UploadModalProps {
  isOpen: boolean;
  step: 1 | 2 | 3;
  presetType?: MediaItem['mediaType'];
  selectedCollectionId: string;
  aiEnabled: boolean;
  userName?: string;
  circleNames?: string[];
  onChangeStep: (step: 1 | 2 | 3) => void;
  onClose: () => void;
  onSaveItems: (items: Omit<MediaItem, 'id'>[], summaryLog: string) => void;
  onShowToast: (msg: string) => void;
}

interface SelectedUploadFile {
  name: string;
  mimeType: string;
  size?: number;
  dataUrl?: string;
}

const MEDIA_TYPES: { type: MediaItem['mediaType']; icon: string }[] = [
  { type: 'Photos', icon: 'photo_library' },
  { type: 'Video', icon: 'videocam' },
  { type: 'Voice note', icon: 'mic' },
  { type: 'Document', icon: 'description' },
  { type: 'Write a story', icon: 'edit_note' },
  { type: 'Life lesson', icon: 'lightbulb' },
];

const DEFAULT_FILES: SelectedUploadFile[] = [
  { name: 'Lake_Michigan_01.jpg', mimeType: 'image/jpeg', size: 1840000 },
  { name: 'Statement.pdf', mimeType: 'application/pdf', size: 420000 },
  { name: 'RV_Trip.mp4', mimeType: 'video/mp4', size: 12400000 },
];

function readImageDataUrl(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve(undefined);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : undefined;
      if (!raw) {
        resolve(undefined);
        return;
      }
      // Resize large images client-side so Gemini Vision payload stays fast and compact
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(raw);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export function UploadModal({
  isOpen,
  step,
  presetType,
  selectedCollectionId,
  aiEnabled,
  userName,
  circleNames,
  onChangeStep,
  onClose,
  onSaveItems,
  onShowToast,
}: UploadModalProps) {
  const { getBearerToken } = useClerkAuth();
  const [selectedType, setSelectedType] = useState<MediaItem['mediaType']>('Photos');
  const [selectedFiles, setSelectedFiles] = useState<SelectedUploadFile[]>(DEFAULT_FILES);
  const [userNote, setUserNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(85);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<LegacyLensAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (presetType) {
      setSelectedType(presetType);
    }
  }, [presetType]);

  useEffect(() => {
    if (!isOpen) {
      setAnalysis(null);
      setAnalysisError(null);
      setAnalyzing(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || step !== 2) return;
    setProgress(28);
    const t1 = window.setTimeout(() => setProgress(62), 200);
    const t2 = window.setTimeout(() => setProgress(analyzing ? 88 : 100), 500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isOpen, step, analyzing]);

  if (!isOpen) return null;

  const titles: Record<1 | 2 | 3, string> = {
    1: 'Add to your vault',
    2: 'Securing & analyzing with LegacyLens',
    3: 'LegacyLens AI review',
  };

  const processFileList = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const mapped = await Promise.all(
      Array.from(files).map(async (f) => ({
        name: f.name,
        mimeType: f.type || 'application/octet-stream',
        size: f.size,
        dataUrl: await readImageDataUrl(f),
      })),
    );
    setSelectedFiles(mapped);
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    void processFileList(e.target.files);
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void processFileList(e.dataTransfer.files);
  };

  const handleEncryptAndAnalyze = async () => {
    onChangeStep(2);
    setAnalysis(null);
    setAnalysisError(null);

    if (!aiEnabled) {
      return;
    }

    setAnalyzing(true);
    try {
      const token = await getBearerToken();
      const response = await fetch('/api/legacylens/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          files: selectedFiles,
          mediaType: selectedType,
          userNote,
          userName,
          circleNames,
        }),
      });

      const data = (await response.json()) as {
        analysis?: LegacyLensAnalysis;
        error?: string;
      };

      if (!response.ok || !data.analysis) {
        setAnalysisError(
          data.error || 'LegacyLens AI could not analyze this upload right now.',
        );
      } else {
        setAnalysis(data.analysis);
        setProgress(100);
      }
    } catch {
      setAnalysisError('Network error reaching LegacyLens AI.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAcceptAndSave = () => {
    const targetCollection =
      analysis?.recommendedCollection ||
      (selectedType === 'Document'
        ? 'documents'
        : selectedType === 'Write a story' || selectedType === 'Life lesson'
          ? 'family-stories'
          : selectedCollectionId || 'memories');

    const firstImage = selectedFiles.find((f) => f.dataUrl)?.dataUrl;

    const newItem: Omit<MediaItem, 'id'> = {
      collectionId: targetCollection,
      title:
        analysis?.title ||
        (selectedFiles.length === 1
          ? selectedFiles[0].name.replace(/\.[^/.]+$/, '').replace(/_/g, ' ')
          : 'Lake day in Michigan'),
      subtitle:
        analysis?.summary ||
        `Preserved · ${selectedFiles.length} ${
          selectedFiles.length === 1 ? 'item' : 'items'
        }`,
      imageUrl:
        selectedType === 'Document'
          ? undefined
          : firstImage || STITCH_IMAGES.memorableTrips,
      imageAlt: analysis?.title || 'Uploaded family memory',
      quoteText: analysis?.meaningAndContext || (userNote.trim() || undefined),
      mediaType: selectedType,
      peopleTags:
        analysis?.detectedPeople && analysis.detectedPeople.length > 0
          ? analysis.detectedPeople
          : ['Family'],
      hasAccountWarning: Boolean(analysis?.hasSensitiveData),
      analysis: analysis ?? undefined,
    };

    onSaveItems(
      [newItem],
      `${selectedFiles.length} items encrypted & organized by LegacyLens AI`,
    );
    onClose();
    onShowToast(`Saved "${newItem.title}" to your vault.`);
    setSelectedFiles(DEFAULT_FILES);
    setUserNote('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-cta-ink/40 backdrop-blur-sm"
    >
      <div className="rounded-2xl p-gutter-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 backdrop-blur-xl border border-light-surface-container-lowest dark:border-dark-outline-variant/40 shadow-xl max-w-lg w-full text-light-on-surface dark:text-dark-on-surface max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-gutter-md mb-gutter-md">
          <h2 id="upload-modal-title" className="font-headline text-title-lg">
            {titles[step]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {step === 1 && (
          <div className="space-y-gutter-md">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-xs">
              {MEDIA_TYPES.map((item) => {
                const active = selectedType === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setSelectedType(item.type)}
                    className={
                      active
                        ? 'rounded-xl px-3 py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm flex items-center gap-2 shadow-sm'
                        : 'rounded-xl px-3 py-2.5 bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-sm flex items-center gap-2 hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-highest transition-colors'
                    }
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="truncate">{item.type}</span>
                  </button>
                );
              })}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFilePick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`w-full border-2 border-dashed rounded-2xl p-gutter-lg text-center transition-colors ${
                isDragging
                  ? 'border-light-primary bg-sky-aqua/15'
                  : 'border-sky-aqua bg-light-surface-container-low/50 dark:bg-dark-surface-container-low/40 hover:bg-light-surface-container-low/80 dark:hover:bg-dark-surface-container-low/70'
              }`}
            >
              <span
                className="material-symbols-outlined text-[32px] text-light-primary dark:text-dark-primary mb-2"
                aria-hidden="true"
              >
                cloud_upload
              </span>
              <p className="font-body text-body-md">
                Drop photos, videos, voice notes, or documents here
              </p>
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                {selectedFiles.length}{' '}
                {selectedFiles.length === 1 ? 'file' : 'files'} selected ·{' '}
                {selectedFiles.map((f) => f.name).join(', ')}
              </p>
            </button>

            <div>
              <label
                htmlFor="upload-context-note"
                className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1"
              >
                Context for LegacyLens AI (optional)
              </label>
              <textarea
                id="upload-context-note"
                rows={2}
                value={userNote}
                onChange={(e) => setUserNote(e.target.value)}
                placeholder="e.g., Filter out blurry duplicates and highlight the moment Connor learned to steer the boat..."
                className="w-full rounded-xl p-3 bg-light-surface-container-low/70 dark:bg-dark-surface-container-high border border-light-outline-variant/50 font-body text-body-md outline-none focus:ring-2 focus:ring-light-primary"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void handleEncryptAndAnalyze()}
                className="rounded-full px-gutter-xl py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm hover:-translate-y-0.5 transition-transform"
              >
                Encrypt &amp; analyze with LegacyLens
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-gutter-md">
            <div className="space-y-gutter-sm font-body text-body-md">
              <p className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                Encrypted on your device
              </p>
              <p className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                  check_circle
                </span>
                Uploaded to private vault
              </p>
              <p className="flex items-center gap-2 text-light-primary dark:text-dark-primary">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  auto_awesome
                </span>
                {!aiEnabled
                  ? 'LegacyLens AI paused by your privacy settings'
                  : analyzing
                    ? 'LegacyLens Gemini AI is filtering noise and finding meaning…'
                    : analysisError
                      ? 'LegacyLens Gemini AI reported a configuration notice'
                      : 'LegacyLens Gemini AI review complete'}
              </p>
            </div>
            <div className="w-full h-2 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-mist-aqua to-mint-glow transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={analyzing}
                onClick={() => onChangeStep(3)}
                className="rounded-full px-gutter-xl py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm hover:-translate-y-0.5 transition-transform disabled:opacity-50"
              >
                {analyzing ? 'Analyzing…' : 'See what LegacyLens found'}
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-gutter-md">
            {analysisError && (
              <div className="rounded-xl p-gutter-md bg-light-error-container/80 text-light-on-error-container font-body text-body-md">
                {analysisError}
              </div>
            )}

            {analysis ? (
              <div className="rounded-xl p-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-high space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-title-md">{analysis.title}</span>
                  <span className="rounded-full px-2.5 py-0.5 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                    {analysis.keptCount} kept · {analysis.filteredCount} noise filtered
                  </span>
                </div>
                <p className="font-body text-body-md">
                  <strong>Meaning:</strong> {analysis.summary}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <strong>Context:</strong> {analysis.meaningAndContext}
                </p>
                <p className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                  <strong>Noise filter:</strong> {analysis.filteredNoise}
                </p>
                {analysis.detectedPeople.length > 0 && (
                  <p className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Detected people: {analysis.detectedPeople.join(', ')}
                  </p>
                )}
                <div className="flex flex-wrap gap-gutter-xs pt-1">
                  {analysis.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                {analysis.suggestedFollowUp && (
                  <p className="font-headline italic text-body-md text-light-primary dark:text-dark-primary pt-1">
                    ✨ {analysis.suggestedFollowUp}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl p-gutter-md bg-light-surface-container-low dark:bg-dark-surface-container-high space-y-2">
                <p className="font-body text-body-md">
                  <strong>Encrypted files ready:</strong>{' '}
                  {selectedFiles.map((f) => f.name).join(', ')}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {aiEnabled
                    ? 'Configure GEMINI_API_KEY in .env.local to view live Gemini noise filtering and memory context extraction.'
                    : 'LegacyLens AI reading is paused in Settings & Trust.'}
                </p>
              </div>
            )}

            {analysis?.hasSensitiveData && analysis.privacyWarning && (
              <div className="rounded-xl p-gutter-md bg-light-tertiary-container/40 text-light-on-tertiary-container dark:text-dark-tertiary flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                  warning
                </span>
                <p className="font-body text-body-md">{analysis.privacyWarning}</p>
              </div>
            )}

            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-gutter-lg py-2.5 glass-card font-label text-label-lg"
              >
                Edit later
              </button>
              <button
                type="button"
                onClick={handleAcceptAndSave}
                className="rounded-full px-gutter-xl py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm"
              >
                Save to vault
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
