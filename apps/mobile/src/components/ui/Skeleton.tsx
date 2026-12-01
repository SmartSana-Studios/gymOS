import { createContext, memo, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { useTheme } from '@/hooks/use-theme';
import { SKELETON_KEYFRAMES, SKELETON_PLAN, skeletonSpec, type SkeletonParent, type SkeletonShape } from '@/lib/ui/feedbackSpec';

/**
 * Story 32.10 (UX-DR78, UX-DR140, UX-DR190; DESIGN.md "Skeleton"): the placeholder
 * a first load shows, shaped like the final layout by the caller (a `Skeleton`
 * per line or block, with the width and height of what will replace it).
 *
 * The pulse is opacity only, 1 down to 0.5 and back over a full 1200 ms cycle
 * (never more than one flash a second), not a travelling shimmer, so it is cheap
 * on the weakest supported phone. It is finite: `SkeletonGroup` runs three cycles
 * (3.6 s, inside the 5 s pulse limit), then holds at full opacity, like every
 * pulse in the app (WCAG 2.2.2). Under Reduce Motion it never starts.
 *
 * One animated value per GROUP, not per block: the group owns a single
 * native-driver timing read through one interpolation, and every block in it
 * reads that same value from context. A `Skeleton` outside a group is static.
 * A group is one "loading" element for assistive technology, labelled "Loading"
 * from the catalogue (`common.loading`) unless the caller passes its own `label`
 * (Story 34.6, Epic 32 closure item 2); `label=""` hides the group instead. The
 * blocks inside are always hidden from it.
 *
 * A load that outlasts the three pulses has one stated state: the blocks hold at
 * full opacity (the keyframes clamp, `SKELETON_KEYFRAMES.extrapolate`) and the group
 * stays `busy`. Nothing else changes and nothing is added: the screen's own request
 * ends the skeleton, by content or by its error face.
 */

interface GroupContext {
  readonly opacity: Animated.AnimatedInterpolation<number> | null;
  readonly parent: SkeletonParent;
}

const STATIC_CONTEXT: GroupContext = Object.freeze({ opacity: null, parent: 'background' });
const SkeletonContext = createContext<GroupContext>(STATIC_CONTEXT);

const groupStyles = StyleSheet.create({ group: { alignSelf: 'stretch' } });

export interface SkeletonGroupProps {
  children: ReactNode;
  /** The surface the blocks sit on: `surface` makes them `surface-raised` so they still show. */
  parent?: SkeletonParent;
  /** What a screen reader says for the whole group. Defaults to the catalogue's "Loading" (`common.loading`); an empty string hides the group from assistive technology. */
  label?: string;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonGroup({ children, parent = 'background', label, style }: SkeletonGroupProps) {
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const [progress] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => progress.interpolate(SKELETON_KEYFRAMES));

  useEffect(() => {
    progress.setValue(0);
    if (reduceMotion || SKELETON_PLAN.cycles === 0) return;
    const animation = Animated.timing(progress, {
      toValue: SKELETON_PLAN.cycles,
      duration: SKELETON_PLAN.totalMs,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      animation.stop();
      progress.setValue(0);
    };
  }, [reduceMotion, progress]);

  const context = useMemo<GroupContext>(() => ({ opacity, parent }), [opacity, parent]);
  const groupStyle = useMemo(() => [groupStyles.group, style], [style]);
  const text = label ?? t('common.loading');
  const labelled = text !== '';
  return (
    <SkeletonContext.Provider value={context}>
      <View
        style={groupStyle}
        accessible={labelled || undefined}
        accessibilityLabel={labelled ? text : undefined}
        accessibilityState={labelled ? BUSY : undefined}
        accessibilityElementsHidden={!labelled}
        importantForAccessibility={labelled ? 'yes' : 'no-hide-descendants'}>
        {children}
      </View>
    </SkeletonContext.Provider>
  );
}

const BUSY = Object.freeze({ busy: true });

export interface SkeletonProps {
  /** `line` for text (radius `sm`), `block` for a card, image or numeral (radius `lg`). */
  shape?: SkeletonShape;
  width?: DimensionValue;
  height?: number;
}

const LINE_HEIGHT = 16;
const BLOCK_HEIGHT = 96;

function SkeletonBase({ shape = 'line', width = '100%', height }: SkeletonProps) {
  const theme = useTheme();
  const { opacity, parent } = useContext(SkeletonContext);
  const spec = skeletonSpec(shape, parent, theme.colors);
  const blockStyle = useMemo(
    () => ({ width, height: height ?? (shape === 'line' ? LINE_HEIGHT : BLOCK_HEIGHT), backgroundColor: spec.background, borderRadius: spec.radius }),
    [width, height, shape, spec],
  );
  const animatedStyle = useMemo(() => [blockStyle, { opacity: opacity ?? 1 }], [blockStyle, opacity]);
  return opacity ? <Animated.View style={animatedStyle} /> : <View style={blockStyle} />;
}

export const Skeleton = memo(SkeletonBase);
