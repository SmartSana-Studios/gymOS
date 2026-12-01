import { describe, expect, it } from 'vitest';

import { ICON_NAMES } from '@/constants/icons';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type Scheme } from '@/lib/themeResolve';
import { loyaltyProgressSpec, occupancyMeterSpec, SESSION_CHIP_KINDS, sessionChipSpec } from './homeStackSpec';

// Story 34.6 (UX-DR63, UX-DR67, UX-DR68): the look of the three small parts of Home's stack, proven over both themes.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];

describe('occupancyMeterSpec (UX-DR63)', () => {
  it('uses neither the accent nor a status colour: a meter is information, not status or progress', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const spec = occupancyMeterSpec(colors);
      const forbidden = [colors.accentFill, colors.accentText, colors.accentMuted, ...Object.values(colors.status).flatMap((role) => [role.text, role.tint])];
      expect(forbidden, scheme).not.toContain(spec.filled);
      expect(forbidden, scheme).not.toContain(spec.empty);
      expect(spec.filled, scheme).not.toBe(spec.empty);
    }
  });

  it('a filled segment shows against the page in both themes (non-text contrast of 3:1)', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      expect(contrastRatio(occupancyMeterSpec(colors).filled, colors.background), scheme).toBeGreaterThanOrEqual(3);
    }
  });

  it('is cached per colour set', () => {
    const colors = resolveColors('dark');
    expect(occupancyMeterSpec(colors)).toBe(occupancyMeterSpec(colors));
  });
});

describe('sessionChipSpec (UX-DR67)', () => {
  it('is a 36 pill in body-small-strong with a glyph that exists', () => {
    for (const scheme of SCHEMES) {
      for (const kind of SESSION_CHIP_KINDS) {
        const spec = sessionChipSpec(kind, resolveColors(scheme));
        expect(spec.minHeight).toBe(36);
        expect(spec.type).toBe('body-small-strong');
        expect(ICON_NAMES).toContain(spec.glyph);
      }
    }
  });

  it('paid is a ticket on status-neutral, free a gift on status-success, dormant a gift on surface with text-secondary', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      expect(sessionChipSpec('paid', colors)).toMatchObject({ glyph: 'ticket', background: colors.status.neutral.tint, foreground: colors.status.neutral.text });
      expect(sessionChipSpec('free', colors)).toMatchObject({ glyph: 'gift', background: colors.status.success.tint, foreground: colors.status.success.text });
      expect(sessionChipSpec('dormant', colors)).toMatchObject({ glyph: 'gift', background: colors.surface, foreground: colors.textSecondary });
    }
  });

  it('every kind is readable: the word has at least 4.5:1 against its own fill in both themes', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const kind of SESSION_CHIP_KINDS) {
        const spec = sessionChipSpec(kind, colors);
        expect(contrastRatio(spec.foreground, spec.background), `${scheme} ${kind}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('rejects a kind it does not know', () => {
    expect(() => sessionChipSpec('gold' as never, resolveColors('dark'))).toThrow(/Unknown session chip kind/);
  });
});

describe('loyaltyProgressSpec (UX-DR68)', () => {
  it('is 8 high with a 4 gap and a stat-numeral counter', () => {
    const spec = loyaltyProgressSpec(resolveColors('light'));
    expect(spec.segmentHeight).toBe(8);
    expect(spec.gap).toBe(4);
    expect(spec.numeralType).toBe('stat-numeral');
  });
});
