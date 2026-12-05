import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { STEP_PROGRESS_SEGMENT_GAP, STEP_PROGRESS_SEGMENT_HEIGHT, stepProgress } from '@/lib/stepProgress';

export interface ProgressStepsProps {
  totalSteps: number;
  /** 1-indexed, matching each onboarding screen's existing CURRENT_STEP const. */
  currentStep: number;
}

const styles = StyleSheet.create({
  block: { gap: spacingTokens['2'] },
  label: { textTransform: 'uppercase', letterSpacing: 1 },
  // A plain row, so it fills from the start edge in either direction.
  track: { flexDirection: 'row', gap: STEP_PROGRESS_SEGMENT_GAP },
  segment: { flex: 1, height: STEP_PROGRESS_SEGMENT_HEIGHT, borderRadius: radiusTokens.full },
});

const HIDDEN = Object.freeze({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

/**
 * Story 37.5 (UX-DR54; DESIGN "Step progress", EXPERIENCE `step-progress`): the step indicator of the four onboarding step screens (profile, goal, experience and plan) and nowhere
 * else. One label "Step n of 4", drawn in capitals, above four segments, 4 high with a gap of 4 and pill caps, `accent-fill` up to the step and `border-strong` after (3:1 against the page,
 * so the steps still to come are seen), from the start edge. The label is
 * ONE ICU message (`onboarding.stepIndicator`, `step` and `total`). The whole block is one element with the `progressbar` role, the value 1 to the total and the label as its
 * text; the segments and the drawn label are hidden from assistive technology so nothing is read twice. Not interactive. Onboarding never mounts `GymAccentColorProvider`, so the
 * accent is the platform's (`constants/brand.ts`). No animated value and no per-frame work: the caller changes its step by navigating.
 */
function ProgressStepsBase({ totalSteps, currentStep }: ProgressStepsProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const accent = useAccent();
  const model = stepProgress(currentStep, totalSteps);
  const label = t('onboarding.stepIndicator', { step: model.step, total: model.total });

  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={model.value} style={styles.block}>
      <View {...HIDDEN}>
        <Text variant="body-small-strong" themeColor="textSecondary" style={styles.label}>
          {label}
        </Text>
      </View>
      <View style={styles.track} {...HIDDEN}>
        {model.segments.map((filled, index) => (
          <View key={index} style={[styles.segment, { backgroundColor: filled ? accent.fill : theme.colors.borderStrong }]} />
        ))}
      </View>
    </View>
  );
}

export const ProgressSteps = memo(ProgressStepsBase);
