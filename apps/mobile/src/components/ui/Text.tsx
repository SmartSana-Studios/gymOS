import type { Ref } from 'react';
import { Text as RNText, type HostInstance, type TextProps as RNTextProps } from 'react-native';

import type { LabelUppercaseCaller, TypographyName } from '@/constants/typography';
import { useBoldText } from '@/hooks/use-bold-text';
import { useTheme } from '@/hooks/use-theme';
import {
  resolveTypography,
  textTransformFor,
  typographyBehaviour,
  type Truncate,
} from '@/lib/typography';
import { useTextSize } from '@/lib/textSizeStore';
import type { ResolvedColors } from '@/lib/themeResolve';

/** The colour roles a `Text` may take, by token name. */
export type TextColorName = {
  [K in keyof ResolvedColors]: ResolvedColors[K] extends string ? K : never;
}[keyof ResolvedColors];

export type TextProps = Omit<RNTextProps, 'numberOfLines'> & {
  /** A type scale name (DESIGN.md `typography`). Defaults to `body`. */
  variant?: TypographyName;
  /** A colour role from the resolved theme. Defaults to `textPrimary`. */
  themeColor?: TextColorName;
  /** `none` (default): essential facts wrap and are never ellipsised.
   * `two-lines`: non-essential gym-authored text only; two lines, then an
   * ellipsis. Ignored on numeral styles (a number is never ellipsised). */
  truncate?: Truncate;
  /** `label` only: set by section headers and stat captions to render
   * uppercase. Chips, field labels and eyebrows leave it unset. */
  uppercaseFor?: LabelUppercaseCaller;
  /** Story 34.9: the native element, for a screen that moves the screen reader focus to it (`focusElement`). */
  ref?: Ref<HostInstance>;
};

/**
 * Story 32.3: the new text component. Presentation only; it sits beside
 * `ThemedText`, which keeps its look and API until the screen epics move
 * screens over (Story 38.3 deletes what is left). Everything it looks up is a
 * frozen table built at module load; a render allocates one small colour object.
 */
export function Text({
  variant = 'body',
  themeColor = 'textPrimary',
  truncate = 'none',
  uppercaseFor,
  style,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const bold = useBoldText();
  const size = useTextSize();
  const transform = textTransformFor(variant, uppercaseFor);

  return (
    <RNText
      {...rest}
      /* Epic 32 review: after the caller's props, so a numeral can never be un-capped, un-shrunk or ellipsised by a stray prop. */
      {...typographyBehaviour(variant, truncate)}
      style={[
        resolveTypography(variant, bold, size),
        { color: theme.colors[themeColor] },
        transform ? { textTransform: transform } : null,
        style,
      ]}
    />
  );
}
