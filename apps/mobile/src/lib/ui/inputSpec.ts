import { radiusTokens, spacingTokens } from '@/constants/tokens';
import type { ResolvedColors } from '@/lib/themeResolve';
import type { ButtonAccent } from '@/lib/ui/buttonSpec';

/**
 * Story 32.9 (UX-DR50, UX-DR51; DESIGN.md Components, "Input"): what a text
 * field looks like, as data. A visible label sits above the field (sentence
 * case, never a placeholder in its place); the field is `surface` with a
 * `border-strong` border, radius `control` (12) and a 52-pt minimum height
 * (the box grows with large text). Focus switches the border to a 2-pt
 * `accent-fill` and adds the focus ring. Error switches it to
 * `status-danger-text` with an error line (a `warning-circle` and words, never
 * colour alone). Pure: no react-native import.
 *
 * An error that is shown while the field is focused keeps the danger border
 * and also gets the ring: the error stays until an edit fixes it.
 */

export const INPUT_STATES = ['default', 'focused', 'filled', 'error', 'disabled'] as const;
export type InputState = (typeof INPUT_STATES)[number];

export interface InputFlags {
  readonly focused: boolean;
  /** The field holds a value. */
  readonly filled: boolean;
  /** An error is showing. */
  readonly error: boolean;
  readonly disabled: boolean;
}

/** The state name for a set of flags. Disabled wins, then error, then focus, then filled. */
export function inputState({ focused, filled, error, disabled }: InputFlags): InputState {
  if (disabled) return 'disabled';
  if (error) return 'error';
  if (focused) return 'focused';
  return filled ? 'filled' : 'default';
}

export interface InputSpec {
  readonly state: InputState;
  readonly background: string;
  readonly border: string;
  readonly borderWidth: number;
  readonly labelColor: string;
  readonly textColor: string;
  readonly placeholderColor: string;
  /** The error line's colour and glyph (`warning-circle`); the error line exists only in the error state. */
  readonly errorColor: string;
  readonly errorIcon: 'warning-circle';
  readonly helperColor: string;
  readonly minHeight: number;
  readonly radius: number;
  /** The focus ring is drawn (also while an error shows and the field is focused). */
  readonly ring: boolean;
  readonly paddingHorizontal: number;
}

export const INPUT_MIN_HEIGHT = spacingTokens['control-height'];
const FOCUS_BORDER_WIDTH = 2;
const REST_BORDER_WIDTH = 1;
const PADDING = spacingTokens['4'];

/** UX-DR50. `accent` is the adjusted gym accent; only `fill` is used (the focus border). */
export function inputSpec(flags: InputFlags, colors: ResolvedColors, accent: Pick<ButtonAccent, 'fill'>): InputSpec {
  const state = inputState(flags);
  const disabled = state === 'disabled';
  const error = state === 'error';
  const accented = state === 'focused';
  const borderWidth = error || accented ? FOCUS_BORDER_WIDTH : REST_BORDER_WIDTH;
  const border = disabled ? colors.border : error ? colors.status.danger.text : accented ? accent.fill : colors.borderStrong;
  return Object.freeze({
    state,
    background: disabled ? colors.surfaceRaised : colors.surface,
    border,
    borderWidth,
    labelColor: disabled ? colors.textTertiary : colors.textPrimary,
    textColor: disabled ? colors.textTertiary : colors.textPrimary,
    placeholderColor: colors.textTertiary,
    errorColor: colors.status.danger.text,
    errorIcon: 'warning-circle',
    helperColor: colors.textSecondary,
    minHeight: INPUT_MIN_HEIGHT,
    radius: radiusTokens.control,
    ring: flags.focused && !disabled,
    // The border grows from 1 to 2 on focus or error; the padding gives that point back so the text does not move.
    paddingHorizontal: PADDING - borderWidth,
  });
}

/**
 * Story 37.5 (Epic 32 closure item): what a field error says aloud where live regions do not exist. Android has a polite live region on the error line, so it says nothing here;
 * every other platform (iOS) speaks the words once through `announce()` when the error appears or its words change. A screen that already announces its own summary turns it off.
 * Returns the sentence to announce, or null.
 */
export function fieldErrorAnnouncement(platform: string, enabled: boolean, error: string | null | undefined): string | null {
  if (!enabled || platform === 'android') return null;
  return typeof error === 'string' && error.trim() !== '' ? error : null;
}
