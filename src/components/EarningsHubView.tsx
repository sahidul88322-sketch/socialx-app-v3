import { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Clapperboard,
  Clock,
  Heart,
  Landmark,
  Lock,
  ShieldCheck,
  Video,
  Wallet,
} from 'lucide-react';
import type { PaymentAccount, PublicUser, WithdrawalRequest } from '../types/socialx';
import type { SecurityStatusRecord } from '../types/security';
import { auth } from '../lib/firebase';
import {
  createZeroCreatorDashboard,
  subscribeCreatorDashboard,
  type CreatorDashboardData,
  type DashboardRangeKey,
} from '../lib/creatorDashboardService';
import {
  calculateEstimatedEarnings,
  createDefaultCreatorEarnings,
  formatUsdAmount,
  getWithdrawalStatusLabel,
  MAX_WITHDRAWAL_USD,
  MIN_WITHDRAWAL_USD,
  PROCESSING_DAYS_MAX,
  PROCESSING_DAYS_MIN,
  RPM_RATE_USD,
  subscribeCreatorEarnings,
  type CreatorEarningsRecord,
} from '../lib/earningsService';
import {
  createWithdrawalRequest,
  maskPaymentDetails,
  subscribeWithdrawals,
} from '../lib/socialxService';
import {
  formatCompactCount,
  formatFullDateTime,
  sanitizePlaceholderPayoutField,
} from '../lib/validation';

const RANGE_OPTIONS: Array<{ key: DashboardRangeKey; label: string }> = [
  { key: '30d', label: '30 days' },
  { key: '7d', label: '7 days' },
  { key: 'today', label: 'Today' },
];

