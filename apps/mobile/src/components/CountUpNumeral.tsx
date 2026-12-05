import { COUNT_INPUT_RESET, AnimatedCountInput, useCountUp } from '@/hooks/use-count-up';
import { useBoldText } from '@/hooks/use-bold-text';
import { useTheme } from '@/hooks/use-theme';
import { useTextSize } from '@/lib/textSizeStore';
import { resolveTypography, typographyBehaviour } from '@/lib/typography';

/**
 * Story 34.4 (UX-DR104, UX-DR159): a numeral in `hero-numeral` that counts up once, for 700 ms, by updating one text node (a thin component over `useCountUp`
 * and `countUpValue`). It carries a static `accessibilityLabel`, the spoken form of the final value, so a screen reader never reads an intermediate number;
 * under Reduce Motion it shows the final value at once. It grows with the system font up to 130% and no further (the numeral cap of `lib/typography.ts`).
 * Story 35.4 reuses it for the Streak tab, in `display-numeral` through `variant`; Story 35.10 for the milestone celebration, in `celebration-numeral`, centred. A new `value` shows its final number without replaying; pass a new `runKey` to count again.
 */
export interface CountUpNumeralProps {
  /** The final value, a whole number. */
  value: number;
  /** The spoken form of the final value ("12 weeks in a row"). */
  label: string;
  runKey?: string | number;
  /** The numeral style: `hero-numeral` (Home, the default) or `display-numeral` (the Streak tab, Story 35.4). The cap and the style both come from it. */
  variant?: 'hero-numeral' | 'display-numeral' | 'celebration-numeral';
  /** `start` (the default: Home and the Streak tab) or `center` (the milestone celebration, Story 35.10), which centres the digits in the text node. */
  align?: 'start' | 'center';
}

const CENTERED = { textAlign: 'center' } as const;

export function CountUpNumeral({ value, label, runKey = 'once', variant = 'hero-numeral', align = 'start' }: CountUpNumeralProps) {
  const theme = useTheme();
  const bold = useBoldText();
  const size = useTextSize();
  const { inputProps } = useCountUp({ to: value, runKey, label });
  return (
    <AnimatedCountInput
      {...inputProps}
      maxFontSizeMultiplier={typographyBehaviour(variant).maxFontSizeMultiplier}
      style={[COUNT_INPUT_RESET, resolveTypography(variant, bold, size), { color: theme.colors.textPrimary }, align === 'center' ? CENTERED : null]}
    />
  );
}
