import type { ExperienceLevelInput, MemberGoalInput } from '@gymos/types';

import type { IconName } from '@/constants/icons';
import { FONT_SCALE_STACK } from '@/lib/a11y';

/**
 * Story 37.6 (UX-DR53, UX-DR112, UX-DR113; EXPERIENCE MA-06 and MA-07): the goal and experience questions of onboarding as data, defined once. The values, their order and the
 * context setters they feed are frozen (the screens write nothing until MA-08); only what each option looks like and says is decided here, so a test can reach it. The glyphs
 * (`scales`, `barbell`, `chart-line`, `star`) and the experience descriptions are the epic's `[ASSUMPTION]`s. Pure: no react-native import.
 */

export interface GoalOption {
  readonly value: MemberGoalInput;
  /** The visible label, a locale key. */
  readonly labelKey: string;
  readonly glyph: IconName;
}

/** MA-06, in the fixed order of the epic. */
export const GOAL_OPTIONS: readonly GoalOption[] = Object.freeze([
  Object.freeze({ value: 'lose_weight', labelKey: 'onboarding.goal.optionLoseWeight', glyph: 'scales' }),
  Object.freeze({ value: 'build_muscle', labelKey: 'onboarding.goal.optionBuildMuscle', glyph: 'barbell' }),
  Object.freeze({ value: 'improve_fitness', labelKey: 'onboarding.goal.optionImproveFitness', glyph: 'chart-line' }),
  Object.freeze({ value: 'general_wellness', labelKey: 'onboarding.goal.optionGeneralWellness', glyph: 'star' }),
] as const);

export interface ExperienceOption {
  readonly value: ExperienceLevelInput;
  readonly labelKey: string;
  /** The one-line description under the label, a locale key. */
  readonly descriptionKey: string;
  readonly glyph: IconName;
  /** The glyph's size in points: it grows with the level (DESIGN `ladder-glyph-sizes`). */
  readonly glyphPoints: number;
}

/** MA-07, in the fixed order of the epic. */
export const EXPERIENCE_OPTIONS: readonly ExperienceOption[] = Object.freeze([
  Object.freeze({ value: 'beginner', labelKey: 'onboarding.experience.optionBeginner', descriptionKey: 'onboarding.experience.descriptionBeginner', glyph: 'barbell', glyphPoints: 24 }),
  Object.freeze({
    value: 'intermediate',
    labelKey: 'onboarding.experience.optionIntermediate',
    descriptionKey: 'onboarding.experience.descriptionIntermediate',
    glyph: 'barbell',
    glyphPoints: 32,
  }),
  Object.freeze({ value: 'advanced', labelKey: 'onboarding.experience.optionAdvanced', descriptionKey: 'onboarding.experience.descriptionAdvanced', glyph: 'barbell', glyphPoints: 40 }),
] as const);

/** A value from a tile or a rung (the option row hands back a string) to the typed goal, or null when it is none of the four: the screen casts nothing and never sets `null`. */
export function goalFromValue(value: string): MemberGoalInput | null {
  return GOAL_OPTIONS.find((option) => option.value === value)?.value ?? null;
}

/** As `goalFromValue`, for the three experience levels. */
export function experienceFromValue(value: string): ExperienceLevelInput | null {
  return EXPERIENCE_OPTIONS.find((option) => option.value === value)?.value ?? null;
}

/**
 * The goal grid's columns: two, and one above the shared 130% font-scale threshold (`FONT_SCALE_STACK`, which is not itself above it), so a half-width tile never squeezes a
 * long label (the French "Améliorer la forme physique") at 200%. The screen applies it as a style on the same tiles in the same parent, so a change never remounts them.
 */
export function goalGridColumns(fontScale: number): 1 | 2 {
  return fontScale > FONT_SCALE_STACK ? 1 : 2;
}

/** Where the ladder's line runs through one rung: from the middle of the first rung (the line starts at its glyph) to the middle of the last (it ends at its glyph). */
export interface LadderLine {
  readonly startsAtMiddle: boolean;
  readonly endsAtMiddle: boolean;
}

export function ladderLine(index: number, count: number): LadderLine {
  return Object.freeze({ startsAtMiddle: index <= 0, endsAtMiddle: index >= count - 1 });
}
