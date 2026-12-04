import { bodyProfileSchema } from '@gymos/types';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type HostInstance, type TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandedWait } from '@/components/BrandedWait';
import { AppHeader } from '@/components/ladder/AppHeader';
import { PHOTOS } from '@/components/ladder/photos';
import { PillButton } from '@/components/ladder/PillButton';
import { StepScreen } from '@/components/ladder/StepScreen';
import { LogEntrySheet } from '@/components/LogEntrySheet';
import { Button } from '@/components/ui/Button';
import { FormFrame } from '@/components/ui/FormFrame';
import { Icon } from '@/components/ui/Icon';
import { Input } from '@/components/ui/Input';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { announce, focusElement } from '@/lib/a11y';
import { decimalForSchema } from '@/lib/decimalInput';
import { changeField, blurField, initialForm, submitForm, type FormState } from '@/lib/fieldValidation';
import { i18n } from '@/lib/i18n';
import { BODY_FIELD_ORDER, bodyProfileFace, bodyProfileRules, HEIGHT_FIELD, savedBodyText, WEIGHT_FIELD, type BodyField, type SavedBodyRead } from '@/lib/onboardingBodyProfile';
import { readSavedBody } from '@/lib/readSavedBody';
import { supabase } from '@/lib/supabase';
import { ThemeScope } from '@/lib/theme-context';
import { withTimeout } from '@/lib/withTimeout';
import { getCurrentMember } from '@/services/progress';

// Review finding: how long goHome() waits for the shared `isOnboarded`
// state (see below) to flip before showing a retry option instead of a
// silent, indefinite spinner.
const REDIRECT_TIMEOUT_MS = 8000;
// A read of the saved values that has not answered by then is a failed one, so the member gets the warning and the retry.
const SAVED_READ_TIMEOUT_MS = 8000;
const FOCUS_DELAY_MS = 120;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  body: { gap: spacingTokens['4'] },
  fields: { gap: spacingTokens['4'] },
  logEntry: { alignSelf: 'flex-start' },
  errorLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  errorIcon: { paddingTop: 2 },
  errorText: { flex: 1 },
});

/** MA-27, opened from Profile (`?from=profile`) it is an in-app screen: the app theme and the gym accent. In onboarding it keeps the platform accent (a gym colour is never shown
 * before a gym is known, EXPERIENCE "Accent scope") and is dark like the other sign-up steps; the scope sits here so the colours the screen reads and the log sheet are dark too. */
export default function BodyProfileScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  if (from === 'profile') {
    return (
      <GymAccentColorProvider>
        <BodyProfileContent />
      </GymAccentColorProvider>
    );
  }
  return (
    <ThemeScope scheme="dark">
      <BodyProfileContent />
    </ThemeScope>
  );
}

/** Story 10.1 Task 6. No MA screen ID assigned in EXPERIENCE.md -- a genuine
 * UX gap (see the story's Dev Notes "Open UX Gap"), resolved here with a
 * minimal two-field form + a prominent Skip action (FR-093: "none of it is
 * required"). Inserted between Plan Confirmation and Home
 * (onboarding/plan.tsx); this screen's own Skip/Save handlers wait for the
 * shared `isOnboarded` flip that plan.tsx's write enables.
 *
 * Also gives AC #3's "log an entry" a reachable entry point before the
 * Progress tab exists (Story 10.3): a "Log your first entry" action opens
 * the same route-agnostic LogEntrySheet used later.
 *
 * Story 37.8: presentation only. The Single-question step with Save pinned (and Skip under it): in onboarding the Ladder sign-up frame, from Profile the shared header bar over the
 * shared form frame; the field rules, the validation timing and the faces are
 * the pure lib/onboardingBodyProfile.ts over the shared lib/fieldValidation.ts; the end of onboarding is the branded wait. The write, `goHome` and their order below are the
 * same text as before, apart from the lines that report an error. The write sends both fields, so opened from Profile the saved values are read into them first. */
