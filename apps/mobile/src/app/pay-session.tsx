import { initiatePaymentSchema } from '@gymos/types';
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
import { Button } from '@/components/ui/Button';
import { FormFrame } from '@/components/ui/FormFrame';
import { Text } from '@/components/ui/Text';
import { Timeline } from '@/components/ui/Timeline';
import * as Haptics from 'expo-haptics';

import { resolveRefusal, SESSION_LAPSE_DAYS } from '@/lib/sessionState';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useAnnounceOnChange } from '@/hooks/use-announce-on-change';
import { usePaymentCancelReady } from '@/hooks/use-payment-cancel-ready';
import { useTheme } from '@/hooks/use-theme';
import { formatFcfa } from '@/lib/localeFormat';
import { paymentAnnouncementKey, paymentPulseKey, paymentTimelineSteps } from '@/lib/paymentTimeline';
import { amountParts } from '@/lib/paymentReceiptView';
import { subscribeToPaymentStatus, fetchPaymentStatus, type WatchedPaymentStatus } from '@/lib/realtime/paymentStatus';
import { spokenAmountFcfa } from '@/lib/spoken';
import { supabase } from '@/lib/supabase';
import { isSubscriptionStatus } from '@/constants/subscription-status';
import {
  cancelMemberPayment,
  getGymTaraMoneyConnectionStatus,
  getPendingMemberPayment,
  initiateSessionPayment,
} from '@/services/payments';
import { getOwnSubscriptionWithPlan, type OwnSubscriptionWithPlan } from '@/services/subscriptions';

// Story 19.11 (MA-17): same values as renew.tsx / RenewalModal.tsx, copied
// rather than imported so renew.tsx stays untouched.
const STILL_WAITING_MS = 45_000;
const POLL_INTERVAL_MS = 5000;

// Matches RenewalModal.tsx's/MemberModal.tsx's own DEFAULT_PHONE_PREFIX
// convention (per-file-copy, not a cross-import) -- only reached if the
// member somehow has no phone on file.
const DEFAULT_PHONE_PREFIX = '+237';

const SESSION_ERROR_KEY: Record<string, string> = {
  charging_disabled: 'paySession.errors.chargingDisabled',
  plan_not_per_session: 'paySession.errors.planNotPerSession',
  session_price_not_set: 'paySession.errors.priceNotSet',
  session_payment_already_in_progress: 'paySession.errors.alreadyInProgress',
  no_active_provider: 'paySession.errors.noProvider',
  gym_credentials_unavailable: 'paySession.errors.noProvider',
  mobile_money_disabled: 'paySession.errors.mobileMoneyDisabled',
  permission_denied: 'common.permissionDenied',
};

type SessionPhase = 'idle' | 'sending' | 'pending' | 'stillWaiting' | 'verified' | 'flagged';

/**
 * Story 19.11 (MA-17): pay for a per-visit session in the app. Mirrors
 * renew.tsx's phase machine and realtime/polling pattern, but calls
 * `initiate_session_payment()` (amount derived server-side from the plan,
 * never sent) and filters pending-payment resume by purpose so this screen
 * and /renew never resume each other's payment. Offered only when charging
 * is on, the plan is pay-per-session with price > 0, and Tara is connected.
 */
export default function PaySessionScreen() {
  return (
    <GymAccentColorProvider>
      <PaySessionScreenContent />
    </GymAccentColorProvider>
  );
}

