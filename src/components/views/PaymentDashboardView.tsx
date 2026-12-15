import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useClerkAuth } from '../../context/ClerkAuthContext';
import {
  LegacyVaultState,
  PaymentTransaction,
  PlanTier,
} from '../../types/legacy';

interface PaymentDashboardViewProps {
  vault: LegacyVaultState;
  onSelectPlanTier: (tier: PlanTier) => void;
  onShowToast: (msg: string) => void;
}

const PLAN_CATALOG: Record<
  PlanTier,
  {
    USD: { monthly: number; annual: number };
    INR: { monthly: number; annual: number };
    badge?: string;
    features: string[];
  }
> = {
  Free: {
    USD: { monthly: 0, annual: 0 },
    INR: { monthly: 0, annual: 0 },
    features: ['2 GB encrypted storage', '1 trusted person', 'Basic AI tagging'],
  },
  Pro: {
    USD: { monthly: 9, annual: 86 },
    INR: { monthly: 749, annual: 7190 },
    badge: 'Most Popular',
    features: [
      '100 GB encrypted storage',
      '5 trusted people',
      'Full LegacyLens Gemini AI',
      'Scheduled transfer plans',
    ],
  },
  Family: {
    USD: { monthly: 19, annual: 182 },
    INR: { monthly: 1599, annual: 15350 },
    features: [
      '1 TB encrypted storage',
      'Unlimited family circle',
      'Shared family vault',
    ],
  },
};