function BodyProfileContent() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  // Set by (tabs)/profile.tsx's "Body profile" row when it pushes this
  // route as a later, non-onboarding entry point (Review finding) -- lets
  // goHome() return the member to Profile instead of forcing them to Home.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { isOnboarded } = useSession();

  const [form, setForm] = useState<FormState>(() => initialForm({ [HEIGHT_FIELD]: '', [WEIGHT_FIELD]: '' }));
  const heightCm = form[HEIGHT_FIELD].value;
  const startingWeightKg = form[WEIGHT_FIELD].value;
  const [saveFailed, setSaveFailed] = useState(false);
  // Bumped on every failure, so the same words are announced again on a second one.
  const [failAttempt, setFailAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  // Review finding: replaces an unconditional `router.replace('/(tabs)')`
  // immediately after `refreshSession()` -- that resolving only means the
  // token refresh network call finished, not that `useSession()`'s own
  // `onAuthStateChange`-triggered re-fetch of `isOnboarded` (a separate
  // async chain: getClaims() + a gym-status query + a members query) has
  // completed and re-rendered yet. Racing that (especially over a slow
  // connection) let `router.replace` fire while the root `Stack.Protected`
  // guard was still pointed at `onboarding`, crashing `(tabs)` screens that
  // assume their providers (e.g. `OfflineSyncProvider`) are already mounted.
  // Waiting for the *same* shared `isOnboarded` state to flip, then letting
  // `Stack.Protected` swap groups on its own, is the fix -- no imperative
  // navigation across that boundary at all.
  const [redirecting, setRedirecting] = useState(false);
  const [redirectTimedOut, setRedirectTimedOut] = useState(false);
  // Review finding: bumped on every goHome() attempt so the timeout effect
  // below re-runs (and reschedules a fresh timer) even when `redirecting`
  // was already `true` from a prior attempt -- otherwise a second stall
  // after a "Try Again" tap had no timer left to ever flip
  // `redirectTimedOut` again, spinning forever with no way back.
  const [redirectAttempt, setRedirectAttempt] = useState(0);
  // From Profile the fields start with the saved values, and nothing is edited or saved until they have been read: a blank the member never saw filled must not erase a value.
  // In sign-up there is nothing to read.
  const [savedRead, setSavedRead] = useState<SavedBodyRead>(from === 'profile' ? 'reading' : 'ready');
  const [readAttempt, setReadAttempt] = useState(0);
  const unread = savedRead !== 'ready';
  const titleRef = useRef<HostInstance>(null);
  const logButtonRef = useRef<HostInstance>(null);
  const heightRef = useRef<TextInputInstance>(null);
  const weightRef = useRef<TextInputInstance>(null);

  const invalidMessage = t('progress.bodyProfile.errorInvalidInput');
  const rules = useMemo(() => bodyProfileRules(invalidMessage), [invalidMessage]);

  // The title takes the screen reader focus once the navigation has settled (UX-DR158).
  useEffect(() => {
    const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (from !== 'profile') return;
    let cancelled = false;
    void withTimeout(readSavedBody(), SAVED_READ_TIMEOUT_MS)
      .catch(() => null)
      .then((saved) => {
        if (cancelled) return;
        if (!saved) {
          setSavedRead('failed');
          return;
        }
        setForm(
          initialForm({
            [HEIGHT_FIELD]: savedBodyText(saved.height_cm, i18n.language),
            [WEIGHT_FIELD]: savedBodyText(saved.starting_weight_kg, i18n.language),
          }),
        );
        setSavedRead('ready');
      });
    return () => {
      cancelled = true;
    };
  }, [from, readAttempt]);

  useEffect(() => {
    if (!redirecting || isOnboarded) return;
    const timeout = setTimeout(() => setRedirectTimedOut(true), REDIRECT_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [redirecting, isOnboarded, redirectAttempt]);

  function failSave() {
    setSaveFailed(true);
    setFailAttempt((attempt) => attempt + 1);
  }

  function setField(field: BodyField, update: (state: FormState[string]) => FormState[string]) {
    setForm((current) => ({ ...current, [field]: update(current[field]) }));
  }

  // Validates both fields at once; an invalid one shows its error, the first takes focus, and the words are said again when they were already showing (a newly shown error is spoken by the field itself). Returns whether anything is invalid.
  function reportInvalid(): boolean {
    const result = submitForm(form, rules, BODY_FIELD_ORDER);
    setForm(result.form);
    if (result.ok || result.focus === null) return false;
    if (result.announce !== null && form[result.focus].error === result.announce) announce(result.announce);
    (result.focus === HEIGHT_FIELD ? heightRef : weightRef).current?.focus();
    return true;
  }

  function retryRead() {
    setSavedRead('reading');
    setReadAttempt((attempt) => attempt + 1);
  }

  function handleSavePress() {
    // An invalid field never reaches the network; the schema check inside handleSave below stays as the authority.
    if (reportInvalid()) return;
    void handleSave();
  }

  async function goHome() {
    if (from === 'profile') {
      // Already fully onboarded to get here -- no auth-gate refresh needed,
      // just return to where the member came from.
      router.back();
      return;
    }
    // Forces a `TOKEN_REFRESHED` auth event so `useSession()` re-runs its
    // onboarded-state fetch -- `redirecting` below is what actually waits
    // for that fetch's *result*, not this call's own resolution.
    setRedirectTimedOut(false);
    setRedirecting(true);
    setRedirectAttempt((attempt) => attempt + 1);
    try {
      await supabase.auth.refreshSession();
    } catch {
      // Review finding: refreshSession() can reject (e.g. offline). Without
      // this catch, the exception either surfaced as a handleSave()-caught
      // error the user could never see (redirecting was already true, so
      // only the redirecting branch below renders) or an unhandled
      // rejection from the Skip button's un-awaited call site. Falling back
      // to the normal form with a visible error gives the user an
      // immediate, specific path forward instead of an 8s wait for a
      // generic timeout message.
      setRedirecting(false);
      failSave();
    }
    // Once `isOnboarded` flips true (picked up by the effect above via the
    // shared session context), the root `Stack.Protected` guard swaps from
    // `onboarding` to `(tabs)` on its own -- this screen unmounts as part of
    // that swap, so there is nothing further to do here.
  }

  async function handleSave() {
    setSaving(true);
    setSaveFailed(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        failSave();
        return;
      }

      // Resolves the caller's specific current member row (Review finding)
      // -- the previous `.eq('user_id', userId)` update had no gym/member-id
      // scope at all, so a multi-gym member (Story 9.6) would have every
      // non-deactivated membership's height/weight overwritten at once.
      const current = await getCurrentMember(userId);
      if (!current) {
        failSave();
        return;
      }

      const parsed = bodyProfileSchema.safeParse({
        heightCm: decimalForSchema(heightCm),
        startingWeightKg: decimalForSchema(startingWeightKg),
      });
      if (!parsed.success) {
        reportInvalid();
        return;
      }

      const { data, error: updateError } = await supabase
        .from('members')
        .update({
          height_cm: parsed.data.heightCm ?? null,
          starting_weight_kg: parsed.data.startingWeightKg ?? null,
        })
        .eq('id', current.memberId)
        .select('id');

      // Zero-row-update guard (same discipline as onboarding/plan.tsx's
      // memberResult check) -- a stale claim or race must not be silently
      // treated as success.
      if (updateError || !data || data.length === 0) {
        failSave();
        return;
      }

      await goHome();
    } catch {
      failSave();
    } finally {
      setSaving(false);
    }
  }

  const face = bodyProfileFace(redirecting, redirectTimedOut);
  if (face !== 'form') {
    return (
      <BrandedWait
        label={t('common.loading')}
        timedOut={face === 'waitTimedOut'}
        message={t('progress.bodyProfile.errorRedirectTimedOut')}
        retryLabel={t('common.tryAgain')}
        onRetry={() => void goHome()}
      />
    );
  }

  const saveError = t('progress.bodyProfile.errorSaveFailed');
  const title = t('progress.bodyProfile.title');
  // From Profile the member has finished sign-up: nothing is skipped, leaving is a cancel, and an entry is not their first.
  const subtitle = from === 'profile' ? t('progress.bodyProfile.subtitleFromProfile') : t('progress.bodyProfile.subtitle');
  const leaveLabel = from === 'profile' ? t('common.cancel') : t('progress.bodyProfile.skip');
  const logEntryLabel = from === 'profile' ? t('profile.logProgressEntry') : t('progress.bodyProfile.logFirstEntry');
  const readError = t('progress.bodyProfile.errorLoadFailed');

  const action = (
    <>
      {saveFailed ? (
        <LiveAlert key={failAttempt} message={saveError} style={styles.errorLine}>
          <View style={styles.errorIcon}>
            <Icon name="warning-circle" size="sm" color="status-warning-text" />
          </View>
          <Text variant="body-small" style={[styles.errorText, { color: colors.status.warning.text }]}>
            {saveError}
          </Text>
        </LiveAlert>
      ) : null}
      {savedRead === 'failed' ? (
        <>
          <LiveAlert key={readAttempt} message={readError} style={styles.errorLine}>
            <View style={styles.errorIcon}>
              <Icon name="warning-circle" size="sm" color="status-warning-text" />
            </View>
            <Text variant="body-small" style={[styles.errorText, { color: colors.status.warning.text }]}>
              {readError}
            </Text>
          </LiveAlert>
          <Button label={t('common.tryAgain')} variant="tertiary" onPress={retryRead} />
        </>
      ) : null}
      {/* Save cannot be pressed until the saved values are in the fields: it writes both, so a blank the member never saw filled would erase a value. Busy while they are read, gone if the read failed. */}
      {savedRead === 'failed' ? null : <PillButton flush label={t('progress.bodyProfile.save')} loading={saving || savedRead === 'reading'} onPress={handleSavePress} />}
      <Button label={leaveLabel} variant="tertiary" disabled={saving} onPress={() => void goHome()} />
    </>
  );

  const fields = (
    <View style={styles.body}>
      <View style={styles.fields}>
        <Input
          ref={heightRef}
          label={t('progress.bodyProfile.heightLabel')}
          value={heightCm}
          onChangeText={(text) => setField(HEIGHT_FIELD, (field) => changeField(field, text, rules[HEIGHT_FIELD]))}
          onBlur={() => setField(HEIGHT_FIELD, (field) => blurField(field, rules[HEIGHT_FIELD]))}
          onSubmitEditing={() => weightRef.current?.focus()}
          error={form[HEIGHT_FIELD].error}
          disabled={unread}
          keyboardType="decimal-pad"
          returnKeyType="next"
        />
        <Input
          ref={weightRef}
          label={t('progress.bodyProfile.weightLabel')}
          value={startingWeightKg}
          onChangeText={(text) => setField(WEIGHT_FIELD, (field) => changeField(field, text, rules[WEIGHT_FIELD]))}
          onBlur={() => setField(WEIGHT_FIELD, (field) => blurField(field, rules[WEIGHT_FIELD]))}
          error={form[WEIGHT_FIELD].error}
          disabled={unread}
          keyboardType="decimal-pad"
          returnKeyType="done"
        />
      </View>

      <View style={styles.logEntry}>
        <Button ref={logButtonRef} label={logEntryLabel} variant="tertiary" onPress={() => setSheetVisible(true)} />
      </View>
    </View>
  );

  return (
    <>
      {/* Opened from Profile the screen is a pushed route with the shared header bar; in onboarding there is no back control (the system gesture still returns to the plan step). */}
      {from === 'profile' ? (
        <View style={[styles.screen, { backgroundColor: colors.background }]}>
          {/* The safe area takes top, left and right; the form frame carries the bottom inset with its pinned actions, so it is applied once. */}
          <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
            <AppHeader title={title} titleRef={titleRef} onBack={() => router.back()} />
            <FormFrame action={action}>
              <View style={styles.body}>
                <Text variant="body" themeColor="textSecondary">
                  {subtitle}
                </Text>
                {fields}
              </View>
            </FormFrame>
          </SafeAreaView>
        </View>
      ) : (
        <StepScreen photo={PHOTOS.back} title={title} titleRef={titleRef} subtitle={subtitle} action={action}>
          {fields}
        </StepScreen>
      )}

      <LogEntrySheet visible={sheetVisible} onClose={() => setSheetVisible(false)} onSaved={() => setSheetVisible(false)} returnFocusRef={logButtonRef} />
    </>
  );
}
