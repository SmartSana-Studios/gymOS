import { AccessibilityInfo, type HostInstance } from 'react-native';

/**
 * Story 32.8 (UX-DR155, UX-DR156, UX-DR158): the shared accessibility helpers
 * the components follow. Platform and font scale come in as arguments so the
 * functions are plain and testable; only `announce` and `focusElement` touch
 * `AccessibilityInfo`.
 */

/** Hit area minimum, in points (iOS) or dp (Android): `spacing.touch-min` and `spacing.touch-min-android`. Eight between adjacent targets. */
export const TOUCH_MIN = { ios: 44, android: 48 } as const;
export const TOUCH_GAP = 8;

export interface HitSlop {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const NONE: Readonly<HitSlop> = Object.freeze({ top: 0, bottom: 0, left: 0, right: 0 });

/** UX-DR156: the insets that bring a control's hit area up to 44 (iOS) or 48 (Android), split evenly on both sides of each axis; 0 on an axis that already
 * meets it. Any platform other than Android counts as iOS. The same frozen object comes back when nothing is needed. */
export function hitSlopFor(visualWidth: number, visualHeight: number, platform: string): Readonly<HitSlop> {
  const min = platform === 'android' ? TOUCH_MIN.android : TOUCH_MIN.ios;
  const x = Math.max(0, min - visualWidth) / 2;
  const y = Math.max(0, min - visualHeight) / 2;
  if (x === 0 && y === 0) return NONE;
  return { top: y, bottom: y, left: x, right: x };
}

/** Above this font scale the layout stacks (segmented control into radio rows, ring block, goal pills wrap). */
export const FONT_SCALE_STACK = 1.3;
/** Above this the calendar grid becomes the list of the month's visit days. */
export const FONT_SCALE_LIST = 1.95;

export interface FontScaleBand {
  /** Above 1.3. */
  stack: boolean;
  /** Above 1.95. */
  list: boolean;
}

const BANDS = Object.freeze({
  normal: Object.freeze({ stack: false, list: false }),
  large: Object.freeze({ stack: true, list: false }),
  extreme: Object.freeze({ stack: true, list: true }),
});

/** UX-DR155: which stacking thresholds a font scale has crossed. The exact thresholds themselves are not above them (1.3 does not stack). */
export function fontScaleBand(fontScale: number): Readonly<FontScaleBand> {
  if (fontScale > FONT_SCALE_LIST) return BANDS.extreme;
  if (fontScale > FONT_SCALE_STACK) return BANDS.large;
  return BANDS.normal;
}

/** UX-DR158: say something to a screen reader once, as an event (a result arriving, a payment phase changing, a form error). iOS has no live regions, so it
 * is `announceForAccessibility`; React Native routes the same call to TalkBack on Android. Text that is already on screen and changes in place uses
 * `liveRegionProps` on Android instead. Use one of the two for a given message, never both. An empty message says nothing. */
export function announce(message: string): void {
  if (message.trim() === '') return;
  AccessibilityInfo.announceForAccessibility(message);
}

/** UX-DR158: the props that make a view that already shows changing text a live region. Android only (`accessibilityLiveRegion`); iOS has none, so it
 * returns no props there and the caller uses `announce`. */
export function liveRegionProps(
  politeness: 'polite' | 'assertive',
  platform: string,
): { accessibilityLiveRegion: 'polite' | 'assertive' } | Record<string, never> {
  return platform === 'android' ? { accessibilityLiveRegion: politeness } : {};
}

/** UX-DR158: move the screen reader's focus to an element (a screen title after navigation, a sheet title on open, the first invalid field). Does nothing
 * when the ref is empty. Story 34.9: it sends the `focus` accessibility event straight to the host instance (`AccessibilityInfo.sendAccessibilityEvent`, React
 * Native 0.88); the old path through `findNodeHandle` and `setAccessibilityFocus` is deprecated and is gone. The same call serves iOS and Android. */
export function focusElement(ref: { current: HostInstance | null }): void {
  if (ref.current) AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus');
}
