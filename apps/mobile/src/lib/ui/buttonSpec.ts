import { motionDurations } from '@/constants/motion';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import type { TypographyName } from '@/constants/typography';
import type { ResolvedColors } from '@/lib/themeResolve';

/**
 * Story 32.9 (UX-DR47 to UX-DR49, UX-DR91; DESIGN.md Components, "Button set"):
 * what a button looks like, as data. One call returns the colours, size and
 * type for a variant, a size and a state; the component only draws it. Pure
 * (no react-native import), so a test runs it over both themes and the ten
 * accent fixtures. A button is radius `control` (12), never a pill.
 *
 * Disabled is never an opacity change: a `surface-raised` fill, a 1-pt
 * `border-strong` outline and a `text-tertiary` label. Loading keeps the
 * variant's own look and the component swaps the label for a spinner without
 * changing the width. Pressed scales to 0.96 over `duration-instant` (under
 * Reduce Motion an instant opacity swap instead).
 */

export const BUTTON_VARIANTS = ['primary', 'secondary', 'tertiary', 'destructive'] as const;
export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];

export const BUTTON_SIZES = ['regular', 'compact'] as const;
export type ButtonSize = (typeof BUTTON_SIZES)[number];

/** UX-DR91: every variant defines all five. */
export const BUTTON_STATES = ['default', 'pressed', 'focused', 'disabled', 'loading'] as const;
export type ButtonState = (typeof BUTTON_STATES)[number];

/** The gym accent as adjusted for the theme in force (`useAccent()` / `resolveAccent`). */
export interface ButtonAccent {
  readonly fill: string;
  readonly text: string;
  readonly onAccent: string;
}

export interface ButtonSpec {
  readonly background: string;
  /** The outline colour, or null for no outline. */
  readonly border: string | null;
  readonly borderWidth: number;
  readonly label: string;
  readonly minHeight: number;
  readonly radius: number;
  readonly type: TypographyName;
  readonly paddingHorizontal: number;
  /** Tertiary only, with Increase Contrast on (DESIGN: tertiary buttons gain an underline). */
  readonly underline: boolean;
  /** The 0.96 scale of the pressed state; 1 otherwise. */
  readonly scale: number;
  /** The focus ring is drawn (the pure rule is in `focusRingSpec`). */
  readonly ring: boolean;
  /** A spinner replaces the label (the label keeps its place so the width does not change). */
  readonly spinner: boolean;
}

export interface ButtonSpecInput {
  readonly variant: ButtonVariant;
  readonly size: ButtonSize;
  readonly state: ButtonState;
  readonly colors: ResolvedColors;
  readonly accent: ButtonAccent;
  readonly highContrast: boolean;
}

/** A button that is disabled or loading does not take a press, and says so to assistive technology. Pure, so the rule is tested: it is the only thing that stops
 * a second tap on a Save or Pay button while the first is in flight (Epic 32 review). */
export function buttonInert(disabled: boolean | null | undefined, loading: boolean | null | undefined): boolean {
  return Boolean(disabled || loading);
}

/** The state a button draws: loading wins over disabled, which wins over focused. */
export function buttonStateOf(loading: boolean | null | undefined, disabled: boolean | null | undefined, focused: boolean): ButtonState {
  return loading ? 'loading' : disabled ? 'disabled' : focused ? 'focused' : 'default';
}

/** The accessibility state: the caller's own entries, then `disabled` (inert) and `busy` (loading only), which the caller cannot override. */
export function buttonAccessibilityState<T extends object>(extra: T | undefined, inert: boolean, loading: boolean | null | undefined) {
  return { ...extra, disabled: inert, busy: loading ? true : undefined };
}

export const PRESSED_SCALE = 0.96;
/** `duration-instant`. */
export const PRESS_MS = motionDurations.instant;
/** Under Reduce Motion the press is an opacity swap, not a scale. A button that is pressed is never disabled, so this does not touch the disabled look. */
export const PRESSED_OPACITY_REDUCED = 0.8;

