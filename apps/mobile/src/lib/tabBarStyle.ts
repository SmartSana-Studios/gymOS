import { typographyTokens } from '@/constants/typography';
import type { AccentColors } from '@/lib/accent';
import type { ResolvedColors } from '@/lib/themeResolve';

/**
 * Story 34.1 (UX-DR62, UX-DR93, UX-DR94, NFR-031): every colour of the native
 * tab bar, computed from the active theme's tokens and the adjusted gym accent
 * roles, so `components/app-tabs.tsx` carries no colour of its own. Pure, no
 * React and no `react-native` import (the platform comes in as an argument),
 * so the contrast test runs in node.
 *
 * What each platform draws (expo-router `unstable-native-tabs`):
 * - iOS: the bar is the system tab bar. Selected icon `accent-fill`, selected
 *   label `accent-text`, unselected icon and label `text-secondary`. There is
 *   no indicator pill. On iOS 26 and later the system draws the bar background
 *   and `backgroundColor` / `blurEffect` have no effect there; the contrast
 *   figures hold for the opaque `surface` bar the older systems get.
 * - Android: a Material navigation bar. The indicator pill is `accent-fill`,
 *   the selected icon sits on it in `on-accent`, the selected label (below the
 *   pill, on the bar) is `accent-text`, and all five labels show.
 *
 * Nothing here can colour a badge or a dot: the bar has none (decisions.md).
 */

export type TabBarPlatform = 'ios' | 'android';

export interface TabBarLabelStyle {
  readonly color: string;
  readonly fontSize: number;
  readonly fontWeight: '400' | '500' | '600' | '700' | '800';
}

/** The props `app-tabs.tsx` spreads onto `NativeTabs`. */
export interface TabBarStyle {
  readonly backgroundColor: string;
  readonly iconColor: { readonly default: string; readonly selected: string };
  readonly labelStyle: { readonly default: TabBarLabelStyle; readonly selected: TabBarLabelStyle };
  /** Android only. */
  readonly indicatorColor?: string;
  /** Android only: all five labels show. */
  readonly labelVisibilityMode?: 'labeled';
  /** iOS only: the bar is opaque, never a blur. */
  readonly blurEffect?: 'none';
}

const LABEL = typographyTokens['tab-label'];

function label(color: string): TabBarLabelStyle {
  return Object.freeze({
    color,
    fontSize: LABEL.fontSize,
    fontWeight: String(LABEL.fontWeight) as TabBarLabelStyle['fontWeight'],
  });
}

/** The bar's props for a theme, an accent and a platform. */
export function resolveTabBarStyle(colors: ResolvedColors, accent: AccentColors, platform: TabBarPlatform): TabBarStyle {
  const common = {
    backgroundColor: colors.surface,
    labelStyle: Object.freeze({ default: label(colors.textSecondary), selected: label(accent.text) }),
  };
  if (platform === 'android') {
    return Object.freeze({
      ...common,
      iconColor: Object.freeze({ default: colors.textSecondary, selected: accent.onAccent }),
      indicatorColor: accent.fill,
      labelVisibilityMode: 'labeled' as const,
    });
  }
  return Object.freeze({
    ...common,
    iconColor: Object.freeze({ default: colors.textSecondary, selected: accent.fill }),
    blurEffect: 'none' as const,
  });
}

/** The colour roles the bar can take. A badge or a dot is not one of them. */
export const TAB_BAR_ROLES = [
  'background',
  'icon',
  'selected-icon',
  'label',
  'selected-label',
  'indicator',
] as const;
export type TabBarRole = (typeof TAB_BAR_ROLES)[number];

/** One colour of a resolved bar by role, or undefined when the bar has no such
 * role on that platform (`badge`, `badge-text`, `dot`, or `indicator` on iOS). */
export function tabBarColor(style: TabBarStyle, role: string): string | undefined {
  switch (role) {
    case 'background':
      return style.backgroundColor;
    case 'icon':
      return style.iconColor.default;
    case 'selected-icon':
      return style.iconColor.selected;
    case 'label':
      return style.labelStyle.default.color;
    case 'selected-label':
      return style.labelStyle.selected.color;
    case 'indicator':
      return style.indicatorColor;
    default:
      return undefined;
  }
}
