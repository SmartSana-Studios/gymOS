import { radiusTokens, spacingTokens } from '@/constants/tokens';
import type { ResolvedColors } from '@/lib/themeResolve';
import type { ButtonAccent } from '@/lib/ui/buttonSpec';

/**
 * Story 32.9 (UX-DR52; DESIGN.md Components, "Switch"): what a switch row looks
 * like. The switch itself is the platform's native one at its native size (iOS
 * 51 by 31, Android 52 by 32); only its colours are ours. On is an `accent-fill`
 * track with an `on-accent` thumb; off is a `border-strong` track with a
 * `surface-raised` thumb; disabled is a `border` track with the label in
 * `text-tertiary` and a one-line reason under it. The whole row (56 minimum) is
 * the target. Pure: no react-native import.
 */

export interface SwitchSpec {
  readonly track: string;
  readonly thumb: string;
  readonly labelColor: string;
  /** The reason a disabled switch gives is `text-secondary`: it is an essential fact, so it must not be tertiary. */
  readonly reasonColor: string;
  readonly minRowHeight: number;
  readonly radius: number;
  readonly ring: boolean;
}

export const SWITCH_ROW_MIN_HEIGHT = spacingTokens['row-min-height'];

export function switchSpec(
  input: { readonly value: boolean; readonly disabled: boolean; readonly focused: boolean },
  colors: ResolvedColors,
  accent: Pick<ButtonAccent, 'fill' | 'onAccent'>,
): SwitchSpec {
  const { value, disabled, focused } = input;
  const track = disabled ? colors.border : value ? accent.fill : colors.borderStrong;
  const thumb = disabled ? colors.surfaceRaised : value ? accent.onAccent : colors.surfaceRaised;
  return Object.freeze({
    track,
    thumb,
    labelColor: disabled ? colors.textTertiary : colors.textPrimary,
    reasonColor: colors.textSecondary,
    minRowHeight: SWITCH_ROW_MIN_HEIGHT,
    radius: radiusTokens.control,
    ring: focused && !disabled,
  });
}

/** The row label never repeats the state (iOS and Android say on or off themselves). A whole-word match in English and French (the component warns in
 * development); words are split on spaces and punctuation, so "Notifications" and "Confirmation" are not "on". Story 36.2: only a state word that is the first or the
 * last word of the label, or that follows the verb "turn", "switch" or "toggle" (or "mettre", "activer"), counts, so "Reminders on rest days" and "Appear as Anonymous on
 * the gym leaderboard" (a preposition inside a sentence) are not flagged. */
const STATE_WORDS = new Set(['on', 'off', 'activé', 'activée', 'activés', 'activées', 'désactivé', 'désactivée', 'désactivés', 'désactivées']);
const STATE_VERBS = new Set(['turn', 'switch', 'toggle', 'mettre', 'activer']);
export function labelRepeatsState(label: string): boolean {
  const words = label
    .toLowerCase()
    .split(/[\s.,;:!?'’"()/-]+/)
    .filter((word) => word !== '');
  return words.some((word, index) => STATE_WORDS.has(word) && (index === 0 || index === words.length - 1 || STATE_VERBS.has(words[index - 1])));
}
