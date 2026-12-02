import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackControl } from '@/components/ui/BackControl';
import { Button } from '@/components/ui/Button';
import { FormFrame } from '@/components/ui/FormFrame';
import { OptionRow } from '@/components/ui/OptionRow';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { focusElement } from '@/lib/a11y';
import { useOnboardingProgress } from '@/lib/onboarding-context';
import { GOAL_OPTIONS, goalFromValue, goalGridColumns } from '@/lib/onboardingOptions';

const TOTAL_STEPS = 4;
const CURRENT_STEP = 2;
const FOCUS_DELAY_MS = 120;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  header: { paddingStart: spacingTokens['2'], minHeight: spacingTokens['touch-min'], justifyContent: 'center', alignItems: 'flex-start' },
  body: { gap: spacingTokens['4'] },
  // One wrapping parent for the four tiles, so a change of font scale only restyles them and none remounts.
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacingTokens['3'] },
});

/** MA-06. Local state only (Story 2.7 Task 3/4) -- nothing is written to
 * `members` until MA-08's "Confirm and start".
 *
 * Story 37.6: presentation only. The Single-question step in the shared form frame with
 * Continue pinned; the four goals and their glyphs are the pure lib/onboardingOptions.ts,
 * drawn by the shared option row's grid variant. The selection, the context and the push
 * below are the same text as before. */
export default function GoalScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { goal, setGoal } = useOnboardingProgress();
  const titleRef = useRef<HostInstance>(null);

  // The title takes the screen reader focus once the navigation has settled (UX-DR158).
  useEffect(() => {
    const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // One stable handler for the four tiles (they are memoised); a value that is none of the four sets nothing, and nothing ever sets null (a tap selects, never deselects).
  const selectGoal = useCallback(
    (value: string) => {
      const next = goalFromValue(value);
      if (next !== null) setGoal(next);
    },
    [setGoal],
  );

  function handleContinue() {
    // `push`, not `replace` (Review finding): this screen shows a back
    // button wired to `router.back()`, which needs the prior stack entry
    // preserved to land on the immediately-prior step instead of skipping
    // past it.
    router.push('/onboarding/experience');
  }

  const fullWidth = goalGridColumns(fontScale) === 1;
  const question = t('onboarding.goal.title');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* The safe area takes top, left and right; the form frame carries the bottom inset with its pinned action, so it is applied once. */}
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <BackControl kind="back" onPress={() => router.back()} />
        </View>

        <FormFrame action={<Button label={t('common.continue')} disabled={goal === null} onPress={handleContinue} />}>
          <View style={styles.body}>
            <ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />

            <Text ref={titleRef} variant="headline" accessibilityRole="header">
              {question}
            </Text>
            <Text variant="body" themeColor="textSecondary">
              {t('onboarding.goal.subtitle')}
            </Text>

            <View accessibilityRole="radiogroup" accessibilityLabel={question} style={styles.grid}>
              {GOAL_OPTIONS.map((option, index) => (
                <OptionRow
                  key={option.value}
                  variant="grid"
                  value={option.value}
                  label={t(option.labelKey)}
                  glyph={option.glyph}
                  selected={goal === option.value}
                  onSelect={selectGoal}
                  fullWidth={fullWidth}
                  accessibilityLabel={t('onboarding.optionLabel', { name: t(option.labelKey), position: index + 1, count: GOAL_OPTIONS.length })}
                />
              ))}
            </View>
          </View>
        </FormFrame>
      </SafeAreaView>
    </View>
  );
}
