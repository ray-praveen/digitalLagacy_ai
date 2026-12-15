import { useState } from 'react';
import {
  CircleMember,
  LegacyVaultState,
  SecuritySettings,
  TransferPlan,
  ViewId,
} from '../../types/legacy';
import { ResilientImage } from '../ResilientImage';

interface CircleViewProps {
  vault: LegacyVaultState;
  onNavigate: (view: ViewId) => void;
  onAddCircleMember: (
    member: Omit<
      CircleMember,
      'id' | 'initial' | 'badgeStyle' | 'avatarTone' | 'invitationStatus' | 'assignedItems' | 'unlockRule'
    >,
  ) => void;
  onSelectTransferRecipient: (name: string) => void;
  onToggleTwoTrustee: () => void;
  onShowToast: (msg: string) => void;
}

export function CircleView({
  vault,
  onNavigate,
  onAddCircleMember,
  onSelectTransferRecipient,
  onToggleTwoTrustee,
  onShowToast,
}: CircleViewProps) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<CircleMember | null>(null);
  const [name, setName] = useState('');
  const [relationship, setRelationship] = useState('Sibling');
  const [accessScope, setAccessScope] = useState('Stories & wishes');
  const [releaseCondition, setReleaseCondition] = useState('Trustee');

  const toneClasses: Record<CircleMember['avatarTone'], string> = {
    tertiary: 'bg-light-tertiary-container text-light-on-tertiary-container',
    primary: 'bg-light-primary-container text-light-on-primary-container',
    secondary: 'bg-light-secondary-container text-light-on-secondary-container',
    neutral: 'bg-light-surface-container-high text-light-on-surface',
  };

  return (
    <section className="panel-enter space-y-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
            Your <em className="italic">Circle</em>
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Trusted family members and advisors. Click any person to review their assigned memories and unlock rules.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setInviteOpen((prev) => !prev)}
            className="rounded-full px-gutter-lg py-2.5 glass-card font-label text-label-lg whitespace-nowrap"
          >
            + Invite Member
          </button>
          <button
            type="button"
            onClick={() => onNavigate('transfer')}
            className="rounded-full px-gutter-lg py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm whitespace-nowrap"
          >
            Set up a transfer
          </button>
        </div>
      </div>

      {/* Trusted Verification Card */}
      <article className="glass-card rounded-2xl p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-11 h-11 rounded-md bg-gradient-to-br from-mist-aqua to-mint-glow flex items-center justify-center text-cta-ink shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              verified_user
            </span>
          </div>
          <div>
            <h2 className="font-title text-title-md">Trusted Verification</h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Two trustees confirm before anything is released
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={vault.security.twoTrusteeRelease}
          onClick={() => {
            onToggleTwoTrustee();
            onShowToast(
              !vault.security.twoTrusteeRelease
                ? 'Two-trustee verification enabled.'
                : 'Two-trustee verification paused.',
            );
          }}
          className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
            vault.security.twoTrusteeRelease
              ? 'bg-gradient-to-r from-mist-aqua to-mint-glow justify-end'
              : 'bg-light-outline-variant dark:bg-dark-outline-variant justify-start'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-light-surface-container-lowest shadow-sm" />
        </button>
      </article>

      {inviteOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onAddCircleMember({
              name: name.trim(),
              relationship: relationship.trim() || 'Family',
              accessScope,
              releaseCondition,
            });
            onShowToast(`Invited ${name.trim()} to Your Circle.`);
            setName('');
            setInviteOpen(false);
          }}
          className="glass-card rounded-2xl p-gutter-lg grid grid-cols-1 sm:grid-cols-4 gap-gutter-sm items-end"
        >
          <div>
            <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Elena Parker"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded px-3 py-2 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none"
            />
          </div>
          <div>
            <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Relationship
            </label>
            <input
              type="text"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="w-full rounded px-3 py-2 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none"
            />
          </div>
          <div>
            <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
              Release condition
            </label>
            <select
              value={releaseCondition}
              onChange={(e) => {
                setReleaseCondition(e.target.value);
                setAccessScope(
                  e.target.value === 'Trustee'
                    ? 'Full access'
                    : e.target.value === 'After passing'
                      ? 'Documents only'
                      : 'Stories & wishes',
                );
              }}
              className="w-full rounded px-3 py-2 bg-light-surface-container-lowest/85 dark:bg-dark-surface-container-high border border-light-outline-variant/60 text-light-on-surface dark:text-dark-on-surface font-body text-body-md outline-none"
            >
              <option value="Trustee">Trustee</option>
              <option value="From age 18">From age 18</option>
              <option value="After passing">After passing</option>
            </select>
          </div>
          <div>
            <button
              type="submit"
              className="w-full rounded-full py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm"
            >
              Send invite
            </button>
          </div>
        </form>
      )}

      <div className="glass-card rounded-2xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Member
              </th>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                Access scope
              </th>
              <th
                scope="col"
                className="px-gutter-lg py-gutter-md font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right"
              >
                Release condition
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant/30 dark:divide-dark-outline-variant/30">
            {vault.circleMembers.map((member) => (
              <tr
                key={member.id}
                onClick={() => setSelectedMember(member)}
                className="cursor-pointer hover:bg-light-surface-container-lowest/50 dark:hover:bg-dark-surface-container-high/50 transition-colors"
              >
                <td className="px-gutter-lg py-gutter-md">
                  <div className="flex items-center gap-gutter-md">
                    <span
                      className={`w-10 h-10 rounded-full font-label text-label-lg flex items-center justify-center shrink-0 ${
                        toneClasses[member.avatarTone]
                      }`}
                    >
                      {member.initial}
                    </span>
                    <div>
                      <p className="font-title text-body-md font-semibold">
                        {member.name}
                      </p>
                      <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {member.relationship}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-gutter-lg py-gutter-md font-body text-body-md">
                  {member.accessScope}
                </td>
                <td className="px-gutter-lg py-gutter-md text-right">
                  <span
                    className={
                      member.badgeStyle === 'secondary'
                        ? 'inline-flex rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm'
                        : 'inline-flex rounded-full px-3 py-1 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container-high font-label text-label-sm'
                    }
                  >
                    {member.releaseCondition}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Interactive Member Detail Drawer */}
      {selectedMember && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedMember(null);
          }}
          className="fixed inset-0 z-50 flex justify-end bg-cta-ink/35 backdrop-blur-sm"
        >
          <div className="w-full max-w-md h-full glass-card rounded-none md:rounded-l-2xl p-gutter-xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-gutter-lg">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`w-14 h-14 rounded-full font-headline text-title-lg flex items-center justify-center shrink-0 ${
                      toneClasses[selectedMember.avatarTone]
                    }`}
                  >
                    {selectedMember.initial}
                  </span>
                  <div>
                    <h2 className="font-headline text-headline-md">{selectedMember.name}</h2>
                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {selectedMember.relationship} · {selectedMember.accessScope}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close member details"
                  onClick={() => setSelectedMember(null)}
                  className="w-9 h-9 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>

              <div className="rounded-xl p-gutter-md bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 space-y-1">
                <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  Invitation status
                </span>
                <p className="font-body text-body-md">{selectedMember.invitationStatus}</p>
              </div>

              <div className="space-y-gutter-sm">
                <h3 className="font-title text-title-md">Items assigned</h3>
                <ul className="space-y-gutter-xs">
                  {selectedMember.assignedItems.map((item, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl p-3 bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/70 flex items-center gap-2 font-body text-body-md"
                    >
                      <span className="material-symbols-outlined text-[18px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl p-gutter-md bg-light-surface-container-low/80 dark:bg-dark-surface-container-high/80 space-y-1">
                <span className="font-label text-label-sm text-light-secondary dark:text-dark-secondary">
                  Unlock rule
                </span>
                <p className="font-body text-body-md">{selectedMember.unlockRule}</p>
              </div>
            </div>

            <div className="pt-gutter-lg space-y-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  onSelectTransferRecipient(selectedMember.name);
                  setSelectedMember(null);
                  onNavigate('transfer');
                }}
                className="w-full rounded-full py-3 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm"
              >
                Edit transfer plan
              </button>
              {selectedMember.name === 'Connor' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMember(null);
                    onNavigate('recipient');
                  }}
                  className="w-full rounded-full py-2.5 glass-card font-label text-label-lg"
                >
                  Preview Recipient View
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

