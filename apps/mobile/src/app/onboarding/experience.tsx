import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';

import { PHOTOS } from '@/components/ladder/photos';
import { PillButton } from '@/components/ladder/PillButton';
import { StepScreen } from '@/components/ladder/StepScreen';
import { OptionRow } from '@/components/ui/OptionRow';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { spacingTokens } from '@/constants/tokens';
import { FONT_SCALE_STACK, focusElement } from '@/lib/a11y';
import { useOnboardingProgress } from '@/lib/onboarding-context';
import { EXPERIENCE_OPTIONS, experienceFromValue } from '@/lib/onboardingOptions';

const TOTAL_STEPS = 4;
const CURRENT_STEP = 3;
const FOCUS_DELAY_MS = 120;

const styles = StyleSheet.create({
  cards: { gap: spacingTokens['3'] },
});

/** MA-07. Local state only (Story 2.7 Task 3/5) -- nothing is written to
 * `members` until MA-08's "Confirm and start".
 *
 * Story 37.6: presentation only. The same shape as the goal step: the Single-question step
 * (the Ladder sign-up frame, with Continue pinned); the three levels, their glyph sizes and
 * descriptions are the pure lib/onboardingOptions.ts, drawn as cards by the shared option row's
 * ladder variant. The selection, the context and the push below are the same text as before. */
export default function ExperienceScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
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
  // At a large font size the glyph goes above the words, so a long level name keeps the card's full width.
  const stacked = fontScale > FONT_SCALE_STACK;

  return (
    <StepScreen
      photo={PHOTOS.ropes}
      onBack={() => router.back()}
      progress={<ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />}
      title={question}
      titleRef={titleRef}
      subtitle={t('onboarding.experience.subtitle')}
      action={<PillButton flush label={t('common.continue')} disabled={experienceLevel === null} onPress={handleContinue} />}>
      <View accessibilityRole="radiogroup" style={styles.cards}>
        {EXPERIENCE_OPTIONS.map((option, index) => (
          <OptionRow
            key={option.value}
            variant="ladder"
            value={option.value}
            label={t(option.labelKey)}
            description={t(option.descriptionKey)}
            glyph={option.glyph}
            glyphPoints={option.glyphPoints}
            stacked={stacked}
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
    </StepScreen>
  );
}
