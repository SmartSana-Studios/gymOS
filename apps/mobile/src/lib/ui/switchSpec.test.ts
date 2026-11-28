import { describe, expect, it } from 'vitest';

import { resolveAccent } from '@/lib/accent';
import { ACCENT_FIXTURES, fixtureHex } from '@/lib/accentFixtures';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type ResolvedColors, type Scheme } from '@/lib/themeResolve';
import { labelRepeatsState, SWITCH_ROW_MIN_HEIGHT, switchSpec } from './switchSpec';

// Story 32.9 AC 4: the switch row look is a pure spec over both themes and the ten accent fixtures.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const GROUNDS = (c: ResolvedColors) => [c.background, c.surface, c.surfaceRaised];
const at = (value: boolean, disabled = false, focused = false) => ({ value, disabled, focused });

describe('switchSpec (UX-DR52)', () => {
  it('on is an accent-fill track with an on-accent thumb', () => {
    for (const scheme of SCHEMES) {
      for (const fixture of ACCENT_FIXTURES) {
        const accent = resolveAccent(fixtureHex(fixture.rgb), scheme);
        const s = switchSpec(at(true), resolveColors(scheme), accent);
        expect(s.track).toBe(accent.fill);
        expect(s.thumb).toBe(accent.onAccent);
      }
    }
  });

  it('off is a border-strong track with a surface-raised thumb', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const s = switchSpec(at(false), colors, resolveAccent(null, scheme));
      expect(s.track).toBe(colors.borderStrong);
      expect(s.thumb).toBe(colors.surfaceRaised);
    }
  });

  it('disabled is a border track with the label in text-tertiary, on or off, and the reason stays readable', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const value of [true, false]) {
        const s = switchSpec(at(value, true), colors, resolveAccent(null, scheme));
        expect(s.track).toBe(colors.border);
        expect(s.labelColor).toBe(colors.textTertiary);
        expect(s.reasonColor).toBe(colors.textSecondary);
        expect(s.ring).toBe(false);
      }
    }
  });

  it('the whole row is at least 56 and follows the control radius; the ring shows with focus', () => {
    const colors = resolveColors('dark');
    const s = switchSpec(at(false, false, true), colors, resolveAccent(null, 'dark'));
    expect(SWITCH_ROW_MIN_HEIGHT).toBe(56);
    expect(s.minRowHeight).toBe(56);
    expect(s.radius).toBe(12);
    expect(s.ring).toBe(true);
  });

  it('on: the track is at least 3 against every ground and the thumb at least 3 against the track', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const fixture of ACCENT_FIXTURES) {
        const accent = resolveAccent(fixtureHex(fixture.rgb), scheme);
        const s = switchSpec(at(true), colors, accent);
        for (const ground of GROUNDS(colors)) expect(contrastRatio(s.track, ground), `${fixture.name} ${scheme}`).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(s.thumb, s.track), `${fixture.name} ${scheme} thumb`).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('off: the track is at least 3 against every ground; the thumb is told from the track by the recorded ratio', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const s = switchSpec(at(false), colors, resolveAccent(null, scheme));
      for (const ground of GROUNDS(colors)) expect(contrastRatio(s.track, ground)).toBeGreaterThanOrEqual(3);
      // The thumb position is the other cue (selection is the thumb position plus the track colour), so the colour pair needs 3:1 only against the track.
      expect(contrastRatio(s.thumb, s.track), scheme).toBeGreaterThanOrEqual(1.5);
    }
  });

  it('the label is at least 4.5 against every ground', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const s = switchSpec(at(false), colors, resolveAccent(null, scheme));
      for (const ground of GROUNDS(colors)) {
        expect(contrastRatio(s.labelColor, ground)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(s.reasonColor, ground)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

describe('labelRepeatsState', () => {
  it('catches "on" and "off" in English and French, and nothing else', () => {
    expect(labelRepeatsState('Notifications on')).toBe(true);
    expect(labelRepeatsState('Turn OFF reminders')).toBe(true);
    expect(labelRepeatsState('Rappels activés')).toBe(true);
    expect(labelRepeatsState('Rappel activé')).toBe(true);
    expect(labelRepeatsState('Streak reminders')).toBe(false);
    expect(labelRepeatsState('Confirmation')).toBe(false);
  });
});
