import { useEffect, useRef } from 'react';
import { TextInput, type TextInputProps } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';

import { motionDurations } from '@/constants/motion';
import { countUpStep, countUpValue } from '@/lib/motion';
import { useReduceMotion } from '@/hooks/use-reduce-motion';

/** The text node a count-up drives. Reanimated updates its `text` on the UI thread, so a frame costs no JavaScript and no layout. */
export const AnimatedCountInput = Animated.createAnimatedComponent(TextInput);

/** Strip the default padding of a text input so it measures like a `Text`. Spread under the caller's own typography style. */
export const COUNT_INPUT_RESET = { padding: 0, margin: 0, includeFontPadding: false } as const;

/** The default numeral text: a whole number. A caller formatting differently (a grouped amount) passes its own `format`, which must be a worklet (start its
 * body with `'worklet'`) because it runs on the UI thread. */
function formatWhole(value: number): string {
  'worklet';
  return String(Math.round(value));
}

/**
 * Story 32.8 (UX-DR104): a numeral that counts up once, for 700 ms on the
 * `ease-enter` curve, by updating one text node (not layout).
 *
 * Render `<AnimatedCountInput {...inputProps} style={[COUNT_INPUT_RESET, type]} />`.
 *
 * - Runs once when the numeral first appears, and again only when `runKey`
 *   changes. A re-render, or a new `to`, never replays it: a new `to` just
 *   shows the new final value.
 * - Under Reduce Motion it shows the final value at once, and never animates
 *   if the setting is turned off afterwards for the same `runKey`.
 * - `inputProps.accessibilityLabel` is the static `label` (the spoken form of
 *   the final value, from `lib/spoken.ts`), so the intermediate values are never
 *   announced. The input is not editable.
 * - `defaultValue` is the final text, so if the animated update ever did not
 *   apply, the member sees the final value rather than nothing.
 */
export function useCountUp({
  to,
  from = 0,
  runKey = 'once',
  label,
  format = formatWhole,
}: {
  to: number;
  from?: number;
  runKey?: string | number;
  label: string;
  format?: (value: number) => string;
}): { inputProps: Pick<TextInputProps, 'editable' | 'accessible' | 'accessibilityLabel' | 'defaultValue' | 'pointerEvents'> & { animatedProps: ReturnType<typeof useAnimatedProps> } } {
  const reduceMotion = useReduceMotion();
  const duration = motionDurations['count-up'];
  const elapsed = useSharedValue(reduceMotion ? duration : 0);
  const playedFor = useRef<string | number | null>(null);

  useEffect(() => {
    const step = countUpStep(playedFor.current, runKey, reduceMotion);
    playedFor.current = step.played;
    if (step.action === 'snap') {
      elapsed.value = duration;
      return;
    }
    if (step.action === 'skip') return;
    elapsed.value = 0;
    // Linear in time; the ease-enter curve is applied by `countUpValue` on the UI thread.
    elapsed.value = withTiming(duration, { duration, easing: Easing.linear });
  }, [runKey, reduceMotion, duration, elapsed]);

  const animatedProps = useAnimatedProps(() => {
    const text = format(countUpValue(elapsed.value, from, to, duration));
    return { text, defaultValue: text } as Partial<TextInputProps>;
  });

  return {
    inputProps: {
      editable: false,
      accessible: true,
      accessibilityLabel: label,
      defaultValue: format(to),
      pointerEvents: 'none',
      animatedProps,
    },
  };
}
