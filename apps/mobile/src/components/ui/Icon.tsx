import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';

import { ICON_PATHS, ICON_SIZES, ICON_VIEW_BOX, iconFill, type IconColor, type IconName, type IconSize, type IconWeight } from '@/constants/icons';
import { useHighContrast, useScheme } from '@/lib/theme-context';

/** Story 32.7 (UX-DR29, UX-DR32): one Phosphor glyph. `name` is a registry name (an unknown one is a type error), `size` a size name (xs 16, sm 20, md 24,
 * lg 32, xl 48), `weight` `regular` or, for a selected or active state, `fill`, `color` a token name. `tint` is for the few glyphs that take an already
 * resolved colour (the adjusted gym accent from `useAccent()` or a status role's text colour read from the theme); it wins over `color` and is never a
 * literal. The glyph is hidden from assistive technology unless `accessibilityLabel` is given (an icon-only control). Drawn as the glyph is, with no
 * handling of reading direction.
 *
 * Cheap to render (the reference phone is the weakest supported one): the path strings and the colours are module constants looked up by key, the two
 * accessibility prop sets are frozen objects, nothing is built per render, and the component is memoised. */
export interface IconProps {
  name: IconName;
  size?: IconSize;
  /** Story 37.6: a size in points that wins over `size`, for the one glyph the design draws between two named sizes (the ladder rungs of MA-07: 24, 32 and 40). */
  points?: number;
  weight?: IconWeight;
  color?: IconColor;
  tint?: string;
  accessibilityLabel?: string;
}

const HIDDEN = Object.freeze({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

function IconBase({ name, size = 'md', weight = 'regular', color = 'text-primary', tint, points: pointsOverride, accessibilityLabel }: IconProps) {
  const scheme = useScheme();
  const highContrast = useHighContrast();
  const points = pointsOverride ?? ICON_SIZES[size];
  const fill = iconFill(scheme, color, tint, highContrast);
  const a11y = accessibilityLabel ? undefined : HIDDEN;
  return (
    <Svg
      width={points}
      height={points}
      viewBox={ICON_VIEW_BOX}
      accessible={accessibilityLabel ? true : undefined}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      {...a11y}>
      <Path d={ICON_PATHS[name][weight]} fill={fill} />
    </Svg>
  );
}

export const Icon = memo(IconBase);