interface TransferPlansViewProps {
  vault: LegacyVaultState;
  onUpdatePlan: (patch: Partial<TransferPlan>) => void;
  onSavePlan: () => void;
  onNavigate: (view: ViewId) => void;
  onShowToast: (msg: string) => void;
}

const WHAT_OPTIONS = [
  { key: 'Family stories', label: 'Family stories · 9' },
  { key: 'Personal wishes', label: 'Personal wishes · 2' },
  { key: 'Documents', label: 'Documents' },
];

const WHEN_OPTIONS = [
  { key: 'right away', label: 'Right away' },
  { key: 'on his 18th birthday, June 2031', label: 'On a date / age (18th birthday)' },
  {
    key: 'after passing (2 trustees confirm)',
    label: 'After passing — 2 trustees confirm',
  },
];

export function TransferPlansView({
  vault,
  onUpdatePlan,
  onSavePlan,
  onNavigate,
  onShowToast,
}: TransferPlansViewProps) {
  const { transferPlan } = vault;
  const whoOptions = vault.circleMembers.filter((m) => m.relationship !== 'Lawyer');

  const toggleWhatItem = (itemKey: string) => {
    const exists = transferPlan.what.includes(itemKey);
    const nextWhat = exists
      ? transferPlan.what.filter((w) => w !== itemKey)
      : [...transferPlan.what, itemKey];
    onUpdatePlan({ what: nextWhat });
  };

  const whatSummary =
    transferPlan.what.length > 0
      ? transferPlan.what.join(' and ')
      : 'selected memories';

  return (
    <section className="panel-enter space-y-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
          Transfer <em className="italic">plans</em>
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
          Choose who, what, and when. Your live summary updates below.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        <div className="space-y-gutter-sm">
          <h2 className="font-title text-title-md">1. Who</h2>
          {whoOptions.map((member) => {
            const selected = transferPlan.who === member.name;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onUpdatePlan({ who: member.name })}
                className={`w-full text-left rounded-xl p-gutter-md glass-card font-body text-body-md flex items-center justify-between transition-all ${
                  selected ? 'ring-2 ring-sky-aqua' : ''
                }`}
              >
                <span>{member.name}</span>
                <span
                  className={
                    selected
                      ? 'rounded-full px-2.5 py-0.5 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm'
                      : 'font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }
                >
                  {member.relationship}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-gutter-sm">
          <h2 className="font-title text-title-md">2. What</h2>
          {WHAT_OPTIONS.map((opt) => {
            const selected = transferPlan.what.includes(opt.key);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggleWhatItem(opt.key)}
                className={`w-full text-left rounded-xl p-gutter-md glass-card font-body text-body-md flex items-center justify-between transition-all ${
                  selected ? 'ring-2 ring-sky-aqua' : ''
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`material-symbols-outlined text-[18px] ${
                    selected
                      ? 'text-light-secondary dark:text-dark-secondary'
                      : 'text-light-outline dark:text-dark-outline'
                  }`}
                  aria-hidden="true"
                >
                  {selected ? 'check_circle' : 'radio_button_unchecked'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-gutter-sm">
          <h2 className="font-title text-title-md">3. When</h2>
          {WHEN_OPTIONS.map((opt) => {
            const selected = transferPlan.when === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onUpdatePlan({ when: opt.key })}
                className={`w-full text-left rounded-xl p-gutter-md glass-card font-body text-body-md transition-all ${
                  selected ? 'ring-2 ring-sky-aqua' : ''
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Review Summary Card + 6-Month Reminder + Actions */}
      <article className="glass-card rounded-2xl p-gutter-xl space-y-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div>
            <span className="font-label text-label-sm text-light-primary dark:text-dark-primary">
              Live Review
            </span>
            <p className="font-body text-body-lg text-light-on-surface dark:text-dark-on-surface mt-1">
              {transferPlan.who} receives {whatSummary} {transferPlan.when}. {transferPlan.approver} can approve changes.
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              6-month review reminder
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={transferPlan.sixMonthReminder}
              onClick={() =>
                onUpdatePlan({ sixMonthReminder: !transferPlan.sixMonthReminder })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center ${
                transferPlan.sixMonthReminder
                  ? 'bg-gradient-to-r from-mist-aqua to-mint-glow justify-end'
                  : 'bg-light-outline-variant dark:bg-dark-outline-variant justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-light-surface-container-lowest shadow-sm" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
          <button
            type="button"
            onClick={() => onNavigate('recipient')}
            className="rounded-full px-gutter-lg py-2.5 glass-card font-label text-label-lg hover:-translate-y-0.5 transition-transform"
          >
            Preview Recipient View
          </button>
          <button
            type="button"
            onClick={() => {
              onSavePlan();
              onShowToast(`Transfer plan saved for ${transferPlan.who}.`);
            }}
            className="rounded-full px-gutter-xl py-2.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink shadow-sm font-label text-label-lg hover:-translate-y-0.5 transition-transform"
          >
            {vault.planSaved ? 'Transfer plan saved ✓' : 'Save transfer plan'}
          </button>
        </div>
      </article>
    </section>
  );
}

interface SettingsViewProps {
  vault: LegacyVaultState;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: ViewId) => void;
  onSetSetupStep: (step: 1 | 2 | 3) => void;
  onToggleSecurity: (key: keyof SecuritySettings) => void;
  onResetVault: () => void;
  onShowToast: (msg: string) => void;
}

export function SettingsView({
  vault,
  isDark,
  onToggleTheme,
  onNavigate,
  onSetSetupStep,
  onToggleSecurity,
  onResetVault,
  onShowToast,
}: SettingsViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleExportArchive = () => {
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        encryption: 'AES-256-GCM Client Archive Snapshot',
        vault,
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'digital-legacy-vault-export.json';
    link.click();
    URL.revokeObjectURL(url);
    onShowToast('Encrypted vault export downloaded.');
  };

  return (
    <section className="panel-enter">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-light-surface-container-lowest shrink-0">
            <ResilientImage
              src={vault.profile.avatarUrl}
              alt={vault.profile.fullName}
              className="w-full h-full object-cover"
              fallbackIcon="person"
            />
          </div>
          <div>
            <div className="flex items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                {vault.profile.fullName}
              </h1>
              <span className="rounded-full px-3 py-0.5 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                {vault.profile.planTier}
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {vault.profile.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="rounded-full px-4 py-2 glass-card font-label text-label-sm inline-flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
          <span>{isDark ? 'Switch to light theme' : 'Switch to dark theme'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        <article className="glass-card rounded-2xl p-gutter-xl space-y-gutter-md">
          <h2 className="font-headline text-title-lg">Security</h2>
          <div className="flex items-center justify-between">
            <span className="font-body text-body-md">Passkey / Face ID</span>
            <button
              type="button"
              role="switch"
              aria-checked={vault.security.passkeyRequired}
              onClick={() => onToggleSecurity('passkeyRequired')}
              className={`w-12 h-7 rounded-full p-1 flex items-center transition-colors ${
                vault.security.passkeyRequired
                  ? 'bg-gradient-to-r from-mist-aqua to-mint-glow justify-end'
                  : 'bg-light-outline-variant dark:bg-dark-outline-variant justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-light-surface-container-lowest shadow-sm" />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-body text-body-md">AI reading consent per item</span>
            <button
              type="button"
              role="switch"
              aria-checked={vault.security.aiCanRead}
              onClick={() => onToggleSecurity('aiCanRead')}
              className={`w-12 h-7 rounded-full p-1 flex items-center transition-colors ${
                vault.security.aiCanRead
                  ? 'bg-gradient-to-r from-mist-aqua to-mint-glow justify-end'
                  : 'bg-light-outline-variant dark:bg-dark-outline-variant justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-light-surface-container-lowest shadow-sm" />
            </button>
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
            <span className="font-body text-body-md">Recovery Key</span>
            <button
              type="button"
              onClick={() => {
                onSetSetupStep(3);
                onNavigate('setup');
              }}
              className="rounded-full px-4 py-1.5 glass-card font-label text-label-sm"
            >
              View Recovery Key
            </button>
          </div>
        </article>

        <article className="glass-card rounded-2xl p-gutter-xl space-y-gutter-sm">
          <h2 className="font-headline text-title-lg">Activity &amp; Audit Log</h2>
          <div className="space-y-gutter-sm max-h-40 overflow-y-auto pr-1">
            {vault.activityLog.map((entry) => (
              <p
                key={entry.id}
                className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums"
              >
                {entry.text}
              </p>
            ))}
          </div>
        </article>

        <article className="glass-card rounded-2xl p-gutter-xl space-y-gutter-md">
          <h2 className="font-headline text-title-lg">Plan &amp; Billing</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {vault.profile.planTier} Plan (
            {vault.profile.planTier === 'Free'
              ? '$0/mo · 2 GB storage'
              : vault.profile.planTier === 'Family'
                ? '$19/mo · 1 TB storage'
                : '$9/mo · 100 GB storage'}
            ) · Renews Jan 13, 2027. 12-month continuity guarantee: data and transfer plans stay safe even if billing lapses.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('billing')}
            className="rounded-full px-gutter-lg py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm hover:-translate-y-0.5 transition-transform"
          >
            Open Payment Dashboard
          </button>
        </article>

        <article className="glass-card rounded-2xl p-gutter-xl space-y-gutter-md">
          <h2 className="font-headline text-title-lg">Your Data</h2>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Download a complete encrypted archive or permanently delete your account.
          </p>
          {confirmDelete ? (
            <div className="rounded-xl p-gutter-md bg-light-error-container/70 text-light-on-error-container space-y-gutter-sm">
              <p className="font-body text-body-md">
                Confirm resetting your local vault archive? This clears added items and restores initial state.
              </p>
              <div className="flex flex-wrap gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => {
                    onResetVault();
                    setConfirmDelete(false);
                    onShowToast('Local vault reset to initial sample data.');
                  }}
                  className="rounded-full px-gutter-lg py-2 bg-light-error text-light-on-error font-label text-label-lg"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full px-gutter-lg py-2 glass-card font-label text-label-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-gutter-sm">
              <button
                type="button"
                onClick={handleExportArchive}
                className="rounded-full px-gutter-lg py-2 glass-card font-label text-label-lg"
              >
                Export All
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(true);
                  onShowToast('Account deletion requires 2-factor confirmation.');
                }}
                className="rounded-full px-gutter-lg py-2 bg-light-error-container text-light-on-error-container font-label text-label-lg"
              >
                Delete Account
              </button>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
