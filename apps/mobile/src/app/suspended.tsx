import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View, type HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GateHero } from '@/components/GateHero';
import { PillButton } from '@/components/ladder/PillButton';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useGateBranding } from '@/hooks/use-gate-branding';
import { useTheme } from '@/hooks/use-theme';
import { focusElement } from '@/lib/a11y';
import { confirmLogOut } from '@/lib/logOut';

const FOCUS_DELAY_MS = 120;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['6'] },
  card: { marginTop: spacingTokens['4'], padding: spacingTokens['5'] },
  body: { alignItems: 'flex-start', gap: spacingTokens['4'] },
  actions: { paddingTop: spacingTokens['4'] },
});

/**
 * Story 11.4 (AC #1, #3): the mobile-only neutral suspension state.
 * Members never see billing/dunning language -- that relationship is
 * between GymOS and the Owner only, dashboard-only (FR-132; mobile has no
 * Owner-role user at all). Copy is verbatim from EXPERIENCE.md's "V1.5 --
 * New State Patterns" section, identical to the dashboard's non-Owner
 * neutral screen -- do not paraphrase.
 *
 * Story 37.10 (MA-32, archetype Gate): presentation only. Top to bottom, start-aligned, no centred block: the gym's identity (37.9), a 48-point `pause` glyph in
 * `text-secondary`, the statement verbatim at `headline` as the header that takes the screen reader focus, and Log out as the one action (the shared secondary
 * button). Neutral, platform accent, no Check again, no back control, no tab bar. This screen replaces the entire tab navigator with no way back to
 * `(tabs)/profile.tsx`, where sign-out normally lives, so a member on the wrong account needs Log out here: the shared `confirmLogOut` (the confirm, the five cache
 * clears before `signOut`, the failure alert), with the button's spinner while it signs out.
 *
 * Ladder look (2026-12-06): the identity sits on a `rack` photo card (`GateHero`), the pause glyph and the statement (verbatim, unchanged) in one plain `surface` card under it,
 * and Log out is the pill below the card. Platform colours only.
 */
export default function SuspendedScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const identity = useGateBranding();
  const titleRef = useRef<HostInstance>(null);
  const [signingOut, setSigningOut] = useState(false);

  // The statement takes the screen reader focus once the navigation has settled (UX-DR158).
  useEffect(() => {
    const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  function handleLogOut() {
    confirmLogOut(t, undefined, { onStart: () => setSigningOut(true), onFailed: () => setSigningOut(false) });
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* The safe area takes the edges once; the scroll view lets a long gym name or a large font still reach Log out. */}
      <SafeAreaView style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content}>
          <GateHero name={identity.name} logoUri={identity.logoUri} />
          <Card style={styles.card}>
            <View style={styles.body}>
              <Icon name="pause" size="xl" color="text-secondary" />
              <Text ref={titleRef} variant="headline" accessibilityRole="header">
                {t('suspended.message')}
              </Text>
            </View>
          </Card>
          <View style={styles.actions}>
            <PillButton label={t('profile.logOut')} loading={signingOut} onPress={handleLogOut} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
