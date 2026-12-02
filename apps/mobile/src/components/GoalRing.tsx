import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { G, Path, Svg } from 'react-native-svg';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { motionDurations, motionEasings } from '@/constants/motion';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { goalRingShowsSecondary } from '@/lib/largeFontLayout';
import { cubicBezier } from '@/lib/motion';
import { ringReveal } from '@/lib/streakHero';
import { arcPaths, RING_DIAMETER, RING_STROKE, type RingView } from '@/lib/weeklyRing';

const DASH = [6, 4];
const AnimatedPath = Animated.createAnimatedComponent(Path);
// The `ease-enter` curve, as plain numbers a worklet can capture.
const [ENTER_X1, ENTER_Y1, ENTER_X2, ENTER_Y2] = motionEasings.enter;

/** Inside the ring when the block has no streak numeral: the visits this week at `hero-numeral` and "of 3" under it (Story 35.4). */
export interface GoalRingCentre {
  value: string;
  of: string;
}

/** One filled or met segment: the fill sits over the track and fades in at its place in the sweep (`ringReveal`), driven by one shared progress value on the UI
 * thread, so the sweep costs no JavaScript per frame. */
function RevealPath({ d, stroke, index, filledCount, progress }: { d: string; stroke: string; index: number; filledCount: number; progress: SharedValue<number> }) {
  const animatedProps = useAnimatedProps(() => ({
    strokeOpacity: ringReveal(cubicBezier(progress.value, ENTER_X1, ENTER_Y1, ENTER_X2, ENTER_Y2), index, filledCount),
  }));
  return <AnimatedPath d={d} stroke={stroke} strokeWidth={RING_STROKE} fill="none" animatedProps={animatedProps} />;
}

/** Story 30.4 / `components.goalRing`, redrawn in Story 35.4 (UX-DR43): a 120pt ring of `goal` equal arc segments, stroke 12. Track and empty segments `border`,
 * progress in the gym accent, a queued scan a dashed accent segment, and a met goal every segment `status-success-fill` with a `check` glyph in
 * `status-success-text`. Read-only, no logic: the view model decides every segment and every word. The ring is ONE accessibility element (role progressbar, value
 * min 0, max goal, now visits, a sentence for a label); the arcs, the numerals and the check glyph are decorative to a screen reader. Colour is never alone: the
 * met state carries a check glyph, a queued scan a dashed outline. The fill sweeps once, on the first appearance, over `duration-slow` on `ease-enter`; under
 * Reduce Motion the final state is drawn at once. A new row for the same mounted ring (cache then fresh) does not replay it. */
export function GoalRing({ ring, centre }: { ring: RingView; centre?: GoalRingCentre | null }) {
  const theme = useTheme();
  const accent = useAccent().fill;
  const reduceMotion = useReduceMotion();
  // Epic 35 review fix: the numeral is capped at 130% but the "of 3" line is not, and the pair overflows the 96 pt inner ring at 200%; above 130% the line is dropped
  // (the ring's one spoken label and the goal row carry it).
  const showSecondary = goalRingShowsSecondary(useWindowDimensions().fontScale);
  const paths = useMemo(() => arcPaths(ring.goal), [ring.goal]);
  const filledCount = useMemo(() => ring.segments.filter((kind) => kind === 'filled' || kind === 'success').length, [ring.segments]);

  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const swept = useRef(false);
  useEffect(() => {
    if (reduceMotion) {
      progress.value = 1;
      swept.current = true;
      return;
    }
    if (swept.current) return;
    swept.current = true;
    progress.value = withTiming(1, { duration: motionDurations.slow, easing: Easing.linear });
  }, [reduceMotion, progress]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={ring.accessibilityLabel}
      accessibilityValue={ring.accessibilityValue}
      style={styles.ring}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.fill}>
        <Svg width={RING_DIAMETER} height={RING_DIAMETER}>
          {paths.map((d, index) => {
            const kind = ring.segments[index];
            return (
              <G key={index}>
                <Path d={d} stroke={theme.border} strokeWidth={RING_STROKE} fill="none" />
                {kind === 'filled' && <RevealPath d={d} stroke={accent} index={index} filledCount={filledCount} progress={progress} />}
                {kind === 'success' && <RevealPath d={d} stroke={theme.colors.status.success.fill} index={index} filledCount={filledCount} progress={progress} />}
                {kind === 'dashed' && <Path d={d} stroke={accent} strokeWidth={RING_STROKE} strokeDasharray={DASH} fill="none" />}
              </G>
            );
          })}
        </Svg>
        {centre ? (
          <View style={styles.centre}>
            {ring.met && (
              <View style={styles.check}>
                <Icon name="check" size="xs" color="status-success-text" />
              </View>
            )}
            <Text variant="hero-numeral">{centre.value}</Text>
            {showSecondary ? (
              <Text variant="body-small" themeColor="textSecondary">
                {centre.of}
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={styles.centre}>
            {ring.met && <Icon name="check" size="xs" color="status-success-text" />}
            <Text variant="stat-numeral">{ring.centre}</Text>
            <Text variant="body-small" themeColor="textSecondary">
              {ring.unit}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: RING_DIAMETER,
    height: RING_DIAMETER,
  },
  fill: {
    width: RING_DIAMETER,
    height: RING_DIAMETER,
  },
  centre: {
    position: 'absolute',
    top: 0,
    start: 0,
    end: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    position: 'absolute',
    top: RING_STROKE + 2,
    alignSelf: 'center',
  },
});
