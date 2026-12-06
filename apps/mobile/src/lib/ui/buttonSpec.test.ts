import { describe, expect, it } from 'vitest';

import { radiusTokens } from '@/constants/tokens';
import { motionDurations } from '@/constants/motion';
import { resolveAccent } from '@/lib/accent';
import { ACCENT_FIXTURES, fixtureHex } from '@/lib/accentFixtures';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type ResolvedColors, type Scheme } from '@/lib/themeResolve';
import {
  BUTTON_SIZES,
  BUTTON_STATES,
  BUTTON_VARIANTS,
  buttonAccessibilityState,
  buttonInert,
  buttonSpec,
  buttonStateOf,
  PRESSED_SCALE,
  PRESS_MS,
  pressFeedback,
  textActionLook,
  type ButtonSize,
  type ButtonState,
  type ButtonVariant,
} from './buttonSpec';
import { ringColor } from './focusRingSpec';

// Story 32.9 AC 1: the button look is a pure spec, proven over both themes and the ten accent fixtures of Story 32.6.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const GROUNDS = (c: ResolvedColors) => [c.background, c.surface, c.surfaceRaised];

function* everyCase() {
  for (const scheme of SCHEMES) {
    const colors = resolveColors(scheme);
    for (const fixture of ACCENT_FIXTURES) {
      yield { scheme, colors, accent: resolveAccent(fixtureHex(fixture.rgb), scheme), name: fixture.name };
    }
  }
}

const spec = (variant: ButtonVariant, state: ButtonState, scheme: Scheme, size: ButtonSize = 'regular', highContrast = false, accentHex = '#E0971F') =>
  buttonSpec({ variant, size, state, colors: resolveColors(scheme), accent: resolveAccent(accentHex, scheme), highContrast });

describe('every variant defines all five states (UX-DR91)', () => {
  it('has four variants, two sizes and five states', () => {
    expect([...BUTTON_VARIANTS]).toEqual(['primary', 'secondary', 'tertiary', 'destructive']);
    expect([...BUTTON_SIZES]).toEqual(['regular', 'compact']);
    expect([...BUTTON_STATES]).toEqual(['default', 'pressed', 'focused', 'disabled', 'loading']);
  });

  for (const variant of BUTTON_VARIANTS) {
    for (const size of BUTTON_SIZES) {
      for (const state of BUTTON_STATES) {
        it(`${variant} ${size} ${state} is fully defined in both themes`, () => {
          for (const scheme of SCHEMES) {
            const s = spec(variant, state, scheme, size);
            expect(typeof s.background).toBe('string');
            expect(typeof s.label).toBe('string');
            expect(s.minHeight).toBeGreaterThanOrEqual(44);
            expect(s.type).toBe('button');
            expect(s.radius).toBe(radiusTokens.control);
            expect(Object.isFrozen(s)).toBe(true);
          }
        });
      }
    }
  }

  it('an unknown state or variant is an error, not a silent default', () => {
    expect(() => spec('primary', 'hover' as ButtonState, 'dark')).toThrow(/Unknown button state/);
    expect(() => spec('ghost' as ButtonVariant, 'default', 'dark')).toThrow(/Unknown button variant/);
  });
});

