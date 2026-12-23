import { ANALYTICS_EVENT, initiatePaymentSchema } from '@gymos/types';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/ladder/AppHeader';
import { PillButton } from '@/components/ladder/PillButton';
import { PaymentAmountBlock } from '@/components/payment/PaymentAmountBlock';
import { PaymentErrorFace } from '@/components/payment/PaymentErrorFace';
import { PaymentFailure } from '@/components/payment/PaymentFailure';
import { PaymentInitiateError } from '@/components/payment/PaymentInitiateError';
import { PaymentPayerPhone } from '@/components/payment/PaymentPayerPhone';
import { PaymentPhaseMessage } from '@/components/payment/PaymentPhaseMessage';
import { PaymentSkeleton } from '@/components/payment/PaymentSkeleton';
import { PaymentSuccess } from '@/components/payment/PaymentSuccess';
import { paymentStyles } from '@/components/payment/paymentStyles';
import { FormFrame } from '@/components/ui/FormFrame';
import { Timeline } from '@/components/ui/Timeline';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useAnnounceOnChange } from '@/hooks/use-announce-on-change';
import { usePaymentCancelReady } from '@/hooks/use-payment-cancel-ready';
import { useTheme } from '@/hooks/use-theme';
import { trackJourney, trackRenewal } from '@/lib/journeyEvents';
import { initiateFailureReason } from '@/lib/journeyRules';
import { paymentAnnouncementKey, paymentPulseKey, paymentTimelineSteps } from '@/lib/paymentTimeline';
import { amountParts } from '@/lib/paymentReceiptView';
import { subscribeToPaymentStatus, fetchPaymentStatus, type WatchedPaymentStatus } from '@/lib/realtime/paymentStatus';
import { spokenAmountFcfa } from '@/lib/spoken';
import { supabase } from '@/lib/supabase';
import {
  cancelMemberPayment,
  getGymTaraMoneyConnectionStatus,
  getPendingMemberPayment,
  initiateMemberPayment,
} from '@/services/payments';
import { getOwnSubscriptionWithPlan, type OwnSubscriptionWithPlan } from '@/services/subscriptions';

// Story 4.12 (RenewalModal.tsx)'s own values -- reused verbatim, not
// re-derived, per this story's Dev Notes.
const STILL_WAITING_MS = 45_000;
const POLL_INTERVAL_MS = 5000;

// Matches RenewalModal.tsx's/MemberModal.tsx's own DEFAULT_PHONE_PREFIX
// convention (per-file-copy, not a cross-import) -- only reached if the
// member somehow has no phone on file.
const DEFAULT_PHONE_PREFIX = '+237';

type RenewPhase = 'idle' | 'sending' | 'pending' | 'stillWaiting' | 'verified' | 'flagged';

/**
 * Story 4.15: full-screen mirror of RenewalModal.tsx's `mobile_money` branch
 * (Story 4.12) at a level appropriate for a full-screen mobile flow rather
 * than a modal-within-a-modal. Reached via `router.push('/renew')` from
 * Home's Renew CTA (only shown when the gym is connected, AC #2/#3) -- a
 * flat top-level route matching `plan.tsx`'s existing pattern, registered in
 * `_layout.tsx`. The payer phone defaults to the
 * member's own registered `members.phone` but stays editable -- same "pay
 * from a different phone" precedent as the front-desk flow's payer-phone
 * override (see the `payerPhone` state declaration below for why this
 * diverged from the story's original locked-field default).
 */
export default function RenewScreen() {
  return (
    <GymAccentColorProvider>
      <RenewScreenContent />
    </GymAccentColorProvider>
  );
}