interface EarningsHubViewProps {
  currentUser: PublicUser | null;
  paymentAccount: PaymentAccount | null;
  securityStatus?: SecurityStatusRecord | null;
  range: DashboardRangeKey;
  onChangeRange: (range: DashboardRangeKey) => void;
  onOpenPayouts?: () => void;
  onOpenPaymentAccount?: () => void;
  onOpenSecurity?: () => void;
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

export function EarningsHubView({
  currentUser,
  paymentAccount,
  securityStatus,
  range,
  onChangeRange,
  onOpenPaymentAccount,
  onOpenSecurity,
  onRequireAuth,
  onNotify,
}: EarningsHubViewProps) {
  const [earnings, setEarnings] = useState<CreatorEarningsRecord>(() =>
    createDefaultCreatorEarnings()
  );
  const [dashboard, setDashboard] = useState<CreatorDashboardData>(() =>
    createZeroCreatorDashboard()
  );
  const [withdrawFormOpen, setWithdrawFormOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);

  const authUid = auth.currentUser?.uid ?? null;
  const isAuthenticatedOwner = Boolean(
    currentUser && authUid && authUid === currentUser.uid
  );

  useEffect(() => {
    if (!isAuthenticatedOwner || !currentUser?.uid) {
      setEarnings(createDefaultCreatorEarnings());
      setDashboard(createZeroCreatorDashboard());
      setWithdrawals([]);
      return;
    }
    const uid = currentUser.uid;
    const unsubEarnings = subscribeCreatorEarnings(uid, setEarnings);
    const unsubDashboard = subscribeCreatorDashboard(uid, setDashboard);
    const unsubWithdrawals = subscribeWithdrawals(
      uid,
      setWithdrawals,
      () => setWithdrawals([])
    );
    return () => {
      unsubEarnings();
      unsubDashboard();
      unsubWithdrawals();
    };
  }, [isAuthenticatedOwner, currentUser?.uid]);

  const minPayout = earnings.minPayoutUSD || MIN_WITHDRAWAL_USD;
  const maxPayout = earnings.maxPayoutUSD || MAX_WITHDRAWAL_USD;
  const daysMin = earnings.processingDaysMin || PROCESSING_DAYS_MIN;
  const daysMax = earnings.processingDaysMax || PROCESSING_DAYS_MAX;
  const processingLabel = `Processing (${daysMin}–${daysMax} business days)`;

  const rangeCards = dashboard.analytics[range];
  const viewsForRange = rangeCards[0]?.value ?? 0;
  const dashboardEarningsRaw = rangeCards[1]?.value ?? 0;
  const rpmEstimatedForRange = calculateEstimatedEarnings(viewsForRange, earnings.rpmRate);
  const approximateEarnings =
    dashboardEarningsRaw > 0 ? dashboardEarningsRaw : rpmEstimatedForRange;

  const isIdentityConfirmed = securityStatus?.verificationStatus === 'confirmed';
  const isTwoFactorEnabled = Boolean(securityStatus?.twoFactorEnabled);
  const rawAccountDetails = sanitizePlaceholderPayoutField(
    paymentAccount?.bankAccountDetails || paymentAccount?.paymentDetails || ''
  );
  const hasPayoutMethod = Boolean(
    paymentAccount &&
      paymentAccount.status !== 'not_configured' &&
      rawAccountDetails.length >= 4
  );
  const maskedBankAccount = hasPayoutMethod
    ? maskPaymentDetails(rawAccountDetails)
    : 'Not set';

  const displayBalance =
    earnings.balance > 0 ? earnings.balance : paymentAccount?.availableBalance ?? 0;

  const latestWithdrawal = withdrawals[0] ?? null;
  const hasActiveWithdrawal = Boolean(
    latestWithdrawal &&
      (latestWithdrawal.status === 'pending' || latestWithdrawal.status === 'processing')
  );

  const derivedStatus: CreatorEarningsRecord['status'] =
    earnings.status === 'locked'
      ? 'locked'
      : latestWithdrawal?.status === 'processing'
        ? 'processing'
        : hasActiveWithdrawal
          ? 'pending'
          : isIdentityConfirmed && hasPayoutMethod
            ? 'eligible'
            : 'pending';

  const statusMeta =
    derivedStatus === 'eligible'
      ? {
          label: 'Eligible',
          classes: 'bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]',
        }
      : derivedStatus === 'processing'
        ? {
            label: processingLabel,
            classes: 'bg-[#E8F1FF] text-[#0A58CA] border-[#BFDBFE]',
          }
        : derivedStatus === 'locked'
          ? {
              label: 'Locked',
              classes: 'bg-[#FEE2E2] text-[#E41E3F] border-[#FECACA]',
            }
          : {
              label: 'In review',
              classes: 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
            };

  const canWithdraw =
    isAuthenticatedOwner &&
    derivedStatus !== 'locked' &&
    isIdentityConfirmed &&
    hasPayoutMethod &&
    displayBalance >= minPayout;

  const withdrawHelper = !isAuthenticatedOwner
    ? 'Sign in to request a bank payout.'
    : derivedStatus === 'locked'
      ? 'Payouts are currently locked.'
      : !isIdentityConfirmed || !hasPayoutMethod
        ? 'Complete identity verification & add bank account first.'
        : displayBalance < minPayout
          ? `Bank payout range: ${formatUsdAmount(minPayout)}–${formatUsdAmount(maxPayout)} USD.`
          : '';

  const rpmLabel = `$${(earnings.rpmRate || RPM_RATE_USD).toFixed(2)} per 1,000 views`;

  async function handleSubmitWithdraw(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticatedOwner || !paymentAccount || !canWithdraw || submitting) return;
    setWithdrawError(null);

    const parsed = Number(withdrawAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setWithdrawError('Enter a valid withdrawal amount in USD.');
      return;
    }
    if (parsed < minPayout) {
      setWithdrawError(`Minimum bank payout is ${formatUsdAmount(minPayout)} USD.`);
      return;
    }
    if (parsed > maxPayout) {
      setWithdrawError(`Maximum bank payout is ${formatUsdAmount(maxPayout)} USD.`);
      return;
    }
    if (parsed > displayBalance) {
      setWithdrawError('Amount exceeds your available balance.');
      return;
    }

    setSubmitting(true);
    try {
      await createWithdrawalRequest(paymentAccount, {
        amount: Math.round(parsed * 100) / 100,
      });
      setWithdrawFormOpen(false);
      setWithdrawAmount('');
      onNotify('Withdrawal request submitted for review.');
    } catch (err) {
      let msg = 'Could not submit withdrawal request. Please try again.';
      if (err instanceof Error && err.message) {
        try {
          const parsedErr = JSON.parse(err.message) as { error?: string };
          msg = parsedErr.error || err.message;
        } catch {
          msg = err.message;
        }
      }
      setWithdrawError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  function toMillis(value: unknown): number {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (
      value &&
      typeof value === 'object' &&
      'toMillis' in value &&
      typeof (value as { toMillis: () => number }).toMillis === 'function'
    ) {
      return (value as { toMillis: () => number }).toMillis();
    }
    return 0;
  }

  if (!isAuthenticatedOwner) {
    return (
      <div className="pt-4 space-y-4">
        <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-6 text-center space-y-3">
          <span className="w-12 h-12 rounded-full bg-white border border-[#BFDBFE] text-[#0A58CA] flex items-center justify-center mx-auto shadow-xs">
            <Lock className="w-5.5 h-5.5" />
          </span>
          <div className="space-y-1">
            <h2 className="text-[17px] font-bold text-[#0F172A]">
              Private creator earnings
            </h2>
            <p className="text-[13px] text-[#334155] leading-relaxed">
              Only the authenticated account owner can view earnings, payout history, or bank details. Sign in to access your private dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequireAuth}
            className="h-10 px-5 rounded-xl bg-[#0A58CA] hover:bg-[#0846A3] text-white text-[13.5px] font-bold cursor-pointer transition-colors"
          >
            Sign in
          </button>
        </div>

        <div className="rounded-2xl border border-[#E2E9F3] bg-white p-3.5 flex items-start gap-3">
          <ShieldCheck className="w-4.5 h-4.5 text-[#0A58CA] shrink-0 mt-0.5" />
          <p className="text-[12px] text-[#475569] leading-relaxed">
            Your information is private. Each user&apos;s Earnings and Payout details are separate and secure. No other user can see your balance or bank information.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pt-2">
      {/* Balance Hero Card (Soft Blue-Gold Gradient) */}
      <div className="p-[1.5px] rounded-2xl bg-gradient-to-r from-[#87B9FF] via-[#DCE7F7] to-[#F3D58D] shadow-xs">
        <div className="rounded-[14.5px] bg-gradient-to-r from-[#E4F0FF] via-[#F7FAFE] to-[#FFF4D1] p-4 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FDE047] via-[#FACC15] to-[#EAB308] border border-[#CA8A04]/40 flex items-center justify-center text-[#854D0E] shadow-xs shrink-0">
                <CircleDollarSign className="w-5.5 h-5.5 stroke-[2.2]" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[#475569]">
                  Current balance
                </p>
                <div className="flex items-baseline gap-1.5">
                  <p className="text-[28px] font-extrabold text-[#0F172A] leading-none tabular-nums tracking-tight">
                    {formatUsdAmount(displayBalance)}
                  </p>
                  <span className="text-[12px] font-bold text-[#475569]">
                    {earnings.currency}
                  </span>
                </div>
              </div>
            </div>

            <span
              className={`px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap shrink-0 ${statusMeta.classes}`}
            >
              {statusMeta.label}
            </span>
          </div>

          {/* Rate & Bank Payout Range Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-[#BFDBFE] text-[12px] font-bold text-[#0A4FD6]">
              <span>RPM:</span>
              <span className="tabular-nums">{rpmLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 border border-[#F3D58D] text-[11.5px] font-semibold text-[#854D0E] tabular-nums">
              Limits: {formatUsdAmount(minPayout)} – {formatUsdAmount(maxPayout)}
            </span>
          </div>

          {/* Bank Processing Timeline Note */}
          <div className="rounded-xl bg-white/80 border border-[#C9DDFB] px-3 py-2 flex items-start gap-2 text-[12px] text-[#1E3A8A]">
            <Building2 className="w-4 h-4 text-[#0A58CA] shrink-0 mt-0.5" />
            <div className="leading-snug">
              <p className="font-semibold">
                Bank processing: {daysMin}–{daysMax} business days
              </p>
              <p className="text-[11.5px] text-[#3B5998]">(Direct to your bank account)</p>
            </div>
          </div>

          {/* Primary CTAs */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!canWithdraw}
                onClick={() => {
                  if (!currentUser) {
                    onRequireAuth();
                    return;
                  }
                  setWithdrawError(null);
                  setWithdrawAmount((prev) =>
                    prev || String(Math.min(maxPayout, Math.max(minPayout, displayBalance)))
                  );
                  setWithdrawFormOpen((v) => !v);
                }}
                className={`h-10 rounded-xl text-[13.5px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  canWithdraw
                    ? 'bg-[#0A58CA] hover:bg-[#0846A3] text-white cursor-pointer'
                    : 'bg-[#CBD5E1] text-[#64748B] cursor-not-allowed'
                }`}
              >
                <Wallet className="w-4 h-4" />
                <span>Withdraw</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    onRequireAuth();
                    return;
                  }
                  onOpenPaymentAccount?.();
                }}
                className="h-10 rounded-xl bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-[13.5px] font-bold text-[#0F172A] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Landmark className="w-4 h-4 text-[#0A58CA]" />
                <span>Payout settings</span>
              </button>
            </div>
            {withdrawHelper && (
              <p className="text-[11.5px] font-medium text-[#64748B]">
                {withdrawHelper}
              </p>
            )}
          </div>

          {/* Inline Bank Withdrawal Request Form */}
          {withdrawFormOpen && canWithdraw && (
            <form
              onSubmit={(e) => void handleSubmitWithdraw(e)}
              className="rounded-xl bg-white border border-[#C9DDFB] p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-bold text-[#0F172A]">Withdraw to bank</span>
                <span className="text-[#64748B] tabular-nums">{maskedBankAccount}</span>
              </div>
              <input
                type="number"
                step="0.01"
                min={minPayout}
                max={Math.min(maxPayout, displayBalance)}
                value={withdrawAmount}
                onChange={(e) => {
                  setWithdrawAmount(e.target.value);
                  setWithdrawError(null);
                }}
                placeholder={`${minPayout}.00 – ${maxPayout}.00 USD`}
                className="w-full h-10 rounded-lg border border-[#CBD5E1] px-3 text-sm font-semibold text-[#0F172A] tabular-nums focus:outline-none focus:border-[#0A58CA]"
              />
              {withdrawError && (
                <p className="text-[12px] font-semibold text-[#E41E3F]">{withdrawError}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setWithdrawFormOpen(false)}
                  className="h-8 px-3 rounded-lg bg-[#E4E6EB] text-xs font-semibold text-[#0F172A] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-8 px-3.5 rounded-lg bg-[#0A58CA] hover:bg-[#0846A3] disabled:opacity-60 text-xs font-bold text-white cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Confirm payout'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Manage your payout account shortcut */}
      <button
        type="button"
        onClick={() => {
          if (!currentUser) {
            onRequireAuth();
            return;
          }
          onOpenPaymentAccount?.();
        }}
        className="w-full rounded-2xl border border-[#E2E9F3] bg-white hover:bg-[#F8FAFC] px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#E8F1FF] text-[#0A58CA] flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-[#0F172A] truncate">
              Manage your payout account
            </p>
            <p className="text-[12px] text-[#64748B] truncate">
              {hasPayoutMethod ? `Bank Transfer · ${maskedBankAccount}` : 'Not set'}
            </p>
          </div>
        </div>
        <ChevronRight className="w-4.5 h-4.5 text-[#94A3B8] shrink-0" />
      </button>

      {/* Privacy Guarantee Card */}
      <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 flex items-start gap-3">
        <span className="w-9 h-9 rounded-full bg-white border border-[#BFDBFE] text-[#0A58CA] flex items-center justify-center shrink-0 mt-0.5">
          <Lock className="w-4 h-4" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-[13.5px] font-bold text-[#0F172A]">
            Privacy notice
          </p>
          <p className="text-[12px] text-[#334155] leading-relaxed">
            Your information is private. Each user&apos;s Earnings and Payout details are separate and secure. No other user can see your balance or bank information.
          </p>
        </div>
      </div>

      {/* Latest Firestore Withdrawal Status Card */}
      {latestWithdrawal && (
        <section className="rounded-2xl border border-[#BFDBFE] bg-[#E8F1FF]/70 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0A4FD6]">
              <Clock className="w-4 h-4 shrink-0" />
              <span>
                {getWithdrawalStatusLabel(latestWithdrawal.status, daysMin, daysMax)}
              </span>
            </span>
            <span className="text-[15px] font-extrabold text-[#0F172A] tabular-nums">
              {formatUsdAmount(latestWithdrawal.amount)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[12px] text-[#475569]">
            <span className="font-semibold truncate">{latestWithdrawal.accountMasked}</span>
            <span className="tabular-nums shrink-0">
              {toMillis(latestWithdrawal.createdAt)
                ? formatFullDateTime(toMillis(latestWithdrawal.createdAt))
                : 'Just submitted'}
            </span>
          </div>
          <p className="text-[11.5px] text-[#1E3A8A]">
            Direct to your bank account · {daysMin}–{daysMax} business days
          </p>
        </section>
      )}

      {/* Time-Range Sync Section (Matches Creator Dashboard Filters) */}
      <section className="rounded-2xl border border-[#E2E9F3] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[15.5px] font-bold text-[#0F172A]">
            Approximate earnings
          </h3>
          <span className="text-[11px] font-semibold text-[#64748B] tabular-nums">
            {formatCompactCount(viewsForRange)} views
          </span>
        </div>

        <div className="flex items-center gap-2">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onChangeRange(opt.key)}
                className={`h-8 px-3.5 rounded-full text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0A58CA] text-white'
                    : 'bg-[#F0F2F5] hover:bg-[#E4E6EB] text-[#0F172A]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-baseline justify-between gap-2 pt-1">
          <p className="text-[26px] font-extrabold text-[#0F172A] tabular-nums tracking-tight leading-none">
            {formatUsdAmount(approximateEarnings)}
          </p>
          <span className="text-[11.5px] font-medium text-[#64748B] tabular-nums">
            ({formatCompactCount(viewsForRange)} / 1,000) × ${RPM_RATE_USD.toFixed(2)}
          </span>
        </div>
      </section>

      {/* Breakdown Cards */}
      <section className="space-y-2.5">
        <h3 className="text-[16px] font-bold text-[#0F172A]">
          Revenue breakdown
        </h3>

        <div className="rounded-2xl border border-[#E2E9F3] bg-white divide-y divide-[#F1F5F9] overflow-hidden">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#0A58CA] flex items-center justify-center shrink-0">
                <Clapperboard className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#0F172A] truncate">
                  Reels Bonus / Views Earnings
                </p>
                <p className="text-[11.5px] text-[#64748B]">{rpmLabel}</p>
              </div>
            </div>
            <span className="text-[15px] font-extrabold text-[#0F172A] tabular-nums shrink-0">
              {formatUsdAmount(earnings.breakdown.reels)}
            </span>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#F3E8FF] text-[#7C3AED] flex items-center justify-center shrink-0">
                <Video className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#0F172A] truncate">
                  Vlog &amp; Long Video Revenue
                </p>
                <p className="text-[11.5px] text-[#64748B]">Long-form watch views</p>
              </div>
            </div>
            <span className="text-[15px] font-extrabold text-[#0F172A] tabular-nums shrink-0">
              {formatUsdAmount(earnings.breakdown.vlogs)}
            </span>
          </div>

          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#FFF6DC] text-[#D97706] flex items-center justify-center shrink-0">
                <Heart className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#0F172A] truncate">
                  Post Engagement / Tips
                </p>
                <p className="text-[11.5px] text-[#64748B]">Interactions &amp; creator stars</p>
              </div>
            </div>
            <span className="text-[15px] font-extrabold text-[#0F172A] tabular-nums shrink-0">
              {formatUsdAmount(earnings.breakdown.engagement)}
            </span>
          </div>
        </div>
      </section>

      {/* Eligibility & Security Checklist */}
      <section className="space-y-2.5">
        <h3 className="text-[16px] font-bold text-[#0F172A]">
          Eligibility &amp; security
        </h3>

        <div className="rounded-2xl border border-[#E2E9F3] bg-white divide-y divide-[#F1F5F9] overflow-hidden">
          <button
            type="button"
            onClick={() => onOpenSecurity?.()}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-4.5 h-4.5 text-[#0A58CA] shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#0F172A] truncate">
                Identity Confirmation
              </span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${
                isIdentityConfirmed
                  ? 'bg-[#DCFCE7] text-[#16A34A]'
                  : 'bg-[#FEF3C7] text-[#D97706]'
              }`}
            >
              {isIdentityConfirmed ? (
                <>
                  <CheckCircle2 className="w-3 h-3" />
                  Confirmed
                </>
              ) : (
                <>
                  <Clock className="w-3 h-3" />
                  Pending
                </>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSecurity?.()}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Lock className="w-4.5 h-4.5 text-[#0A58CA] shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#0F172A] truncate">
                Two-Factor Authentication
              </span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                isTwoFactorEnabled
                  ? 'bg-[#DCFCE7] text-[#16A34A]'
                  : 'bg-[#F1F5F9] text-[#64748B]'
              }`}
            >
              {isTwoFactorEnabled ? 'Enabled' : 'Off'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPaymentAccount?.()}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Landmark className="w-4.5 h-4.5 text-[#0A58CA] shrink-0" />
              <span className="text-[13.5px] font-semibold text-[#0F172A] truncate">
                Payout method
              </span>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                hasPayoutMethod
                  ? 'bg-[#DCFCE7] text-[#16A34A]'
                  : 'bg-[#FEF3C7] text-[#D97706]'
              }`}
            >
              {hasPayoutMethod ? 'Added' : 'Not set'}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
