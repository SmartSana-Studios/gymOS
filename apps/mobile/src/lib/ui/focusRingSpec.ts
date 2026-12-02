import { colorTokens } from '@/constants/tokens';
import type { ResolvedColors } from '@/lib/themeResolve';

/**
 * Story 32.9 (UX-DR38, UX-DR161): the focus ring as data and as one pure
 * state function. DESIGN `focus-ring`: 2 pt wide, `text-primary`, drawn 2 pt
 * outside the control. It is never the accent (the primary button is the
 * accent, so a ring in its colour would vanish) and it is never used for
 * selection (selection is a fill or border plus a check), so focus and
 * selection cannot be confused. Pure: no react-native import.
 */

export const FOCUS_RING_WIDTH = 2;
export const FOCUS_RING_OFFSET = 2;

export type FocusEventName = 'focus' | 'blur';

/** The next focus state. A disabled control is never focused, whatever the event says. */
export function nextFocusState(current: boolean, event: FocusEventName, disabled: boolean): boolean {
  if (disabled) return false;
  return event === 'focus' ? true : event === 'blur' ? false : current;
}

/** Whether the ring is drawn. */
export function ringVisible(focused: boolean, disabled: boolean): boolean {
  return focused && !disabled;
}

export interface RingGeometry {
  /** Negative inset from the control's edge to the ring's outer edge (offset plus width, outward). */
  readonly inset: number;
  readonly borderWidth: number;
  /** The control's radius grown by the offset and the width so the ring follows its corners. */
  readonly borderRadius: number;
}

/** UX-DR38: where the ring sits for a control with the given corner radius. */
export function ringGeometry(controlRadius: number): RingGeometry {
  const outward = FOCUS_RING_OFFSET + FOCUS_RING_WIDTH;
  return Object.freeze({ inset: -outward, borderWidth: FOCUS_RING_WIDTH, borderRadius: controlRadius + outward });
}

/** Story 36.2: the ring for a control that runs to the edge of the screen (a full-bleed list row): the 2 pt ring is drawn inside the control, so the edge of the
 * screen never clips it. */
export function insideRingGeometry(controlRadius: number): RingGeometry {
  return Object.freeze({ inset: 0, borderWidth: FOCUS_RING_WIDTH, borderRadius: controlRadius });
}

/** The ring colour: `text-primary` of the theme, never the accent. */
export function ringColor(colors: ResolvedColors): string {
  return colors.textPrimary;
}

/** The two raw ring colours, for the contrast test (`text-primary` dark and light). */
export const RING_TOKENS = Object.freeze({ dark: colorTokens['text-primary-dark'], light: colorTokens['text-primary-light'] });
