import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View, type HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GateHero } from '@/components/GateHero';
import { PillButton } from '@/components/ladder/PillButton';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { Text } from '@/components/ui/Text';
import { Timeline } from '@/components/ui/Timeline';
import { spacingTokens } from '@/constants/tokens';
import { useGateBranding } from '@/hooks/use-gate-branding';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { focusElement } from '@/lib/a11y';
import { awaitingSteps } from '@/lib/awaitingSteps';
import { confirmLogOut } from '@/lib/logOut';

const FOCUS_DELAY_MS = 120;
/** The diagram never changes phase, so its pulse key is fixed (the neutral node does not pulse at all). */
const TIMELINE_RUN_KEY = 0;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['6'] },
  body: { gap: spacingTokens['5'] },
  card: { marginTop: spacingTokens['4'], padding: spacingTokens['5'] },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  noteIcon: { paddingTop: 2 },
  noteText: { flex: 1 },
  actions: { gap: spacingTokens['2'], paddingTop: spacingTokens['4'] },
});

/**
 * Story 18.7: neutral blocked state for a member whose registration fee has
 * not been settled by staff. No payment option and no billing language
 * (FR-148, FR-155) -- members never pay the fee from the app. Copy is
 * [ASSUMPTION] pending the UX pass noted in FR-155.
 *
 * Story 37.10 (MA-31, archetype Gate): presentation only. Top to bottom, start-aligned: the gym's identity (37.9), the title at `headline` as the header that takes the
 * screen reader focus, the three-step "you are here" diagram (the shared `Timeline` in its neutral node, from the pure `lib/awaitingSteps.ts`), the message, the note
 * (a live alert), Check again as the primary button in the platform accent (its own spinner while checking, named "Checking") and Log out as a tertiary text button.
 * Ladder look (2026-12-06): the identity sits on a `rack` photo card (`GateHero`), and the title, the diagram, the message and the note are in one plain `surface` card under it,
 * Check again then Log out below the card. Platform colours only.
 * `handleCheckAgain` and the `refresh()` semantics (true still awaiting, false settled so the root guard unmounts this screen, null failed) are the same text as before.
 */
export default function AwaitingRegistrationScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { refresh } = useSession();
  const identity = useGateBranding();
  const titleRef = useRef<HostInstance>(null);
  const [checking, setChecking] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [note, setNote] = useState<'stillAwaiting' | 'refreshFailed' | null>(null);
  const steps = useMemo(() => awaitingSteps(t), [t]);

  // The title takes the screen reader focus once the navigation has settled (UX-DR158).
  useEffect(() => {
    const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  async function handleCheckAgain() {
    setChecking(true);
    setNote(null);
    try {
      const stillAwaiting = await refresh();
      // Settled: the root guard moves the member on and unmounts this screen.
      if (stillAwaiting === null) setNote('refreshFailed');
      else if (stillAwaiting) setNote('stillAwaiting');
    } finally {
      setChecking(false);
    }
  }

  function handleLogOut() {
    confirmLogOut(t, undefined, { onStart: () => setSigningOut(true), onFailed: () => setSigningOut(false) });
  }

  const noteText = note ? t(`awaitingRegistration.${note}`) : null;
  const noteTone = note === 'refreshFailed' ? colors.status.warning.text : colors.status.neutral.text;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* The safe area takes the edges once; the scroll view lets a long gym name or a large font still reach the buttons. */}
      <SafeAreaView style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <GateHero name={identity.name} logoUri={identity.logoUri} />
          <Card style={styles.card}>
            <View style={styles.body}>
              <Text ref={titleRef} variant="headline" accessibilityRole="header">
                {t('awaitingRegistration.title')}
              </Text>
              <Timeline steps={steps} runKey={TIMELINE_RUN_KEY} />
              <Text variant="body">{t('awaitingRegistration.message')}</Text>
              {noteText ? (
                <LiveAlert message={noteText} role="alert" style={styles.note}>
                  <View style={styles.noteIcon}>
                    <Icon name={note === 'refreshFailed' ? 'warning-circle' : 'info'} size="sm" color={note === 'refreshFailed' ? 'status-warning-text' : 'status-neutral-text'} />
                  </View>
                  <Text variant="body-small" style={[styles.noteText, { color: noteTone }]}>
                    {noteText}
                  </Text>
                </LiveAlert>
              ) : null}
            </View>
          </Card>
          <View style={styles.actions}>
            <PillButton
              label={t('awaitingRegistration.checkAgain')}
              accessibilityLabel={checking ? t('awaitingRegistration.checking') : undefined}
              loading={checking}
              onPress={() => void handleCheckAgain()}
            />
            <Button label={t('profile.logOut')} variant="tertiary" loading={signingOut} onPress={handleLogOut} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
