import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailRowList } from '@/components/DetailRowList';
import { ReceiptSkeleton } from '@/components/receipt/ReceiptSkeleton';
import { ReceiptSummary } from '@/components/receipt/ReceiptSummary';
import { receiptStyles as styles } from '@/components/receipt/receiptStyles';
import { BackControl } from '@/components/ui/BackControl';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { Text } from '@/components/ui/Text';
import { BottomTabInset } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { amountParts, receiptRows, receiptStatus } from '@/lib/paymentReceiptView';
import { screenStateOf } from '@/lib/screenState';
import { spokenAmountFcfa } from '@/lib/spoken';
import { supabase } from '@/lib/supabase';
import { getPaymentReceipt, type PaymentReceipt } from '@/services/payments';

// Story 36.8: the rules the screen used to hold inline (the method and status words, the plan or session line, the dates) live in lib/paymentReceiptView.ts, pure and tested;
// the screen keeps the load flow as the same text and composes the pieces under components/receipt and the shared detail rows. The receipt's content and `getPaymentReceipt` are not touched.

/** MA-14. Nested child route of `(tabs)/history/` (Scope Notes) -- reached
 * via `router.push('/history/payment/${id}')` from the Payments tab (Task
 * 4), needs no `Stack.Screen` registration in `_layout.tsx` (unlike `/plan`,
 * a root-level sibling of `(tabs)`). Read-only, no actions (AC #2: "no
 * refund action available to the member"). On mount, resolves the caller's
 * own `members.id` + `gym_id` + `name` (extended past every prior screen's
 * duplicated resolution block, which only ever selects `id` -- this screen
 * also needs `gym_id`/`name` for `getPaymentReceipt`) and the gym's `name`,
 * then fetches the receipt. A `null` result (query error, RLS-denied, or a
 * stale/deleted id) is a single non-distinguished error state -- same
 * discipline as every other screen in this app, no separate "not found"
 * branch. */
export default function PaymentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // Story 36.8: the gym's logo (added to the existing gym-name read), and a retry started from the error face keeps the face up with its spinner while it runs.
  const [gymLogoUrl, setGymLogoUrl] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const loadReceipt = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId || !id) {
        setLoadError(true);
        return;
      }

      const [memberResult, gymResult] = await Promise.all([
        supabase
          .from('members')
          .select('id, gym_id, name')
          .eq('user_id', userId)
          .is('deactivated_at', null)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .limit(1)
          .single(),
        supabase.from('gyms').select('name, logo_url').single(),
      ]);

      if (memberResult.error || !memberResult.data || gymResult.error || !gymResult.data) {
        setLoadError(true);
        return;
      }

      const result = await getPaymentReceipt(
        id,
        memberResult.data.id,
        memberResult.data.gym_id,
        memberResult.data.name,
        gymResult.data.name,
      );

      if (!result) {
        setLoadError(true);
        return;
      }

      setGymLogoUrl(gymResult.data.logo_url);
      setReceipt(result);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadReceipt();
  }, [loadReceipt]);

  async function handleRetry() {
    setRetrying(true);
    try {
      await loadReceipt();
    } finally {
      setRetrying(false);
    }
  }

  // Story 36.8: the amount, the chip and the rows come from the pure rules, built once per receipt and language.
  const amount = useMemo(() => (receipt ? amountParts(receipt.amount, i18n.language) : null), [receipt, i18n.language]);
  const status = useMemo(() => (receipt ? receiptStatus(receipt, t) : null), [receipt, t]);
  const rows = useMemo(() => (receipt ? receiptRows(receipt, i18n.language, t) : []), [receipt, i18n.language, t]);

  // One of three faces (a receipt has no empty state). The first load is the skeleton; a failed load is the single error face with "Try again". The title row is never inside either.
  const { state } = screenStateOf({ loading, hasLoadedOnce: receipt !== null, hasData: receipt !== null, error: loadError, retrying });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* The title row is never inside the skeleton. */}
        <View style={styles.header}>
          <BackControl kind="back" onPress={() => router.back()} />
          <Text variant="heading" accessibilityRole="header" style={styles.headerTitle}>
            {t('paymentDetail.title')}
          </Text>
        </View>

        {/* Story 36.8: a plain scroll container (no logic), over the native tab bar this nested History route sits above. */}
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + BottomTabInset + spacingTokens['4'] }]}>
          {state === 'skeleton' ? <ReceiptSkeleton /> : null}

          {state === 'error' ? (
            <LiveAlert message={[t('paymentDetail.errorLoadTitle'), t('paymentDetail.errorLoadFailed')]} role="alert" style={styles.padded}>
              <ErrorFace title={t('paymentDetail.errorLoadTitle')} body={t('paymentDetail.errorLoadFailed')} onRetry={() => void handleRetry()} retrying={retrying} />
            </LiveAlert>
          ) : null}

          {state === 'content' && receipt && status ? (
            <>
              <ReceiptSummary
                gymName={receipt.gymName}
                gymLogoUrl={gymLogoUrl}
                amount={amount}
                amountSpoken={spokenAmountFcfa(t, receipt.amount, i18n.language)}
                status={status}
              />
              <DetailRowList rows={rows} />
            </>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
