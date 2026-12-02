import { describe, expect, it, vi } from 'vitest';

import { motionDurations } from '@/constants/motion';
import { typographyBehaviour } from '@/lib/typography';
import { typographyTokens } from '@/constants/typography';
import { COUNT_UP_MS, MINI_CALENDAR_MAX_FONT_SCALE, MINI_CALENDAR_MIN_HEIGHT, motionPlan, showMiniCalendar } from '@/lib/celebrationView';
import { amountFit } from '@/lib/numeralFit';

import { backdropLayers, celebrationContentWidth, celebrationLogoSize, LOGO_MAX_SIZE, miniMonthWanted } from '@/lib/celebrationLayout';

// `lib/celebrationView.ts` reads the device store: the suite has no storage, so it is mocked, as in celebrationView.test.ts.
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: vi.fn(), setItem: vi.fn(), getAllKeys: vi.fn(), multiRemove: vi.fn() } }));

// Story 35.10: the layout rules of the milestone celebration, one row of the story's matrix at a time.

describe('celebrationContentWidth', () => {
  it('is the window less two 20 pt margins', () => {
    expect(celebrationContentWidth(360)).toBe(320);
    expect(celebrationContentWidth(412)).toBe(372);
  });

  it('stops at the shared 480 content width on a wide window', () => {
    expect(celebrationContentWidth(1000)).toBe(480);
    expect(celebrationContentWidth(520)).toBe(480);
    expect(celebrationContentWidth(521)).toBe(480);
  });

  it('is never below 0, whatever the window', () => {
    expect(celebrationContentWidth(30)).toBe(0);
    expect(celebrationContentWidth(0)).toBe(0);
    expect(celebrationContentWidth(Number.NaN)).toBe(0);
  });
});

describe('celebrationLogoSize', () => {
  it('is capped at 120', () => {
    expect(LOGO_MAX_SIZE).toBe(120);
    expect(celebrationLogoSize(320)).toBe(120);
    expect(celebrationLogoSize(480)).toBe(120);
    expect(celebrationLogoSize(121)).toBe(120);
  });

  it('is exactly 120 at 120 and follows a narrower column below it', () => {
    expect(celebrationLogoSize(120)).toBe(120);
    expect(celebrationLogoSize(119.9)).toBe(119);
    expect(celebrationLogoSize(80)).toBe(80);
  });

  it('is never negative or not a number', () => {
    expect(celebrationLogoSize(0)).toBe(0);
    expect(celebrationLogoSize(-5)).toBe(0);
    expect(celebrationLogoSize(Number.NaN)).toBe(0);
  });

  it('on the narrowest and a normal phone the column is wide enough for the full 120', () => {
    expect(celebrationLogoSize(celebrationContentWidth(320))).toBe(120);
    expect(celebrationLogoSize(celebrationContentWidth(360))).toBe(120);
  });
});

describe('miniMonthWanted', () => {
  const MONTH = '2026-12-01';

  it('at 640 high and a normal font it is wanted; at 639 it is not', () => {
    expect(miniMonthWanted(MONTH, MINI_CALENDAR_MIN_HEIGHT, 1)).toBe(true);
    expect(miniMonthWanted(MONTH, MINI_CALENDAR_MIN_HEIGHT - 1, 1)).toBe(false);
  });

  it('at a font scale of 1.29 it is wanted; at 1.3 and above it is not', () => {
    expect(miniMonthWanted(MONTH, 800, 1.29)).toBe(true);
    expect(miniMonthWanted(MONTH, 800, MINI_CALENDAR_MAX_FONT_SCALE)).toBe(false);
    expect(miniMonthWanted(MONTH, 800, 2)).toBe(false);
  });

  it('without a month it is never wanted', () => {
    expect(miniMonthWanted(null, 900, 1)).toBe(false);
  });

  it('agrees with showMiniCalendar of celebrationView.ts wherever there is a month', () => {
    for (const height of [300, 639, 640, 641, 900]) {
      for (const scale of [0.85, 1, 1.29, 1.3, 1.31, 2]) {
        expect(miniMonthWanted(MONTH, height, scale)).toBe(showMiniCalendar(height, scale));
      }
    }
  });
});

describe('backdropLayers', () => {
  it('with no image nothing is drawn: no image and no scrim, so the plain background shows', () => {
    expect(backdropLayers(false)).toEqual({ image: false, scrim: false });
  });

  it('with an image the scrim is drawn over it', () => {
    expect(backdropLayers(true)).toEqual({ image: true, scrim: true });
  });

  it('the scrim never draws without the image', () => {
    for (const hasImage of [true, false]) {
      const layers = backdropLayers(hasImage);
      expect(layers.scrim && !layers.image).toBe(false);
    }
  });
});

describe('the numeral fit rule at 200% font scale (UX-DR24; the numeral is capped at 130%)', () => {
  const style = typographyTokens['celebration-numeral'];
  const digitsOf = (milestone: number) => String(milestone).length;

  it('celebration-numeral is a one-line numeral capped at 1.3', () => {
    expect(style).toMatchObject({ fontSize: 96, lineHeight: 104 });
    expect(typographyBehaviour('celebration-numeral')).toMatchObject({ numberOfLines: 1, maxFontSizeMultiplier: 1.3 });
  });

  it.each([7, 30, 100])('%i fits one line without shrinking at 320, 360 and 412 wide and at 1, 1.3 and 2', (milestone) => {
    for (const windowWidth of [320, 360, 412]) {
      for (const fontScale of [1, 1.3, 2]) {
        const fit = amountFit({ digits: digitsOf(milestone), separators: 0, fontScale, availableWidth: celebrationContentWidth(windowWidth), numeralSize: style.fontSize });
        expect(fit.fits).toBe(true);
        expect(fit.shrink).toBe(1);
      }
    }
  });

  it('the width at 200% equals the width at 130%: the scale is capped', () => {
    const at = (fontScale: number) => amountFit({ digits: 3, separators: 0, fontScale, availableWidth: 280, numeralSize: style.fontSize }).numeralWidth;
    expect(at(2)).toBe(at(1.3));
    expect(at(1.3)).toBeGreaterThan(at(1));
  });
});

describe('the count-up is the one the frozen plan names', () => {
  it('the frozen 700 ms equals the motion token CountUpNumeral runs on', () => {
    expect(COUNT_UP_MS).toBe(motionDurations['count-up']);
    expect(motionPlan(false).countUpMs).toBe(motionDurations['count-up']);
  });

  it('under reduced motion the plan counts nothing and CountUpNumeral shows the final value at once', () => {
    expect(motionPlan(true).countUp).toBe(false);
    expect(motionPlan(true).scaleFrom).toBe(1);
  });
});
