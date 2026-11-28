import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

import { pulseKeyframes, pulsePlan } from '@/lib/motion';
import { useReduceMotion } from '@/hooks/use-reduce-motion';

// One plan for the whole app: at most three cycles or 5 s, whichever is first.
const PLAN = pulsePlan();

/**
 * Story 32.8 (UX-DR102, WCAG 2.2.2): an opacity pulse that stops. It runs
 * `PLAN.cycles` cycles (three of 1600 ms, 4.8 s), then holds opacity 1, and
 * runs again only when `runKey` changes (a new scan session, a new payment
 * phase, a new focus). With Reduce Motion on, or `active` false, it never
 * starts: opacity is 1 and the caller draws the static end state.
 *
 * The whole pulse is one native-driver timing from 0 to `cycles`, read through
 * a piecewise `interpolate`, so it costs one animation start and no JavaScript
 * between frames (the reference phone is the weakest supported one).
 *
 * `low` is read once, when the component mounts; use one hook per pulse.
 */
export function useFinitePulse({
  low,
  runKey,
  active = true,
}: {
  /** The low point of the swing, from `PULSES` in `constants/motion.ts`. */
  low: number;
  runKey: string | number;
  active?: boolean;
}): { opacity: Animated.AnimatedInterpolation<number>; reduceMotion: boolean } {
  const reduceMotion = useReduceMotion();
  const [progress] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => progress.interpolate(pulseKeyframes(PLAN.cycles, low)));

  useEffect(() => {
    progress.setValue(0);
    if (reduceMotion || !active || PLAN.cycles === 0) return;
    const animation = Animated.timing(progress, {
      toValue: PLAN.cycles,
      duration: PLAN.totalMs,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      animation.stop();
      progress.setValue(0);
    };
  }, [runKey, reduceMotion, active, progress]);

  return { opacity, reduceMotion };
}