describe('the variants are as DESIGN.md gives them (UX-DR47 to UX-DR49)', () => {
  it('primary: accent-fill, on-accent label, minimum 52, radius 12 (control), type button', () => {
    for (const { colors, accent } of everyCase()) {
      const s = buttonSpec({ variant: 'primary', size: 'regular', state: 'default', colors, accent, highContrast: false });
      expect(s.background).toBe(accent.fill);
      expect(s.label).toBe(accent.onAccent);
      expect(s.border).toBeNull();
      expect(s.minHeight).toBe(52);
      expect(s.radius).toBe(12);
      expect(s.type).toBe('button');
    }
  });

  it('secondary: transparent with a border-strong outline and a text-primary label', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const s = spec('secondary', 'default', scheme);
      expect(s.background).toBe('transparent');
      expect(s.border).toBe(colors.borderStrong);
      expect(s.borderWidth).toBe(1);
      expect(s.label).toBe(colors.textPrimary);
      expect(s.minHeight).toBe(52);
    }
  });

  it('tertiary: no container, accent-text label, minimum 44, underlined only with Increase Contrast', () => {
    for (const { colors, accent } of everyCase()) {
      const s = buttonSpec({ variant: 'tertiary', size: 'regular', state: 'default', colors, accent, highContrast: false });
      expect(s.background).toBe('transparent');
      expect(s.border).toBeNull();
      expect(s.label).toBe(accent.text);
      expect(s.minHeight).toBe(44);
      expect(s.paddingHorizontal).toBe(0);
      expect(s.underline).toBe(false);
      expect(buttonSpec({ variant: 'tertiary', size: 'regular', state: 'default', colors, accent, highContrast: true }).underline).toBe(true);
    }
    // Only tertiary underlines.
    for (const variant of ['primary', 'secondary', 'destructive'] as const) expect(spec(variant, 'default', 'dark', 'regular', true).underline).toBe(false);
  });

  it('destructive: transparent with a status-danger-text outline and label', () => {
    for (const scheme of SCHEMES) {
      const danger = resolveColors(scheme).status.danger.text;
      const s = spec('destructive', 'default', scheme);
      expect(s.background).toBe('transparent');
      expect(s.border).toBe(danger);
      expect(s.label).toBe(danger);
      expect(s.minHeight).toBe(52);
    }
  });

  it('compact: minimum 44 for every variant, padding 16 (a tertiary has none: its text sits on the parent edge); a compact primary is the filled variant, a compact secondary the default outline', () => {
    for (const variant of BUTTON_VARIANTS) {
      const s = spec(variant, 'default', 'dark', 'compact');
      expect(s.minHeight).toBe(44);
      expect(s.paddingHorizontal).toBe(variant === 'tertiary' ? 0 : 16);
    }
    expect(spec('primary', 'default', 'dark', 'compact').background).toBe(resolveAccent('#E0971F', 'dark').fill);
    expect(spec('secondary', 'default', 'dark', 'compact').border).toBe(resolveColors('dark').borderStrong);
    expect(spec('destructive', 'default', 'light', 'compact').border).toBe(resolveColors('light').status.danger.text);
  });

  it('no button is a pill: the radius is the control token for every variant, size and state', () => {
    for (const variant of BUTTON_VARIANTS) for (const size of BUTTON_SIZES) for (const state of BUTTON_STATES) expect(spec(variant, state, 'dark', size).radius).toBe(12);
    expect(radiusTokens.control).toBe(12);
  });
});

describe('states (UX-DR91)', () => {
  it('disabled is a surface-raised fill, a 1-pt border-strong outline and a text-tertiary label, with no opacity anywhere in the spec', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const variant of ['primary', 'secondary', 'destructive'] as const) {
        for (const size of BUTTON_SIZES) {
          const s = spec(variant, 'disabled', scheme, size);
          expect(s.background).toBe(colors.surfaceRaised);
          expect(s.border).toBe(colors.borderStrong);
          expect(s.borderWidth).toBe(1);
          expect(s.label).toBe(colors.textTertiary);
          expect(Object.keys(s)).not.toContain('opacity');
        }
      }
      // A text action stays a text action: tertiary keeps no container when disabled, only the tertiary label.
      const t = spec('tertiary', 'disabled', scheme);
      expect(t.background).toBe('transparent');
      expect(t.label).toBe(colors.textTertiary);
    }
  });

  it('loading keeps the variant look and shows a spinner (the component keeps the label so the width is locked)', () => {
    for (const variant of BUTTON_VARIANTS) {
      const loading = spec(variant, 'loading', 'dark');
      const rest = spec(variant, 'default', 'dark');
      expect(loading.spinner).toBe(true);
      expect({ ...loading, spinner: false }).toEqual(rest);
    }
    expect(spec('primary', 'default', 'dark').spinner).toBe(false);
  });

  it('pressed scales to 0.96; no other state scales', () => {
    expect(PRESSED_SCALE).toBe(0.96);
    expect(spec('primary', 'pressed', 'dark').scale).toBe(0.96);
    for (const state of ['default', 'focused', 'disabled', 'loading'] as const) expect(spec('primary', state, 'dark').scale).toBe(1);
  });

  it('the ring is drawn only in the focused state', () => {
    for (const state of BUTTON_STATES) expect(spec('secondary', state, 'dark').ring).toBe(state === 'focused');
  });

  it('press lasts duration-instant; under Reduce Motion it is an instant opacity swap with no scale', () => {
    expect(PRESS_MS).toBe(motionDurations.instant);
    expect(pressFeedback(false)).toEqual({ scale: 0.96, opacity: 1 });
    expect(pressFeedback(true).scale).toBe(1);
    expect(pressFeedback(true).opacity).toBeLessThan(1);
  });
});