function RenewScreenContent() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [noActivePlan, setNoActivePlan] = useState(false);

  const [memberId, setMemberId] = useState<string | null>(null);
  const [plan, setPlan] = useState<OwnSubscriptionWithPlan | null>(null);

  // Defaults to the member's own registered number, but stays editable --
  // same "pay from a different phone" precedent as the front-desk flow's
  // RenewalModal.tsx payerPhone override (commit 664f9a0). Locking was this
  // story's original recommended default; rejected in favor of edit access
  // during this story's live-evidence session.
  const [payerPhone, setPayerPhone] = useState(DEFAULT_PHONE_PREFIX);
  const [payerPhoneError, setPayerPhoneError] = useState<string | null>(null);
  // Epic 36 review: set only where this session sends the request; a resumed pending payment leaves it null, and the timeline then names no number.
  const [sentPhone, setSentPhone] = useState<string | null>(null);

  const [phase, setPhase] = useState<RenewPhase>('idle');
  const [initiatedPaymentId, setInitiatedPaymentId] = useState<string | null>(null);
  // 0196: when the request being watched was created (epoch ms), so cancelling it is offered once it is five minutes old.
  const [pendingSince, setPendingSince] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const cancelReady = usePaymentCancelReady(initiatedPaymentId ? pendingSince : null);
  const [initiateError, setInitiateError] = useState<string | null>(null);

  const loadRenew = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setNoActivePlan(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        setLoadError(true);
        return;
      }

      const { data: memberRow, error: memberError } = await supabase
        .from('members')
        .select('id, phone')
        .eq('user_id', userId)
        .is('deactivated_at', null)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(1)
        .single();

      if (memberError || !memberRow) {
        setLoadError(true);
        return;
      }

      setMemberId(memberRow.id);
      setPayerPhone(memberRow.phone || DEFAULT_PHONE_PREFIX);

      const subscriptionResult = await getOwnSubscriptionWithPlan(memberRow.id);
      if (subscriptionResult.kind === 'no_subscription') {
        setNoActivePlan(true);
        return;
      }
      if (subscriptionResult.kind === 'error') {
        setLoadError(true);
        return;
      }
      setPlan(subscriptionResult.data);

      // Review-class precedent (Story 4.12): resume an already-processing
      // payment instead of letting a re-opened screen offer a second
      // "Confirm" that would fire a duplicate real USSD prompt.
      const pending = await getPendingMemberPayment(memberRow.id);
      setPendingSince(pending ? Date.parse(pending.createdAt) : null);
      if (pending) {
        setInitiatedPaymentId(pending.paymentId);
        setPhase('pending');
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRenew();
  }, [loadRenew]);

  // Realtime-subscription-with-polling-degrade, mirroring RenewalModal.tsx's
  // established AD-20 pattern exactly.
  useEffect(() => {
    if (!initiatedPaymentId) return;
    const paymentId = initiatedPaymentId;

    let active = true;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    function stopPolling() {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    }

    function handleUpdate(row: { status: WatchedPaymentStatus }) {
      if (!active) return;
      if (row.status === 'verified') {
        stopPolling();
        setPhase('verified');
        // Story 41.2: counted once per payment, a resumed one included. One that settles after the member left is not seen.
        trackRenewal(paymentId, 'verified');
      } else if (row.status === 'flagged') {
        stopPolling();
        setPhase('flagged');
        trackRenewal(paymentId, 'flagged');
      }
      // "processing" is a no-op here -- still waiting, nothing to update.
    }

    function startPolling() {
      if (pollTimer) return;
      pollTimer = setInterval(() => {
        void fetchPaymentStatus(paymentId).then((row) => {
          if (row) handleUpdate(row);
        });
      }, POLL_INTERVAL_MS);
    }

    function handleStatusChange(status: string) {
      if (status === 'SUBSCRIBED') {
        // Keep the safety-net poll running: a SUBSCRIBED channel can still miss an event
        // (observed in production 2026-10-12: the status only changed after a reload).
        return;
      }
      startPolling();
    }

    const channel = subscribeToPaymentStatus(paymentId, handleUpdate, handleStatusChange);
    // Always poll while watching, in addition to Realtime.
    startPolling();

    const stillWaitingTimer = setTimeout(() => {
      setPhase((current) => (current === 'pending' ? 'stillWaiting' : current));
    }, STILL_WAITING_MS);

    return () => {
      active = false;
      stopPolling();
      clearTimeout(stillWaitingTimer);
      void supabase.removeChannel(channel);
    };
  }, [initiatedPaymentId]);

  async function handleConfirm() {
    setInitiateError(null);
    setPayerPhoneError(null);

    const phoneCheck = initiatePaymentSchema.shape.phoneNumber.safeParse(payerPhone.trim());
    if (!phoneCheck.success) {
      setPayerPhoneError(t('renew.errors.payerPhoneInvalid'));
      return;
    }

    setPhase('sending');
    // Epic 36 review: the number this session actually sent the request to, so the timeline never names the registered number of a resumed payment.
    setSentPhone(phoneCheck.data);
    // Story 41.2: one start per request sent; a double tap cannot reach here (the button is busy).
    void trackJourney(ANALYTICS_EVENT.RENEWAL_STARTED);

    const result = await initiateMemberPayment(phoneCheck.data);
    if (result.code !== 'success' || !result.paymentId) {
      setPhase('idle');
      const reason = initiateFailureReason(result);
      if (reason) void trackJourney(ANALYTICS_EVENT.RENEWAL_FAILED, { reason });
      if (result.code === 'gym_credentials_unavailable') {
        setInitiateError(t('renew.errors.gymCredentialsUnavailable'));
      } else if (result.code === 'mobile_money_disabled') {
        setInitiateError(t('renew.errors.mobileMoneyDisabled'));
      } else if (result.code === 'permission_denied') {
        setInitiateError(t('common.permissionDenied'));
      } else if (result.code === 'no_active_plan') {
        setInitiateError(t('renew.errors.noActivePlan'));
      } else if (result.code === 'not_eligible_for_renewal') {
        setInitiateError(t('renew.errors.notEligible'));
      } else if (result.code === 'payment_already_pending') {
        setInitiateError(t('renew.errors.paymentAlreadyPending'));
      } else if (result.code === 'gym_suspended') {
        // Story 11.8 AC #4. FR-132: a member must never be told their gym
        // owes money -- that is between GymOS and the Owner alone.
        setInitiateError(t('common.gymSuspended'));
      } else {
        setInitiateError(t('renew.errors.initiateFailed'));
      }
      return;
    }

    setPendingSince(Date.now());
    setInitiatedPaymentId(result.paymentId);
    setPhase('pending');
  }

  function handleTryAgain() {
    setInitiatedPaymentId(null);
    setInitiateError(null);
    setPhase('idle');
  }

  // 0196: gives up on a request nobody approved and returns to the form, where the payer number can be changed. A request that already left `processing` (approved, declined or
  // expired meanwhile) is reported by the watch above, so 'not_pending' is not an error here.
  async function handleCancelPending() {
    if (!initiatedPaymentId || cancelling) return;
    setInitiateError(null);
    setCancelling(true);
    trackRenewal(initiatedPaymentId, 'cancel_asked');
    const outcome = await cancelMemberPayment(initiatedPaymentId);
    setCancelling(false);
    trackRenewal(initiatedPaymentId, `cancel_${outcome}`);
    if (outcome === 'success') {
      handleTryAgain();
      return;
    }
    if (outcome === 'not_pending') return;
    setInitiateError(t(outcome === 'too_recent' ? 'renew.errors.cancelTooRecent' : 'renew.errors.cancelFailed'));
  }

  function handleDone() {
    // Home's own useFocusEffect (Story 4.15) re-runs its subscription-status
    // query whenever the tab regains focus -- navigating back is enough to
    // refresh the badge/expiry without a second refresh mechanism.
    router.back();
  }

  // Story 36.11: everything below only decides what is drawn, from the `phase` above; no effect, handler or timer is touched.
  const isWatching = phase === 'pending' || phase === 'stillWaiting';
  const amount = useMemo(() => (plan ? amountParts(plan.planPrice, i18n.language) : null), [plan, i18n.language]);
  const timelineSteps = useMemo(() => paymentTimelineSteps(phase, sentPhone, t), [phase, sentPhone, t]);
  const announcementKey = paymentAnnouncementKey(phase, {
    sent: 'paymentTimeline.announce.sent',
    stillWaiting: 'renew.pending.stillWaiting',
    confirmed: 'renew.success.title',
    notApproved: 'renew.pending.failed',
  });
  useAnnounceOnChange(phase, announcementKey ? t(announcementKey) : '');

  // The primary action of the phase, pinned above the keyboard by the frame; a pending payment has none.
  const action =
    phase === 'verified' ? (
      <PillButton flush label={t('renew.success.doneButton')} onPress={handleDone} />
    ) : phase === 'flagged' ? (
      <PillButton flush label={t('common.tryAgain')} onPress={handleTryAgain} />
    ) : isWatching ? (
      cancelReady ? (
        <>
          {initiateError && <PaymentInitiateError message={initiateError} tone={initiateError === t('common.gymSuspended') ? 'neutral' : 'warning'} />}
          <PillButton flush label={t('renew.pending.cancelButton')} loading={cancelling} onPress={() => void handleCancelPending()} />
        </>
      ) : null
    ) : (
      <>
        {initiateError && <PaymentInitiateError message={initiateError} tone={initiateError === t('common.gymSuspended') ? 'neutral' : 'warning'} />}
        <PillButton
          flush
          label={phase === 'sending' ? t('renew.sendingPaymentRequest') : t('renew.confirmButton')}
          loading={phase === 'sending'}
          onPress={() => void handleConfirm()}
        />
      </>
    );

  return (
    <View style={[paymentStyles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={paymentStyles.safeArea} edges={['top', 'left', 'right']}>
        {/* The title row is never inside the skeleton or a face: the title at the start, Close at the END edge (this screen is a modal). */}
        <AppHeader title={t('renew.title')} onClose={() => router.back()} />

        {loading && <PaymentSkeleton />}

        {!loading && loadError && (
          <View style={paymentStyles.padded}>
            <PaymentErrorFace
              title={t('renew.errors.loadTitle')}
              body={t('renew.errors.loadFailed')}
              tone="warning"
              onRetry={() => void loadRenew()}
              backLabel={t('common.back')}
              onBack={() => router.back()}
            />
          </View>
        )}

        {!loading && !loadError && noActivePlan && (
          <View style={paymentStyles.padded}>
            <PaymentErrorFace
              title={t('renew.errors.noPlanTitle')}
              body={t('renew.errors.noActivePlan')}
              tone="warning"
              backLabel={t('common.back')}
              onBack={() => router.back()}
            />
          </View>
        )}

        {!loading && !loadError && !noActivePlan && plan && (
          <FormFrame action={action}>
            <View style={paymentStyles.body}>
              <PaymentAmountBlock amount={amount} amountSpoken={spokenAmountFcfa(t, plan.planPrice, i18n.language)} planName={plan.planName} />

              {phase === 'idle' || phase === 'sending' ? (
                <PaymentPayerPhone
                  label={t('renew.payerPhone')}
                  hint={t('renew.payerPhoneHint')}
                  value={payerPhone}
                  onChange={setPayerPhone}
                  disabled={phase === 'sending'}
                  error={payerPhoneError}
                />
              ) : null}

              {timelineSteps ? <Timeline steps={timelineSteps} runKey={paymentPulseKey(phase)} /> : null}

              {phase === 'stillWaiting' ? <PaymentPhaseMessage message={t('renew.pending.stillWaiting')} /> : null}
              {isWatching && cancelReady ? <PaymentPhaseMessage message={t('renew.pending.cancelHint')} /> : null}
              {phase === 'verified' ? <PaymentSuccess title={t('renew.success.title')} description={t('renew.success.description')} /> : null}
              {phase === 'flagged' ? <PaymentFailure message={t('renew.pending.failed')} /> : null}
            </View>
          </FormFrame>
        )}
      </SafeAreaView>
    </View>
  );
}
