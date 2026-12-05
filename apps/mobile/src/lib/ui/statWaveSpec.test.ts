import { describe, expect, it } from 'vitest';

import { resolveAccent } from '@/lib/accent';
import { blend, contrastRatio } from '@/lib/color-contrast';
import { resolveColors } from '@/lib/themeResolve';
import { overlapOpacity, STAT_NUMERAL_FLOOR, STAT_WAVE_OPACITY, statWaveOpacity } from '@/lib/ui/statWaveSpec';

// The badges circle of the Profile stat strip: the numeral over the two waves of the gym colour reaches 3:1, and only a colour that fails at the approved strengths fades.

const GYMS = [null, '#E0971F', '#1B2A41', '#111111', '#FFFFFF', '#FFF3B0', '#FF1493', '#2E8B57', '#12122E', '#1E5AD7'] as const;

for (const scheme of ['dark', 'light'] as const) {
  const colors = resolveColors(scheme);
  const numeralOn = (fill: string, waves: { back: number; front: number }) => contrastRatio(colors.textPrimary, blend(fill, colors.background, overlapOpacity(waves)));

  describe(`statWaveOpacity, ${scheme}`, () => {
    it.each(GYMS)('gym colour %s: the numeral reaches 3:1 where the waves overlap, and a passing colour keeps the approved strengths', (hex) => {
      const { fill } = resolveAccent(hex, scheme);
      const waves = statWaveOpacity(fill, colors.background, colors.textPrimary);
      expect(numeralOn(fill, waves)).toBeGreaterThanOrEqual(STAT_NUMERAL_FLOOR);
      if (numeralOn(fill, STAT_WAVE_OPACITY) >= STAT_NUMERAL_FLOOR) expect(waves).toEqual(STAT_WAVE_OPACITY);
      else {
        expect(waves.front).toBeLessThan(STAT_WAVE_OPACITY.front);
        expect(waves.front).toBeGreaterThan(0);
        expect(waves.back / waves.front).toBeCloseTo(0.5, 10);
        // The strongest step that passes: one step up does not.
        const up = { back: waves.back + STAT_WAVE_OPACITY.back / 20, front: waves.front + STAT_WAVE_OPACITY.front / 20 };
        expect(numeralOn(fill, up)).toBeLessThan(STAT_NUMERAL_FLOOR);
      }
    });
  });
}

describe('the colours that need the fainter wave', () => {
  const faded = (scheme: 'dark' | 'light') => {
    const colors = resolveColors(scheme);
    return GYMS.filter((hex) => statWaveOpacity(resolveAccent(hex, scheme).fill, colors.background, colors.textPrimary).front < STAT_WAVE_OPACITY.front);
  };

  it('a white or pale yellow gym in dark and a near-black one in light; the platform amber in neither', () => {
    expect(faded('dark')).toContain('#FFFFFF');
    expect(faded('dark')).toContain('#FFF3B0');
    expect(faded('light')).toContain('#111111');
    for (const scheme of ['dark', 'light'] as const) expect(faded(scheme)).not.toContain(null);
  });
});