/** What the press does: a 0.96 scale, or under Reduce Motion an instant opacity swap and no scale. */
export function pressFeedback(reducedMotion: boolean): { readonly scale: number; readonly opacity: number } {
  return reducedMotion ? REDUCED_PRESS : FULL_PRESS;
}
const FULL_PRESS = Object.freeze({ scale: PRESSED_SCALE, opacity: 1 });
const REDUCED_PRESS = Object.freeze({ scale: 1, opacity: PRESSED_OPACITY_REDUCED });

/**
 * Story 34.5 (Epic 32 closure item 2): the look of a text action that is not a `Button` because its label takes a colour the tertiary button does not (the
 * Banner's "Got it" takes the tone's text colour). It follows the tertiary rule exactly: underlined only under Increase Contrast, and the same press feedback
 * (a 0.96 scale, or under Reduce Motion an opacity swap), applied while pressed. The underline rule is `buttonSpec`'s tertiary one (a test pins the two together) and the press is `pressFeedback`, so it cannot drift from them.
 */
export interface TextActionLook {
  readonly underline: boolean;
  readonly scale: number;
  readonly opacity: number;
}

const REST_LOOK = Object.freeze({ scale: 1, opacity: 1 });

export function textActionLook(pressed: boolean, highContrast: boolean, reducedMotion: boolean): TextActionLook {
  const feedback = pressed ? pressFeedback(reducedMotion) : REST_LOOK;
  return Object.freeze({ underline: highContrast, scale: feedback.scale, opacity: feedback.opacity });
}

const TRANSPARENT = 'transparent';

const REGULAR_MIN = spacingTokens['control-height'];
const COMPACT_MIN = spacingTokens['touch-min'];

interface Look {
  background: string;
  border: string | null;
  label: string;
}

function lookOf(variant: ButtonVariant, colors: ResolvedColors, accent: ButtonAccent): Look {
  switch (variant) {
    case 'primary':
      return { background: accent.fill, border: null, label: accent.onAccent };
    case 'secondary':
      return { background: TRANSPARENT, border: colors.borderStrong, label: colors.textPrimary };
    case 'destructive':
      return { background: TRANSPARENT, border: colors.status.danger.text, label: colors.status.danger.text };
    case 'tertiary':
      return { background: TRANSPARENT, border: null, label: accent.text };
    default:
      throw new Error(`Unknown button variant "${String(variant)}"`);
  }
}

/** UX-DR47 to UX-DR49. A compact primary is the filled variant (at most one per screen); a compact secondary is the default outline; a compact
 * destructive is the danger outline; a compact tertiary is the text action at its 44-pt minimum. */
export function buttonSpec({ variant, size, state, colors, accent, highContrast }: ButtonSpecInput): ButtonSpec {
  if (!BUTTON_STATES.includes(state)) throw new Error(`Unknown button state "${String(state)}"`);
  const tertiary = variant === 'tertiary';
  const look = lookOf(variant, colors, accent);
  const disabled = state === 'disabled';
  const minHeight = tertiary || size === 'compact' ? COMPACT_MIN : REGULAR_MIN;
  // Disabled keeps a container only where the variant has one; a text action stays a text action.
  const disabledLook: Look = tertiary
    ? { background: TRANSPARENT, border: null, label: colors.textTertiary }
    : { background: colors.surfaceRaised, border: colors.borderStrong, label: colors.textTertiary };
  const used = disabled ? disabledLook : look;
  const border = used.border;
  return Object.freeze({
    background: used.background,
    border,
    borderWidth: border === null ? 0 : 1,
    label: used.label,
    minHeight,
    radius: radiusTokens.control,
    type: 'button',
    // A text action has no container to pad: its text sits where its parent puts it, so a start-aligned one lines up with the 20 screen margin and a centred one stays centred.
    paddingHorizontal: tertiary ? 0 : size === 'compact' ? spacingTokens['4'] : spacingTokens['6'],
    underline: tertiary && highContrast,
    scale: state === 'pressed' ? PRESSED_SCALE : 1,
    ring: state === 'focused',
    spinner: state === 'loading',
  });
}