describe('contrast over both themes and the ten accent fixtures (NFR-031)', () => {
  it('primary: the label on the fill is at least 4.5 and the fill itself at least 3 against every ground', () => {
    for (const { colors, accent, scheme, name } of everyCase()) {
      expect(contrastRatio(accent.onAccent, accent.fill), `${name} ${scheme} label`).toBeGreaterThanOrEqual(4.5);
      for (const ground of GROUNDS(colors)) expect(contrastRatio(accent.fill, ground), `${name} ${scheme} fill`).toBeGreaterThanOrEqual(3);
    }
  });

  it('secondary: the label is at least 4.5 and the outline at least 3 against every ground', () => {
    for (const { colors, scheme } of everyCase()) {
      const s = spec('secondary', 'default', scheme);
      for (const ground of GROUNDS(colors)) {
        expect(contrastRatio(s.label, ground)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(s.border as string, ground), `${scheme} outline`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('tertiary: the accent-text label is at least 4.5 against every ground', () => {
    for (const { colors, accent, scheme, name } of everyCase()) {
      const s = buttonSpec({ variant: 'tertiary', size: 'regular', state: 'default', colors, accent, highContrast: false });
      for (const ground of GROUNDS(colors)) expect(contrastRatio(s.label, ground), `${name} ${scheme}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('destructive: the label is at least 4.5 and the outline at least 3 against every ground', () => {
    for (const { colors, scheme } of everyCase()) {
      const s = spec('destructive', 'default', scheme);
      for (const ground of GROUNDS(colors)) {
        expect(contrastRatio(s.label, ground), `${scheme} label`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(s.border as string, ground), `${scheme} outline`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('the focus ring is text-primary and at least 13.35 against the background in both themes (UX-DR38)', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      expect(ringColor(colors)).toBe(colors.textPrimary);
      expect(contrastRatio(ringColor(colors), colors.background)).toBeGreaterThanOrEqual(13.35);
      for (const ground of [colors.surface, colors.surfaceRaised]) expect(contrastRatio(ringColor(colors), ground)).toBeGreaterThanOrEqual(3);
    }
  });

  it('the ring is never an accent: it is a function of the theme alone, so no gym colour can reach it', () => {
    expect(ringColor.length).toBe(1);
    for (const scheme of SCHEMES) expect(ringColor(resolveColors(scheme))).toBe(resolveColors(scheme).textPrimary);
  });
});

// Epic 32 review: a loading or disabled button must not take a press. Before this, nothing ran the rule, so `disabled={disabled}` in place of
// `disabled={inert}` (a second tap on Save or Pay while the first is in flight) left every test green.
describe('buttonInert', () => {
  it('is inert when disabled, when loading, or both, and live otherwise', () => {
    expect(buttonInert(false, false)).toBe(false);
    expect(buttonInert(true, false)).toBe(true);
    expect(buttonInert(false, true)).toBe(true);
    expect(buttonInert(true, true)).toBe(true);
    expect(buttonInert(undefined, undefined)).toBe(false);
    expect(buttonInert(null, true)).toBe(true);
  });
});

describe('buttonStateOf', () => {
  it('loading wins over disabled, which wins over focused', () => {
    expect(buttonStateOf(true, true, true)).toBe('loading');
    expect(buttonStateOf(false, true, true)).toBe('disabled');
    expect(buttonStateOf(false, false, true)).toBe('focused');
    expect(buttonStateOf(false, false, false)).toBe('default');
    expect(buttonStateOf(undefined, undefined, false)).toBe('default');
  });
});

describe('buttonAccessibilityState', () => {
  it('says disabled when inert and busy only while loading', () => {
    expect(buttonAccessibilityState(undefined, false, false)).toEqual({ disabled: false, busy: undefined });
    expect(buttonAccessibilityState(undefined, true, true)).toEqual({ disabled: true, busy: true });
    expect(buttonAccessibilityState(undefined, true, false)).toEqual({ disabled: true, busy: undefined });
  });

  it("keeps the caller's own entries but never lets them override disabled or busy", () => {
    expect(buttonAccessibilityState({ selected: true }, false, false)).toEqual({ selected: true, disabled: false, busy: undefined });
    expect(buttonAccessibilityState({ disabled: false, busy: false }, true, true)).toEqual({ disabled: true, busy: true });
  });
});

// Story 34.5 (Epic 32 closure item 2): the Banner's "Got it" follows the tertiary button's rule without being one.
describe('textActionLook: a text action that follows the tertiary rule', () => {
  it('underlines exactly when the tertiary button does, which is only under Increase Contrast', () => {
    for (const highContrast of [false, true]) {
      for (const scheme of SCHEMES) {
        expect(textActionLook(false, highContrast, false).underline).toBe(spec('tertiary', 'default', scheme, 'regular', highContrast).underline);
      }
    }
    expect(textActionLook(false, false, false).underline).toBe(false);
    expect(textActionLook(true, true, false).underline).toBe(true);
  });

  it('is at rest at full size and opacity, and presses like a button: a 0.96 scale, or under Reduce Motion an opacity swap', () => {
    expect(textActionLook(false, false, false)).toMatchObject({ scale: 1, opacity: 1 });
    expect(textActionLook(false, false, true)).toMatchObject({ scale: 1, opacity: 1 });
    expect(textActionLook(true, false, false)).toMatchObject({ scale: PRESSED_SCALE, opacity: pressFeedback(false).opacity });
    expect(textActionLook(true, false, true)).toMatchObject({ scale: 1, opacity: pressFeedback(true).opacity });
    expect(textActionLook(true, false, true).opacity).toBeLessThan(1);
  });
});