function PaySessionScreenContent() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notAvailable, setNotAvailable] = useState(false);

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

  const [phase, setPhase] = useState<SessionPhase>('idle');
  const [initiatedPaymentId, setInitiatedPaymentId] = useState<string | null>(null);
  // 0196: when the request being watched was created (epoch ms), so cancelling it is offered once it is five minutes old.
  const [pendingSince, setPendingSince] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const cancelReady = usePaymentCancelReady(initiatedPaymentId ? pendingSince : null);
  const [initiateError, setInitiateError] = useState<string | null>(null);

  const loadPaySession = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setNotAvailable(false);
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

      const [gymResult, subscriptionResult, taraConnected] = await Promise.all([
        supabase.from('gyms').select('charge_guests_per_session').single(),
        getOwnSubscriptionWithPlan(memberRow.id),
        getGymTaraMoneyConnectionStatus(),
      ]);
      if (gymResult.error || !gymResult.data || subscriptionResult.kind === 'error') {
        setLoadError(true);
        return;
      }
      if (subscriptionResult.kind === 'no_subscription') {
        setNotAvailable(true);
        return;
      }
      // Same rule as the refused-scan overlay: an expired/none member is
      // not offered a session (check_in would still refuse them).
      const status = subscriptionResult.data.status;
      const eligible =
        taraConnected &&
        resolveRefusal({
          chargingEnabled: gymResult.data.charge_guests_per_session,
          planType: subscriptionResult.data.planType,
          planPrice: subscriptionResult.data.planPrice,
          planCurrency: subscriptionResult.data.planCurrency,
          subscriptionStatus: isSubscriptionStatus(status) ? status : null,
          timezone: null,
        }) === 'session_required';
      if (!eligible) {
        setNotAvailable(true);
        return;
      }
      setPlan(subscriptionResult.data);

      // Review-class precedent (Story 4.12): resume an already-processing
      // payment instead of letting a re-opened screen offer a second
      // "Confirm" that would fire a duplicate real USSD prompt.
      const pending = await getPendingMemberPayment(memberRow.id, 'session');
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
    void loadPaySession();
  }, [loadPaySession]);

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
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else if (row.status === 'flagged') {
        stopPolling();
        setPhase('flagged');
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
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
      // removeChannel in the cleanup below reports CLOSED; polling must not
      // restart after teardown.
      if (!active) return;
      if (status === 'SUBSCRIBED') {
        // Keep the safety-net poll running: a SUBSCRIBED channel can still miss an event
        // (observed in production 2026-10-12: the status only changed after a reload).
        // The payment may have settled before the channel was live; no
        // event would ever arrive, so read the row once.
        void fetchPaymentStatus(paymentId).then((row) => {
          if (row) handleUpdate(row);
        });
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
      setPayerPhoneError(t('paySession.errors.payerPhoneInvalid'));
      return;
    }

    setPhase('sending');
    // Epic 36 review: the number this session actually sent the request to, so the timeline never names the registered number of a resumed payment.
    setSentPhone(phoneCheck.data);

    const result = await initiateSessionPayment(phoneCheck.data);
    if (result.code !== 'success' || !result.paymentId) {
      setPhase('idle');
      if (result.code === 'gym_suspended') {
        // Story 11.8 AC #4. FR-132: a member must never be told their gym
        // owes money.
        setInitiateError(t('common.gymSuspended'));
      } else {
        setInitiateError(t(SESSION_ERROR_KEY[result.code] ?? 'paySession.errors.initiateFailed'));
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
    const outcome = await cancelMemberPayment(initiatedPaymentId);
    setCancelling(false);
    if (outcome === 'success') {
      handleTryAgain();
      return;
    }
    if (outcome === 'not_pending') return;
    setInitiateError(t(outcome === 'too_recent' ? 'paySession.errors.cancelTooRecent' : 'paySession.errors.cancelFailed'));
  }

  function handleScanNow() {
    // Replace, not push: back from the scanner must not land on a paid
    // screen whose "pay" button is now meaningless.
    router.replace('/checkin');
  }

  // Story 36.11: everything below only decides what is drawn, from the `phase` above; no effect, handler or timer is touched.
  const isWatching = phase === 'pending' || phase === 'stillWaiting';
  const amount = useMemo(() => (plan ? amountParts(plan.planPrice, i18n.language) : null), [plan, i18n.language]);
  const timelineSteps = useMemo(() => paymentTimelineSteps(phase, sentPhone, t), [phase, sentPhone, t]);
  const announcementKey = paymentAnnouncementKey(phase, {
    sent: 'paymentTimeline.announce.sent',
    stillWaiting: 'paySession.pending.stillWaiting',
    confirmed: 'paySession.success.title',
    notApproved: 'paySession.pending.failed',
  });
  useAnnounceOnChange(phase, announcementKey ? t(announcementKey) : '');

  // The primary action of the phase, pinned above the keyboard by the frame; a pending payment has none. The phase is announced by `useAnnounceOnChange` (UX-DR158), so the
  // polite live region this screen used to wrap its phase cards in is gone: one way to say it, never both.
  const action =
    phase === 'verified' ? (
      <PillButton flush label={t('paySession.success.scanButton')} onPress={handleScanNow} />
    ) : phase === 'flagged' ? (
      <>
        <PillButton flush label={t('common.tryAgain')} onPress={handleTryAgain} />
        <Button label={t('common.back')} variant="tertiary" onPress={() => router.back()} />
      </>
    ) : isWatching ? (
      cancelReady ? (
        <>
          {initiateError && <PaymentInitiateError message={initiateError} tone={initiateError === t('common.gymSuspended') ? 'neutral' : 'warning'} />}
          <PillButton flush label={t('paySession.pending.cancelButton')} loading={cancelling} onPress={() => void handleCancelPending()} />
        </>
      ) : null
    ) : (
      <>
        {initiateError && <PaymentInitiateError message={initiateError} tone={initiateError === t('common.gymSuspended') ? 'neutral' : 'warning'} />}
        <PillButton
          flush
          label={
            phase === 'sending'
              ? t('paySession.sendingPaymentRequest')
              : t('paySession.confirmButton', { amount: plan ? formatFcfa(plan.planPrice, i18n.language) : '' })
          }
          loading={phase === 'sending'}
          onPress={() => void handleConfirm()}
        />
        {initiateError && (
          <Button label={t('common.back')} variant="tertiary" onPress={() => router.back()} />
        )}
      </>
    );

  return (
    <View style={[paymentStyles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={paymentStyles.safeArea} edges={['top', 'left', 'right']}>
        {/* The title row is never inside the skeleton or a face: the title at the start, Close at the END edge (this screen is a modal). */}
        <AppHeader title={t('paySession.title')} onClose={() => router.back()} />

        {loading && <PaymentSkeleton />}

        {!loading && loadError && (
          <View style={paymentStyles.padded}>
            <PaymentErrorFace
              title={t('paySession.errors.loadTitle')}
              body={t('paySession.errors.loadFailed')}
              tone="warning"
              onRetry={() => void loadPaySession()}
              backLabel={t('common.back')}
              onBack={() => router.back()}
            />
          </View>
        )}

        {!loading && !loadError && notAvailable && (
          <View style={paymentStyles.padded}>
            <PaymentErrorFace
              title={t('paySession.errors.notAvailableTitle')}
              body={t('paySession.errors.notAvailable')}
              tone="info"
              backLabel={t('common.back')}
              onBack={() => router.back()}
            />
          </View>
        )}

        {!loading && !loadError && !notAvailable && plan && (
          <FormFrame action={action}>
            <View style={paymentStyles.body}>
              <PaymentAmountBlock amount={amount} amountSpoken={spokenAmountFcfa(t, plan.planPrice, i18n.language)} planName={plan.planName}>
                <Text variant="body-small" themeColor="textSecondary">
                  {t('paySession.coversDay')}
                </Text>
                <Text variant="body-small" themeColor="textSecondary">
                  {t('home.sessions.lapseCaption', { days: SESSION_LAPSE_DAYS })}
                </Text>
              </PaymentAmountBlock>

              {phase === 'idle' || phase === 'sending' ? (
                <PaymentPayerPhone
                  label={t('paySession.payerPhone')}
                  hint={t('paySession.payerPhoneHint')}
                  value={payerPhone}
                  onChange={setPayerPhone}
                  disabled={phase === 'sending'}
                  error={payerPhoneError}
                />
              ) : null}

              {timelineSteps ? <Timeline steps={timelineSteps} runKey={paymentPulseKey(phase)} /> : null}

              {phase === 'stillWaiting' ? <PaymentPhaseMessage message={t('paySession.pending.stillWaiting')} /> : null}
              {isWatching && cancelReady ? <PaymentPhaseMessage message={t('paySession.pending.cancelHint')} /> : null}
              {phase === 'verified' ? <PaymentSuccess title={t('paySession.success.title')} description={t('paySession.success.description')} /> : null}
              {phase === 'flagged' ? <PaymentFailure message={t('paySession.pending.failed')} /> : null}
            </View>
          </FormFrame>
        )}
      </SafeAreaView>
    </View>
  );
}
