import { motionDurations, motionEasings, type Bezier } from '@/constants/motion';
import { elevationTokens, radiusTokens, spacingTokens, type ShadowLayer } from '@/constants/tokens';
import type { ResolvedColors, Scheme } from '@/lib/themeResolve';

/**
 * Story 32.11 (UX-DR13, UX-DR90, UX-DR91, UX-DR157, UX-DR158; DESIGN.md
 * Components "bottom-sheet", Elevation "sheet-light" and "sheet-dark";
 * EXPERIENCE.md "Shared sheet behaviour"): the bottom sheet as data and as three
 * small pure rules. No react-native import, so a test runs it over both themes.
 *
 * - `sheetLook`: `surface-raised`, `xl` radius on the two top corners, content
 *   inset by `screen-margin`. Dark draws a `border-strong` line on the top edge
 *   and no shadow; light draws the sheet shadow from the token file and no
 *   border. The scrim is the theme's `scrim`. The grabber is `border-strong`.
 * - `sheetMotion`: slides up over `duration-base` with `ease-enter` and leaves
 *   over `duration-quick` with `ease-exit`; under Reduce Motion both are an
 *   opacity fade at `duration-quick` with no travel.
 * - `swipeDismisses`: a downward drag closes the sheet past a quarter of its
 *   height or a fast flick; a drag that is not enough springs back.
 * - `createSheetRegistry`: one level only. A sheet never opens over a sheet.
 */

export const SHEET_GRABBER = Object.freeze({ width: 40, height: 4, radius: radiusTokens.full, hitHeight: 24 });

/** The part of the window height a sheet may use; the rest stays scrim, so a tall sheet scrolls instead of covering the status bar. */
export const SHEET_MAX_HEIGHT_RATIO = 0.9;

export interface SheetLook {
  readonly backgroundColor: string;
  readonly borderTopStartRadius: number;
  readonly borderTopEndRadius: number;
  readonly borderTopWidth: number;
  readonly borderTopColor: string | undefined;
  /** CSS-style `boxShadow` (React Native 0.88), or undefined in the dark theme. */
  readonly boxShadow: string | undefined;
  /** What a phone older than Android 9 draws instead of `boxShadow` (which it does not support); 0 where there is no shadow. */
  readonly legacyElevation: number;
  readonly paddingHorizontal: number;
  readonly scrim: string;
  readonly grabber: string;
}

function boxShadowOf(layers: readonly ShadowLayer[]): string | undefined {
  if (layers.length === 0) return undefined;
  return layers.map((l) => `${l.offsetX}px ${l.offsetY}px ${l.blur}px ${l.color}`).join(', ');
}

const lookCache = new WeakMap<ResolvedColors, Readonly<Record<Scheme, SheetLook>>>();

/** UX-DR13: the sheet's look for a resolved colour set and the scheme it came from. Cached, so a render allocates nothing. */
export function sheetLook(colors: ResolvedColors, scheme: Scheme): SheetLook {
  let table = lookCache.get(colors);
  if (!table) {
    const make = (s: Scheme): SheetLook => {
      const dark = s === 'dark';
      return Object.freeze({
        backgroundColor: colors.surfaceRaised,
        borderTopStartRadius: radiusTokens.xl,
        borderTopEndRadius: radiusTokens.xl,
        borderTopWidth: dark ? 1 : 0,
        borderTopColor: dark ? colors.borderStrong : undefined,
        boxShadow: dark ? boxShadowOf(elevationTokens['sheet-dark'].shadow) : boxShadowOf(elevationTokens['sheet-light'].shadow),
        legacyElevation: dark ? 0 : 8,
        paddingHorizontal: spacingTokens['screen-margin'],
        scrim: colors.scrim,
        grabber: colors.borderStrong,
      });
    };
    table = Object.freeze({ dark: make('dark'), light: make('light') });
    lookCache.set(colors, table);
  }
  return table[scheme];
}

export interface SheetMotion {
  readonly durationMs: number;
  readonly easing: Bezier;
  /** True: the sheet travels from below the window. False: it stays in place and only fades. */
  readonly travels: boolean;
}

const ENTER: SheetMotion = Object.freeze({ durationMs: motionDurations.base, easing: motionEasings.enter, travels: true });
const EXIT: SheetMotion = Object.freeze({ durationMs: motionDurations.quick, easing: motionEasings.exit, travels: true });
const REDUCED_ENTER: SheetMotion = Object.freeze({ durationMs: motionDurations.quick, easing: motionEasings.standard, travels: false });
const REDUCED_EXIT: SheetMotion = Object.freeze({ durationMs: motionDurations.quick, easing: motionEasings.standard, travels: false });

/** UX-DR13, UX-DR103: how the sheet comes and goes. */
export function sheetMotion(phase: 'enter' | 'exit', reduceMotion: boolean): SheetMotion {
  if (reduceMotion) return phase === 'enter' ? REDUCED_ENTER : REDUCED_EXIT;
  return phase === 'enter' ? ENTER : EXIT;
}

