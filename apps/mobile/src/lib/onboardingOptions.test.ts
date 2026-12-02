import { experienceLevelSchema, memberGoalSchema } from '@gymos/types';
import { describe, expect, it, vi } from 'vitest';

import { ICON_NAMES } from '@/constants/icons';
import { FONT_SCALE_STACK } from '@/lib/a11y';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { EXPERIENCE_OPTIONS, GOAL_OPTIONS, experienceFromValue, goalFromValue, goalGridColumns, ladderLine } from './onboardingOptions';

// Story 37.6 (MA-06, MA-07): the two option lists, defined once. `lib/a11y.ts` (the 1.3 threshold) imports react-native: the suite has no renderer, so it is mocked, as in largeFontLayout.test.ts.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));

function lookup(tree: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[part] : undefined), tree);
}

const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

describe('goal options (MA-06)', () => {
  it('are the four goals in the epic\'s fixed order, with the epic\'s glyphs', () => {
    expect(GOAL_OPTIONS.map((option) => option.value)).toEqual(['lose_weight', 'build_muscle', 'improve_fitness', 'general_wellness']);
    expect(GOAL_OPTIONS.map((option) => option.glyph)).toEqual(['scales', 'barbell', 'chart-line', 'star']);
  });

  it('every value is accepted by the shared schema, and the list is exactly the schema\'s options', () => {
    for (const option of GOAL_OPTIONS) expect(memberGoalSchema.safeParse(option.value).success).toBe(true);
    expect([...GOAL_OPTIONS.map((option) => option.value)].sort()).toEqual([...memberGoalSchema.options].sort());
  });

  it('glyph names are unique and registered', () => {
    const glyphs = GOAL_OPTIONS.map((option) => option.glyph);
    expect(new Set(glyphs).size).toBe(glyphs.length);
    for (const glyph of glyphs) expect(ICON_NAMES).toContain(glyph);
  });

  it('every label key exists in en and fr', () => {
    for (const option of GOAL_OPTIONS) {
      expect(typeof lookup(en, option.labelKey), option.labelKey).toBe('string');
      expect(typeof lookup(fr, option.labelKey), option.labelKey).toBe('string');
    }
  });
});

describe('experience options (MA-07)', () => {
  it('are the three levels in the epic\'s fixed order', () => {
    expect(EXPERIENCE_OPTIONS.map((option) => option.value)).toEqual(['beginner', 'intermediate', 'advanced']);
  });

  it('every value is accepted by the shared schema, and the list is exactly the schema\'s options', () => {
    for (const option of EXPERIENCE_OPTIONS) expect(experienceLevelSchema.safeParse(option.value).success).toBe(true);
    expect([...EXPERIENCE_OPTIONS.map((option) => option.value)].sort()).toEqual([...experienceLevelSchema.options].sort());
  });

  it('the glyph (the barbell) grows 24, 32, 40 with the level and is registered', () => {
    expect(EXPERIENCE_OPTIONS.map((option) => option.glyph)).toEqual(['barbell', 'barbell', 'barbell']);
    expect(EXPERIENCE_OPTIONS.map((option) => option.glyphPoints)).toEqual([24, 32, 40]);
    for (const option of EXPERIENCE_OPTIONS) expect(ICON_NAMES).toContain(option.glyph);
  });

  it('every label and description key exists in en and fr with the same placeholders, and the epic\'s three descriptions are the English copy', () => {
    for (const option of EXPERIENCE_OPTIONS) {
      for (const key of [option.labelKey, option.descriptionKey]) {
        expect(typeof lookup(en, key), key).toBe('string');
        expect(typeof lookup(fr, key), key).toBe('string');
        expect(holes(lookup(fr, key) as string), key).toEqual(holes(lookup(en, key) as string));
      }
    }
    expect(EXPERIENCE_OPTIONS.map((option) => lookup(en, option.descriptionKey))).toEqual([
      'New to training, or coming back after a long break',
      'You train regularly and know the main exercises',
      'Years of steady training, comfortable planning your own sessions',
    ]);
  });

  it('the descriptions are all different from each other and from the labels', () => {
    const texts = EXPERIENCE_OPTIONS.flatMap((option) => [lookup(en, option.labelKey), lookup(en, option.descriptionKey)]);
    expect(new Set(texts).size).toBe(texts.length);
  });
});

describe('value lookup', () => {
  it('returns the typed value for a known one and null for anything else (so a screen sets nothing and never sets null)', () => {
    expect(goalFromValue('build_muscle')).toBe('build_muscle');
    expect(goalFromValue('beginner')).toBeNull();
    expect(goalFromValue('')).toBeNull();
    expect(experienceFromValue('advanced')).toBe('advanced');
    expect(experienceFromValue('lose_weight')).toBeNull();
  });
});

describe('goalGridColumns', () => {
  it('is two columns up to and including the stack threshold, one above it', () => {
    expect(FONT_SCALE_STACK).toBe(1.3);
    expect(goalGridColumns(1)).toBe(2);
    expect(goalGridColumns(1.3)).toBe(2);
    expect(goalGridColumns(1.31)).toBe(1);
    expect(goalGridColumns(2)).toBe(1);
  });
});

describe('ladderLine', () => {
  it('starts at the middle of the first rung, ends at the middle of the last, and runs through the ones between', () => {
    expect(ladderLine(0, 3)).toEqual({ startsAtMiddle: true, endsAtMiddle: false });
    expect(ladderLine(1, 3)).toEqual({ startsAtMiddle: false, endsAtMiddle: false });
    expect(ladderLine(2, 3)).toEqual({ startsAtMiddle: false, endsAtMiddle: true });
  });

  it('a single rung has a line of no length (it starts and ends at the middle)', () => {
    expect(ladderLine(0, 1)).toEqual({ startsAtMiddle: true, endsAtMiddle: true });
  });
});
