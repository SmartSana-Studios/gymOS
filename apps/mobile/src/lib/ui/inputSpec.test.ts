import { describe, expect, it } from 'vitest';

import { resolveAccent } from '@/lib/accent';
import { ACCENT_FIXTURES, fixtureHex } from '@/lib/accentFixtures';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type ResolvedColors, type Scheme } from '@/lib/themeResolve';
import { fieldErrorAnnouncement, INPUT_STATES, inputSpec, inputState, type InputFlags } from './inputSpec';

// Story 32.9 AC 3: the input look is a pure spec over both themes and the ten accent fixtures.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const NONE: InputFlags = { focused: false, filled: false, error: false, disabled: false };
const GROUNDS = (c: ResolvedColors) => [c.background, c.surface, c.surfaceRaised];

describe('inputState', () => {
  it('names the state from the flags: disabled, then error, then focus, then filled', () => {
    expect(inputState(NONE)).toBe('default');
    expect(inputState({ ...NONE, filled: true })).toBe('filled');
    expect(inputState({ ...NONE, filled: true, focused: true })).toBe('focused');
    expect(inputState({ ...NONE, focused: true, error: true })).toBe('error');
    expect(inputState({ ...NONE, error: true, disabled: true })).toBe('disabled');
    expect([...INPUT_STATES]).toEqual(['default', 'focused', 'filled', 'error', 'disabled']);
  });
});

describe('inputSpec', () => {
  const flagsFor = (state: (typeof INPUT_STATES)[number]): InputFlags => ({
    focused: state === 'focused',
    filled: state === 'filled',
    error: state === 'error',
    disabled: state === 'disabled',
  });

  it('is surface, border-strong, radius 12, minimum 52, placeholder text-tertiary at rest and filled', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const accent = resolveAccent('#E0971F', scheme);
      for (const state of ['default', 'filled'] as const) {
        const s = inputSpec(flagsFor(state), colors, accent);
        expect(s.background).toBe(colors.surface);
        expect(s.border).toBe(colors.borderStrong);
        expect(s.borderWidth).toBe(1);
        expect(s.radius).toBe(12);
        expect(s.minHeight).toBe(52);
        expect(s.placeholderColor).toBe(colors.textTertiary);
        expect(s.ring).toBe(false);
      }
    }
  });

  it('focus is a 2-pt accent-fill border plus the ring; error is a 2-pt status-danger-text border with an error line and a warning-circle', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const fixture of ACCENT_FIXTURES) {
        const accent = resolveAccent(fixtureHex(fixture.rgb), scheme);
        const focused = inputSpec(flagsFor('focused'), colors, accent);
        expect(focused.border).toBe(accent.fill);
        expect(focused.borderWidth).toBe(2);
        expect(focused.ring).toBe(true);
        const error = inputSpec(flagsFor('error'), colors, accent);
        expect(error.border).toBe(colors.status.danger.text);
        expect(error.borderWidth).toBe(2);
        expect(error.errorColor).toBe(colors.status.danger.text);
        expect(error.errorIcon).toBe('warning-circle');
      }
    }
  });

  it('an error that shows while the field is focused keeps the danger border and also gets the ring', () => {
    const colors = resolveColors('dark');
    const s = inputSpec({ ...NONE, focused: true, error: true }, colors, resolveAccent(null, 'dark'));
    expect(s.state).toBe('error');
    expect(s.border).toBe(colors.status.danger.text);
    expect(s.ring).toBe(true);
  });

  it('disabled is a raised fill with the hairline border and tertiary text, and never rings', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const s = inputSpec({ ...NONE, focused: true, disabled: true }, colors, resolveAccent(null, scheme));
      expect(s.state).toBe('disabled');
      expect(s.background).toBe(colors.surfaceRaised);
      expect(s.border).toBe(colors.border);
      expect(s.textColor).toBe(colors.textTertiary);
      expect(s.ring).toBe(false);
    }
  });

  it('the text does not move when the border grows from 1 to 2 (the padding gives the point back)', () => {
    const colors = resolveColors('dark');
    const accent = resolveAccent(null, 'dark');
    const rest = inputSpec(flagsFor('default'), colors, accent);
    const focused = inputSpec(flagsFor('focused'), colors, accent);
    expect(rest.borderWidth + rest.paddingHorizontal).toBe(focused.borderWidth + focused.paddingHorizontal);
  });

  it('every state is fully defined and frozen in both themes', () => {
    for (const scheme of SCHEMES) {
      for (const state of INPUT_STATES) {
        const s = inputSpec(flagsFor(state), resolveColors(scheme), resolveAccent(null, scheme));
        expect(s.state).toBe(state);
        for (const key of ['background', 'border', 'labelColor', 'textColor', 'placeholderColor', 'errorColor'] as const) expect(typeof s[key]).toBe('string');
        expect(Object.isFrozen(s)).toBe(true);
      }
    }
  });
});

describe('contrast over both themes and the ten accent fixtures (NFR-031)', () => {
  it('the field border is at least 3 against every ground, the focus border too, the label and text at least 4.5', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const fixture of ACCENT_FIXTURES) {
        const accent = resolveAccent(fixtureHex(fixture.rgb), scheme);
        for (const state of ['default', 'focused', 'error'] as const) {
          const s = inputSpec(flagsFor2(state), colors, accent);
          for (const ground of GROUNDS(colors)) {
            expect(contrastRatio(s.border, ground), `${fixture.name} ${scheme} ${state} border`).toBeGreaterThanOrEqual(3);
            expect(contrastRatio(s.labelColor, ground)).toBeGreaterThanOrEqual(4.5);
          }
          expect(contrastRatio(s.textColor, s.background)).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('the error line is at least 4.5 against every ground in both themes', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const ground of GROUNDS(colors)) expect(contrastRatio(colors.status.danger.text, ground)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

function flagsFor2(state: 'default' | 'focused' | 'error'): InputFlags {
  return { focused: state === 'focused', filled: false, error: state === 'error', disabled: false };
}

describe('fieldErrorAnnouncement (Story 37.5, Epic 32 closure item)', () => {
  it('iOS speaks a new error once; Android leaves it to the live region', () => {
    expect(fieldErrorAnnouncement('ios', true, 'Name must be 100 characters or fewer')).toBe('Name must be 100 characters or fewer');
    expect(fieldErrorAnnouncement('android', true, 'Name must be 100 characters or fewer')).toBeNull();
  });

  it('says nothing when there is no error, an empty one, or the screen announces its own', () => {
    expect(fieldErrorAnnouncement('ios', true, null)).toBeNull();
    expect(fieldErrorAnnouncement('ios', true, undefined)).toBeNull();
    expect(fieldErrorAnnouncement('ios', true, '   ')).toBeNull();
    expect(fieldErrorAnnouncement('ios', false, 'An error')).toBeNull();
  });
});