/** A drag past this share of the sheet's height closes it. */
export const SWIPE_DISMISS_RATIO = 0.25;
/** A downward flick faster than this (points per millisecond) closes it whatever the distance. */
export const SWIPE_DISMISS_VELOCITY = 0.8;

/** UX-DR157: whether a finished downward drag (`dy` points, `vy` points per millisecond, positive is down) closes a sheet of `sheetHeight` points. An upward or
 * unmeasured drag never does. */
export function swipeDismisses(dy: number, vy: number, sheetHeight: number): boolean {
  if (!Number.isFinite(dy) || dy <= 0) return false;
  if (Number.isFinite(vy) && vy >= SWIPE_DISMISS_VELOCITY) return true;
  return sheetHeight > 0 && dy >= sheetHeight * SWIPE_DISMISS_RATIO;
}

/** What a drag does to the sheet while the finger is down: it follows the finger down and does not move above its resting place. */
export function dragOffset(dy: number): number {
  return Number.isFinite(dy) && dy > 0 ? dy : 0;
}

/** A sheet whose host says `closeDisabled` (something is saving) is not dismissed by the scrim, Android back, the Close control, the grabber or a swipe. Pure so
 * every path asks the same rule, and a test can show it (Epic 32 review). */
export function canDismiss(closeDisabled: boolean | null | undefined): boolean {
  return !closeDisabled;
}

/** A released swipe closes the sheet only when closing is allowed and the swipe passes the threshold; otherwise the sheet springs back. */
export function dismissOnRelease(closeDisabled: boolean | null | undefined, dy: number, vy: number, sheetHeight: number): boolean {
  return canDismiss(closeDisabled) && swipeDismisses(dy, vy, sheetHeight);
}

/** When the exit animation ends the content is unmounted and the slot released, but only if the animation ran to the end (not interrupted by the sheet opening
 * again), the host still wants it hidden and the component is still mounted. */
export function shouldUnmountAfterExit(finished: boolean, visible: boolean, alive: boolean): boolean {
  return finished && !visible && alive;
}

export interface SheetRegistry {
  /** Asks to open the sheet `id`. False when another sheet is already open (the caller then does not show it). The same id asking again is true. */
  tryOpen: (id: string) => boolean;
  /** The sheet `id` has closed. Another id's close changes nothing. */
  close: (id: string) => void;
  /** The id of the open sheet, or null. */
  current: () => string | null;
}

/** UX-DR90: one level only. A sheet never opens over a sheet. */
export function createSheetRegistry(): SheetRegistry {
  let open: string | null = null;
  return {
    tryOpen: (id) => {
      if (open === null || open === id) {
        open = id;
        return true;
      }
      return false;
    },
    close: (id) => {
      if (open === id) open = null;
    },
    current: () => open,
  };
}

/**
 * Story 36.3 (Epic 32 closure item: "a `BottomSheet` that holds a field is not covered by the keyboard"; UX-DR84, UX-DR158): the rules a sheet that holds fields needs,
 * as pure data. A sheet opened with `fullHeight` is as tall as a sheet may be (`SHEET_MAX_HEIGHT_RATIO` of the window) and may still shrink, so when the keyboard
 * pushes the sheet up it gives its body the height it loses instead of growing past the top of the window; one opened with `avoidKeyboard` sits above the keyboard.
 */
export interface SheetSize {
  /** Set only for a full-height sheet: the height it asks for. */
  readonly height?: number;
  readonly maxHeight: number;
  /** 1 for a full-height sheet (it gives way to the keyboard); 0 for a content-height one, which never needed to. */
  readonly flexShrink: number;
}

/** The sheet's height rule for a window `windowHeight` points tall. A content-height sheet keeps today's `maxHeight`; a full-height one asks for it and may shrink. */
export function sheetSize(windowHeight: number, fullHeight: boolean): SheetSize {
  const maxHeight = windowHeight * SHEET_MAX_HEIGHT_RATIO;
  return fullHeight ? { height: maxHeight, maxHeight, flexShrink: 1 } : { maxHeight, flexShrink: 0 };
}

/** How a sheet that holds a field makes room for the keyboard: padding on iOS, a shorter window on Android (React Native's own recommendation for each). */
export function sheetKeyboardBehavior(platform: string): 'padding' | 'height' {
  return platform === 'ios' ? 'padding' : 'height';
}

/**
 * Epic 32 closure item "a toast raised while a sheet is open is seen": the sheet is a `Modal`, a window of its own above the toast layer, so a toast raised while the
 * sheet stays open is drawn under it and the member never sees it. The rule instead: a sheet that confirms something closes itself in the same tick it raises the toast
 * (`onClose` or `onSaved`, then `show`). The toast outlives the sheet's exit by a wide margin (it stays at least 5 s, the exit takes `duration-quick`), so it is seen
 * the moment the exit ends. A failure that must be read while the sheet stays open is a `Banner` inside the sheet, never a toast. This is the figure the test compares.
 */
export const SHEET_EXIT_MS = motionDurations.quick;