export function PaymentDashboardView({
  vault,
  onSelectPlanTier,
  onShowToast,
}: PaymentDashboardViewProps) {
  const { getBearerToken } = useClerkAuth();

  const [selectedPlan, setSelectedPlan] = useState<PlanTier>(vault.profile.planTier || 'Pro');
  const [currency, setCurrency] = useState<'USD' | 'INR'>('INR');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  // Checkout state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentTransaction | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const token = await getBearerToken();
      const res = await fetch('/api/payments/history', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) return;
      const data = (await res.json()) as { transactions?: PaymentTransaction[] };
      if (data.transactions) {
        setTransactions(data.transactions);
        const latestPaid = data.transactions.find((tx) => tx.status === 'succeeded');
        if (latestPaid) onSelectPlanTier(latestPaid.planTier);
      }
    } catch {
      // Ignore network errors while history is empty
    }
  }, [getBearerToken, onSelectPlanTier]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') !== 'success') return;
    const transactionId = params.get('transaction_id');
    if (!transactionId) return;

    let active = true;
    const confirmCheckout = async () => {
      for (let attempt = 0; attempt < 6 && active; attempt += 1) {
        try {
          const token = await getBearerToken();
          const response = await fetch(`/api/payments/session/${encodeURIComponent(transactionId)}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          const data = (await response.json()) as { transaction?: PaymentTransaction; error?: string };
          if (response.ok && data.transaction) {
            setTransactions((current) => [data.transaction!, ...current.filter((tx) => tx.id !== data.transaction!.id)]);
            if (data.transaction.status === 'succeeded') {
              onSelectPlanTier(data.transaction.planTier);
              setSelectedReceipt(data.transaction);
              onShowToast(`${data.transaction.planTier} plan payment confirmed.`);
              window.history.replaceState({}, '', window.location.pathname);
              return;
            }
            if (data.transaction.status === 'failed') {
              setErrorMsg('Stripe reported that this payment did not complete. You can try checkout again.');
              window.history.replaceState({}, '', window.location.pathname);
              void loadHistory();
              return;
            }
          }
        } catch {
          // Retry briefly while Stripe finalizes the Checkout Session.
        }
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
      }
      if (active) {
        setErrorMsg('Payment is still processing. Refresh your payment history in a moment.');
        window.history.replaceState({}, '', window.location.pathname);
        void loadHistory();
      }
    };
    void confirmCheckout();
    return () => { active = false; };
  }, [getBearerToken, loadHistory, onSelectPlanTier, onShowToast]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') !== 'cancelled') return;
    window.history.replaceState({}, '', window.location.pathname);
    setErrorMsg('Checkout was cancelled. No payment was taken.');
  }, []);

  const currentAmount = PLAN_CATALOG[selectedPlan][currency][billingCycle];
  const currentPriceDisplay =
    currency === 'INR'
      ? `₹${currentAmount.toLocaleString('en-IN')}`
      : `$${currentAmount}`;

  const handleCreateIntent = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const token = await getBearerToken();
      const res = await fetch('/api/payments/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          planTier: selectedPlan,
          billingCycle,
          currency,
        }),
      });

      const data = (await res.json()) as {
        transaction?: PaymentTransaction;
        url?: string;
        error?: string;
      };

      if (!res.ok || !data.transaction) {
        setErrorMsg(data.error || 'Unable to start payment.');
        return;
      }

      if (data.transaction.status === 'succeeded') {
        onSelectPlanTier(data.transaction.planTier);
        setTransactions((prev) => [data.transaction!, ...prev]);
        setSelectedReceipt(data.transaction);
        onShowToast(`${data.transaction.planTier} plan activated!`);
        return;
      }

      if (!data.url) {
        setErrorMsg('Stripe did not return a Checkout link. Please try again.');
        return;
      }
      window.location.assign(data.url);
    } catch {
      setErrorMsg('Network error connecting to the Payment API.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="panel-enter space-y-gutter-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <div className="flex items-center gap-gutter-sm">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Billing &amp; <em className="italic">Payment Dashboard</em>
            </h1>
            <span className="rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
              Active · {vault.profile.planTier}
            </span>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
            Upgrade or manage your encrypted vault plan with UPI, Credit/Debit Card, ATM Card, NetBanking, or Wallets.
          </p>
        </div>

        {/* Currency & Billing Cycle Controls */}
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="glass-card rounded-full p-1 inline-flex">
            {(['INR', 'USD'] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrency(cur)}
                className={
                  currency === cur
                    ? 'rounded-full px-3.5 py-1 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm'
                    : 'rounded-full px-3.5 py-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }
              >
                {cur === 'INR' ? '₹ INR' : '$ USD'}
              </button>
            ))}
          </div>

          <div className="glass-card rounded-full p-1 inline-flex">
            {(['monthly', 'annual'] as const).map((cycle) => (
              <button
                key={cycle}
                type="button"
                onClick={() => setBillingCycle(cycle)}
                className={
                  billingCycle === cycle
                    ? 'rounded-full px-3.5 py-1 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm shadow-sm'
                    : 'rounded-full px-3.5 py-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }
              >
                {cycle === 'monthly' ? 'Monthly' : 'Annual (Save 20%)'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Plan Selection Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        {(['Free', 'Pro', 'Family'] as PlanTier[]).map((tier) => {
          const info = PLAN_CATALOG[tier];
          const price = info[currency][billingCycle];
          const display =
            currency === 'INR' ? `₹${price.toLocaleString('en-IN')}` : `$${price}`;
          const isSelected = selectedPlan === tier;
          const isCurrent = vault.profile.planTier === tier;

          return (
            <button
              key={tier}
              type="button"
              onClick={() => {
                setSelectedPlan(tier);
                setErrorMsg(null);
              }}
              className={`glass-card rounded-2xl p-gutter-lg text-left flex flex-col justify-between transition-all ${
                isSelected
                  ? 'ring-2 ring-sky-aqua shadow-md -translate-y-0.5'
                  : 'hover:-translate-y-0.5'
              }`}
            >
              <div className="space-y-gutter-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-headline text-title-lg">{tier}</span>
                  {isCurrent ? (
                    <span className="rounded-full px-2.5 py-0.5 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                      Current
                    </span>
                  ) : info.badge ? (
                    <span className="rounded-full px-2.5 py-0.5 bg-sky-aqua/25 text-light-primary dark:text-dark-primary font-label text-label-sm">
                      {info.badge}
                    </span>
                  ) : null}
                </div>
                <p className="font-headline text-headline-md tabular-nums">
                  {display}
                  <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    /{billingCycle === 'monthly' ? 'mo' : 'yr'}
                  </span>
                </p>
                <ul className="space-y-1.5 pt-2">
                  {info.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-center gap-2 font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    >
                      <span className="material-symbols-outlined text-[16px] text-light-secondary dark:text-dark-secondary" aria-hidden="true">
                        check_circle
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-gutter-md">
                <span
                  className={`block text-center rounded-full py-2 font-label text-label-sm ${
                    isSelected
                      ? 'bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink'
                      : 'bg-light-surface-container-lowest/70 dark:bg-dark-surface-container-high'
                  }`}
                >
                  {isSelected ? 'Selected for checkout' : `Select ${tier}`}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Checkout Panel & Order Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div className="lg:col-span-8 glass-card rounded-2xl p-gutter-xl space-y-gutter-lg">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-title-lg">
              Choose payment method
            </h2>
            <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-secondary dark:text-dark-secondary">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                lock
              </span>
              Encrypted checkout API
            </span>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-xl p-3 bg-light-error-container/85 text-light-on-error-container font-body text-body-md">
              {errorMsg}
            </div>
          )}

          <div className="rounded-xl p-gutter-md bg-light-secondary-container/45 text-light-on-secondary-container space-y-2">
            <p className="font-title text-title-md">Secure payment with Stripe</p>
            <p className="font-body text-body-md">
              Stripe Checkout securely collects payment details. Depending on your country, currency, and Stripe account settings, it can offer cards, UPI with QR or app approval, and other enabled methods. This app never asks for your card number, CVV, ATM PIN, or bank OTP.
            </p>
          </div>

          <form onSubmit={handleCreateIntent} className="space-y-gutter-md">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full py-3.5 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-lg shadow-sm hover:-translate-y-0.5 transition-transform disabled:opacity-50"
            >
              {submitting
                ? 'Opening secure checkout…'
                : currentAmount === 0
                  ? 'Activate Free Plan'
                  : `Continue to Stripe · ${currentPriceDisplay}`}
            </button>
          </form>
        </div>
        {/* Order Summary Card */}
        <aside className="lg:col-span-4 glass-card rounded-2xl p-gutter-xl space-y-gutter-md">
          <h2 className="font-headline text-title-lg">Order summary</h2>
          <div className="space-y-2 border-b border-light-outline-variant/30 pb-gutter-md font-body text-body-md">
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Plan
              </span>
              <span className="font-semibold">{selectedPlan}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Billing cycle
              </span>
              <span className="capitalize">{billingCycle}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">Payment</span>
              <span>Stripe secure checkout</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-title text-title-md">Total due</span>
            <span className="font-headline text-headline-md tabular-nums">
              {currentPriceDisplay}
            </span>
          </div>
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Protected by Digital Legacy AI Continuity Guarantee: your archive and transfer rules remain preserved for 12 months even if billing lapses.
          </p>
        </aside>
      </div>

      {/* Billing History & Receipts */}
      <div className="glass-card rounded-2xl p-gutter-xl space-y-gutter-md">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-lg">Payment history &amp; receipts</h2>
          <button
            type="button"
            onClick={() => void loadHistory()}
            className="font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline"
          >
            Refresh
          </button>
        </div>

        {transactions.length === 0 ? (
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            No completed payments yet. Select a plan and complete checkout above to generate a verified receipt.
          </p>
        ) : (
          <div className="divide-y divide-light-outline-variant/25 dark:divide-dark-outline-variant/25">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="py-3 flex flex-wrap items-center justify-between gap-gutter-sm"
              >
                <div>
                  <p className="font-title text-body-md font-semibold">
                    {tx.planTier} Plan ({tx.billingCycle}) · {tx.amountDisplay}
                  </p>
                  <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {tx.methodSummary} · {tx.receiptId} ·{' '}
                    {new Date(tx.paidAt || tx.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm capitalize">
                    {tx.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedReceipt(tx)}
                    className="rounded-full px-3.5 py-1 glass-card font-label text-label-sm"
                  >
                    Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {selectedReceipt && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedReceipt(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-cta-ink/40 backdrop-blur-sm"
        >
          <div className="glass-card rounded-2xl p-gutter-xl max-w-md w-full bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 space-y-gutter-md">
            <div className="flex items-center justify-between">
              <span className="rounded-full px-3 py-1 bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                Payment Verified
              </span>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                aria-label="Close receipt"
                className="w-8 h-8 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <h3 className="font-headline text-title-lg">Digital Legacy AI Receipt</h3>
            <div className="space-y-1.5 font-body text-body-md border-y border-light-outline-variant/30 py-3">
              <p>
                <strong>Receipt ID:</strong> {selectedReceipt.receiptId}
              </p>
              <p>
                <strong>Plan:</strong> {selectedReceipt.planTier} ({selectedReceipt.billingCycle})
              </p>
              <p>
                <strong>Amount Paid:</strong> {selectedReceipt.amountDisplay}
              </p>
              <p>
                <strong>Method:</strong> {selectedReceipt.methodSummary}
              </p>
              <p>
                <strong>Account:</strong> {vault.profile.email}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-full px-4 py-2 glass-card font-label text-label-sm"
              >
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="rounded-full px-5 py-2 bg-gradient-to-r from-mist-aqua to-mint-glow text-cta-ink font-label text-label-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
