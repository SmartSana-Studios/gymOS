import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type HostInstance } from 'react-native';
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
import { EXPERIENCE_OPTIONS, experienceFromValue, ladderLine } from '@/lib/onboardingOptions';

const TOTAL_STEPS = 4;
const CURRENT_STEP = 3;
const FOCUS_DELAY_MS = 120;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  header: { paddingStart: spacingTokens['2'], minHeight: spacingTokens['touch-min'], justifyContent: 'center', alignItems: 'flex-start' },
  body: { gap: spacingTokens['4'] },
});

/** MA-07. Local state only (Story 2.7 Task 3/5) -- nothing is written to
 * `members` until MA-08's "Confirm and start".
 *
 * Story 37.6: presentation only. The same shape as the goal step: the Single-question step in
 * the shared form frame with Continue pinned; the three levels, their glyph sizes and
 * descriptions are the pure lib/onboardingOptions.ts, drawn by the shared option row's ladder
 * variant. The selection, the context and the push below are the same text as before. */
export default function ExperienceScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const { experienceLevel, setExperienceLevel } = useOnboardingProgress();
  const titleRef = useRef<HostInstance>(null);

  // The title takes the screen reader focus once the navigation has settled (UX-DR158).
  useEffect(() => {
    const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // One stable handler for the three rungs (they are memoised); nothing ever sets null (a tap selects, never deselects).
  const selectLevel = useCallback(
    (value: string) => {
      const next = experienceFromValue(value);
      if (next !== null) setExperienceLevel(next);
    },
    [setExperienceLevel],
  );

  function handleContinue() {
    // `push`, not `replace` (Review finding): this screen shows a back
    // button wired to `router.back()`, which needs the prior stack entry
    // (goal) preserved to land on it instead of skipping past it.
    router.push('/onboarding/plan');
  }

  const question = t('onboarding.experience.title');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* The safe area takes top, left and right; the form frame carries the bottom inset with its pinned action, so it is applied once. */}
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <BackControl kind="back" onPress={() => router.back()} />
        </View>

        <FormFrame action={<Button label={t('common.continue')} disabled={experienceLevel === null} onPress={handleContinue} />}>
          <View style={styles.body}>
            <ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />

            <Text ref={titleRef} variant="headline" accessibilityRole="header">
              {question}
            </Text>
            <Text variant="body" themeColor="textSecondary">
              {t('onboarding.experience.subtitle')}
            </Text>

            <View accessibilityRole="radiogroup" accessibilityLabel={question}>
              {EXPERIENCE_OPTIONS.map((option, index) => (
                <OptionRow
                  key={option.value}
                  variant="ladder"
                  value={option.value}
                  label={t(option.labelKey)}
                  description={t(option.descriptionKey)}
                  glyph={option.glyph}
                  glyphPoints={option.glyphPoints}
                  line={ladderLine(index, EXPERIENCE_OPTIONS.length)}
                  selected={experienceLevel === option.value}
                  onSelect={selectLevel}
                  accessibilityLabel={t('onboarding.optionLabelDescribed', {
                    name: t(option.labelKey),
                    description: t(option.descriptionKey),
                    position: index + 1,
                    count: EXPERIENCE_OPTIONS.length,
                  })}
                />
              ))}
            </View>
          </View>
        </FormFrame>
      </SafeAreaView>
    </View>
  );
}
