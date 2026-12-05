import type { ResolvedColors } from '@/lib/themeResolve';

/**
 * Story 32.8 (UX-DR162): Increase Contrast (iOS) and high-contrast text
 * (Android). Pure and free of react-native so `themeResolve.ts` can build the
 * contrast variants at load.
 *
 * On: the decorative hairline `border` becomes `border-strong`, and
 * `text-tertiary` becomes `text-secondary`. Nothing else moves: Reduce
 * Transparency has nothing to change because only the three scrims
 * (`scrim`, `celebration-scrim`, `scanner-scrim`) are not opaque. Off: the same
 * object comes back, so a consumer comparing by reference sees no change.
 * The result is frozen, one per scheme, built once.
 */
export function applyContrastMode(colors: ResolvedColors, on: boolean): ResolvedColors {
  if (!on) return colors;
  return Object.freeze({
    ...colors,
    border: colors.borderStrong,
    textTertiary: colors.textSecondary,
  });
}
