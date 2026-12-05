import { createInstance } from 'i18next';
import { afterEach, describe, expect, it, vi } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { weekdayInitials } from './calendarGrid';
import {
  FORMATTER_CACHE_LIMIT,
  createFormatterCache,
  formatAmountDigits,
  formatCountdown,
  formatDecimal,
  formatFcfa,
  formatLongDate,
  formatMonthYear,
  formatNumberWithLocale,
  formatRelativeDay,
  formatShortDate,
  formatTime,
  formatWeekdayShort,
  formatWeekdayShortDate,
  formatWithLocale,
  formatterCacheSizes,
  intlLocale,
} from './localeFormat';
import { intlLocale as intlLocaleFromGoalSheet } from './weeklyGoalSheet';

// Story 33.1. Node's ICU is the oracle here; `[ASSUMPTION: Hermes on iOS and Android prints what Node prints for these patterns]` is proved on a device.
// Node prints a narrow no-break space (U+202F) or a no-break space (U+00A0) in places where the spine's examples show a plain one, so patterns are
// compared after normalising both to a plain space.

function plain(text: string): string {
  return text.replace(/[\u202F\u00A0]/g, ' ');
}

function translator(lng: 'en' | 'fr') {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key: string, options?: Record<string, unknown>) => i18n.t(key, options as never) as unknown as string;
}

const MONDAY_MORNING = new Date(2026, 9, 12, 8, 14); // Monday 12 October 2026, 08:14 on this machine's own clock
const NOON_NOW = new Date(2026, 9, 12, 12, 0);

describe('intlLocale', () => {
  it('is fr-FR for French and en-GB for everything else, and weeklyGoalSheet re-exports the same function', () => {
    expect(intlLocale('fr')).toBe('fr-FR');
    expect(intlLocale('en')).toBe('en-GB');
    expect(intlLocale('ar')).toBe('en-GB');
    expect(intlLocaleFromGoalSheet).toBe(intlLocale);
  });
});

describe('formatWithLocale matches the legacy toLocale calls it replaces', () => {
  const instants: (number | string)[] = ['2026-10-12T08:14:00.000Z', '2026-01-03T23:59:00.000Z', '2025-12-31T00:05:00.000Z'];
  const tags = ['en', 'fr', 'en-GB', 'fr-FR'];

  it('date styles (RewardsCard, toLocaleDateString)', () => {
    for (const tag of tags) {
      for (const iso of instants) {
        for (const style of ['medium', 'long'] as const) {
          expect(formatWithLocale(iso, tag, { dateStyle: style })).toBe(new Date(iso).toLocaleDateString(tag, { dateStyle: style }));
        }
      }
    }
  });

  it('a local-midnight date built from parts (RewardsCard date-only)', () => {
    const date = new Date(2026, 9, 12);
    for (const tag of tags) expect(formatWithLocale(date, tag, { dateStyle: 'medium' })).toBe(date.toLocaleDateString(tag, { dateStyle: 'medium' }));
  });

  it('month and day (workout plan, toLocaleDateString)', () => {
    for (const tag of tags) {
      for (const iso of instants) {
        expect(formatWithLocale(iso, tag, { month: 'short', day: 'numeric' })).toBe(new Date(iso).toLocaleDateString(tag, { month: 'short', day: 'numeric' }));
      }
    }
  });

  it('date and time styles (notifications, toLocaleString)', () => {
    for (const tag of tags) {
      for (const iso of instants) {
        expect(formatWithLocale(iso, tag, { dateStyle: 'medium', timeStyle: 'short' })).toBe(
          new Date(iso).toLocaleString(tag, { dateStyle: 'medium', timeStyle: 'short' }),
        );
      }
    }
  });

  it('hour and minute (check-in, toLocaleTimeString)', () => {
    for (const tag of tags) {
      for (const iso of instants) {
        expect(formatWithLocale(iso, tag, { hour: 'numeric', minute: '2-digit' })).toBe(new Date(iso).toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' }));
      }
    }
  });

  it('two-digit hour and minute (clock time, Intl.DateTimeFormat)', () => {
    for (const language of ['en', 'fr']) {
      const ms = Date.UTC(2026, 10, 25, 14, 30);
      expect(formatWithLocale(ms, intlLocale(language), { hour: '2-digit', minute: '2-digit' })).toBe(
        new Intl.DateTimeFormat(intlLocale(language), { hour: '2-digit', minute: '2-digit' }).format(new Date(ms)),
      );
    }
  });

  it('a value that is not a date prints what the legacy call printed', () => {
    expect(formatWithLocale('not a date', 'en', { dateStyle: 'medium' })).toBe(new Date('not a date').toLocaleDateString('en', { dateStyle: 'medium' }));
  });
});

describe('the date and time patterns, English', () => {
  it('long date', () => {
    expect(plain(formatLongDate(MONDAY_MORNING, 'en'))).toBe('Monday 12 October 2026');
  });
  it('short date, the year only when it is not the current year', () => {
    expect(formatShortDate(MONDAY_MORNING, 'en', NOON_NOW)).toBe('12 Oct');
    expect(formatShortDate(MONDAY_MORNING, 'en', new Date(2027, 0, 5))).toBe('12 Oct 2026');
  });
  it('weekday and short date', () => {
    expect(formatWeekdayShortDate(MONDAY_MORNING, 'en')).toBe('Mon 12 Oct');
  });
  it('short weekday alone', () => {
    expect(formatWeekdayShort(MONDAY_MORNING, 'en')).toBe('Mon');
    expect(formatWeekdayShort('2026-10-18', 'en')).toBe('Sun');
  });
  it('month and year', () => {
    expect(formatMonthYear(MONDAY_MORNING, 'en')).toBe('October 2026');
  });
  it('time is the 12-hour clock', () => {
    expect(plain(formatTime(MONDAY_MORNING, 'en'))).toBe('8:14 AM');
    expect(plain(formatTime(new Date(2026, 9, 12, 20, 5), 'en'))).toBe('8:05 PM');
  });
});

describe('the date and time patterns, French', () => {
  it('long date', () => {
    expect(plain(formatLongDate(MONDAY_MORNING, 'fr'))).toBe('lundi 12 octobre 2026');
  });
  it('short date, the year only when it is not the current year', () => {
    expect(formatShortDate(MONDAY_MORNING, 'fr', NOON_NOW)).toBe('12 octobre');
    expect(formatShortDate(MONDAY_MORNING, 'fr', new Date(2027, 0, 5))).toBe('12 octobre 2026');
  });
  it('weekday and short date', () => {
    expect(formatWeekdayShortDate(MONDAY_MORNING, 'fr')).toBe('lun. 12 octobre');
  });
  it('short weekday alone', () => {
    expect(formatWeekdayShort(MONDAY_MORNING, 'fr')).toBe('lun.');
    expect(formatWeekdayShort('2026-10-18', 'fr')).toBe('dim.');
  });
  it('month and year', () => {
    expect(formatMonthYear(MONDAY_MORNING, 'fr')).toBe('octobre 2026');
  });
  it('time is the 24-hour clock', () => {
    expect(plain(formatTime(MONDAY_MORNING, 'fr'))).toBe('08:14');
    expect(plain(formatTime(new Date(2026, 9, 12, 20, 5), 'fr'))).toBe('20:05');
  });
});

describe('weekday and short date print what weeklyGoalSheet printed before', () => {
  it('matches formatWeekdayDayMonth for a date-only string', async () => {
    const { formatWeekdayDayMonth } = await import('./weeklyGoalSheet');
    for (const language of ['en', 'fr']) {
      expect(formatWeekdayShortDate('2026-10-12', language)).toBe(formatWeekdayDayMonth('2026-10-12', language));
      expect(formatWeekdayShortDate('2026-11-24', language)).toBe(formatWeekdayDayMonth('2026-11-24', language));
    }
  });
});

describe('a date-only string is that calendar day with no shift', () => {
  it('prints the named day whatever the zone', () => {
    expect(plain(formatLongDate('2026-10-12', 'en'))).toBe('Monday 12 October 2026');
    expect(formatShortDate('2026-10-12', 'fr', NOON_NOW)).toBe('12 octobre');
    expect(formatMonthYear('2026-01-31', 'en')).toBe('January 2026');
    expect(formatMonthYear('2026-03-01', 'fr')).toBe('mars 2026');
  });
  it('a date-only year decides the year suffix by its own calendar year', () => {
    expect(formatShortDate('2025-12-31', 'en', NOON_NOW)).toBe('31 Dec 2025');
    expect(formatShortDate('2026-01-01', 'en', NOON_NOW)).toBe('1 Jan');
  });
  it('an instant is the phone\'s own day', () => {
    expect(formatShortDate(new Date(2026, 0, 1, 0, 30), 'en', NOON_NOW)).toBe('1 Jan');
    expect(formatShortDate(new Date(2026, 11, 31, 23, 30), 'en', NOON_NOW)).toBe('31 Dec');
  });
  it('a value that is not a date is empty', () => {
    expect(formatLongDate('nope', 'en')).toBe('');
    expect(formatShortDate(Number.NaN, 'fr')).toBe('');
    expect(formatTime('nope', 'en')).toBe('');
  });
});

describe('relative day', () => {
  it('today and yesterday use the catalogue words, in both languages', () => {
    const tEn = translator('en');
    const tFr = translator('fr');
    expect(formatRelativeDay(new Date(2026, 9, 12, 3, 0), 'en', tEn, NOON_NOW)).toBe('Today');
    expect(formatRelativeDay(new Date(2026, 9, 11, 23, 0), 'en', tEn, NOON_NOW)).toBe('Yesterday');
    expect(formatRelativeDay('2026-10-12', 'fr', tFr, NOON_NOW)).toBe("Aujourd'hui");
    expect(formatRelativeDay('2026-10-11', 'fr', tFr, NOON_NOW)).toBe('Hier');
  });
  it('any other day is the short date', () => {
    expect(formatRelativeDay(new Date(2026, 9, 10, 9, 0), 'en', translator('en'), NOON_NOW)).toBe('10 Oct');
    expect(formatRelativeDay('2026-09-30', 'fr', translator('fr'), NOON_NOW)).toBe('30 septembre');
    expect(formatRelativeDay('2025-10-12', 'en', translator('en'), NOON_NOW)).toBe('12 Oct 2025');
  });
  it('yesterday works across a month and a year boundary', () => {
    const t = translator('en');
    expect(formatRelativeDay('2026-02-28', 'en', t, new Date(2026, 2, 1, 9, 0))).toBe('Yesterday');
    expect(formatRelativeDay('2025-12-31', 'en', t, new Date(2026, 0, 1, 9, 0))).toBe('Yesterday');
  });
  it('the two new keys exist in both catalogues', () => {
    expect(en.common.dateToday).toBe('Today');
    expect(en.common.dateYesterday).toBe('Yesterday');
    expect(fr.common.dateToday).toBe("Aujourd'hui");
    expect(fr.common.dateYesterday).toBe('Hier');
  });
});

describe('countdown', () => {
  it('is m:ss', () => {
    expect(formatCountdown(299)).toBe('4:59');
    expect(formatCountdown(300)).toBe('5:00');
    expect(formatCountdown(61)).toBe('1:01');
    expect(formatCountdown(9)).toBe('0:09');
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(3725)).toBe('62:05');
  });
  it('a negative, fractional or non-finite input is safe', () => {
    expect(formatCountdown(-5)).toBe('0:00');
    expect(formatCountdown(59.9)).toBe('0:59');
    expect(formatCountdown(Number.NaN)).toBe('0:00');
    expect(formatCountdown(Number.POSITIVE_INFINITY)).toBe('0:00');
  });
});

describe('the week starts on Monday', () => {
  it('weekdayInitials lists seven days from Monday, in both languages', () => {
    expect(weekdayInitials('en')).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
    expect(weekdayInitials('fr')).toEqual(['L', 'M', 'M', 'J', 'V', 'S', 'D']);
    expect(weekdayInitials('en')).toHaveLength(7);
  });
});

describe('formatFcfa and formatAmountDigits', () => {
  it('English groups with a comma and ends with a no-break space and FCFA', () => {
    expect(formatFcfa(0, 'en')).toBe('0\u00A0FCFA');
    expect(formatFcfa(950, 'en')).toBe('950\u00A0FCFA');
    expect(formatFcfa(25000, 'en')).toBe('25,000\u00A0FCFA');
    expect(formatFcfa(1250000, 'en')).toBe('1,250,000\u00A0FCFA');
  });
  it('French groups with the narrow no-break space Intl emits and ends with a no-break space and FCFA', () => {
    expect(formatFcfa(0, 'fr')).toBe('0\u00A0FCFA');
    expect(formatFcfa(950, 'fr')).toBe('950\u00A0FCFA');
    expect(formatFcfa(25000, 'fr')).toBe('25\u202F000\u00A0FCFA');
    expect(formatFcfa(1250000, 'fr')).toBe('1\u202F250\u202F000\u00A0FCFA');
    expect(plain(formatFcfa(25000, 'fr'))).toBe('25 000 FCFA');
  });
  it('a negative amount keeps its sign, as Node ICU writes it', () => {
    const english = formatFcfa(-25000, 'en');
    const french = formatFcfa(-25000, 'fr');
    expect(english).toBe('-25,000\u00A0FCFA');
    // Node writes the French minus as U+002D or U+2212 depending on the ICU release; either is a minus sign.
    expect(french).toMatch(/^[-\u2212]25\u202F000\u00A0FCFA$/);
  });
  it('an amount is whole: a fraction rounds, a non-finite value is empty', () => {
    expect(formatFcfa(24999.6, 'en')).toBe('25,000\u00A0FCFA');
    expect(formatFcfa(Number.NaN, 'en')).toBe('');
    expect(formatFcfa(Number.POSITIVE_INFINITY, 'fr')).toBe('');
  });
  it('the digits alone carry no currency, and a non-number reads 0 as the spoken helper did', () => {
    expect(formatAmountDigits(25000, 'en')).toBe('25,000');
    expect(formatAmountDigits(25000, 'fr')).toBe('25\u202F000');
    expect(formatAmountDigits(Number.NaN, 'en')).toBe('0');
    expect(formatAmountDigits(-0.2, 'en')).toBe('0');
  });
});

describe('the formatter cache', () => {
  const RealDateTimeFormat = Intl.DateTimeFormat;
  const RealNumberFormat = Intl.NumberFormat;
  afterEach(() => {
    Intl.DateTimeFormat = RealDateTimeFormat;
    Intl.NumberFormat = RealNumberFormat;
  });

  function countDateConstructions(): { count: () => number } {
    let constructed = 0;
    class Counting extends RealDateTimeFormat {
      constructor(...args: ConstructorParameters<typeof Intl.DateTimeFormat>) {
        super(...args);
        constructed += 1;
      }
    }
    Intl.DateTimeFormat = Counting as unknown as typeof Intl.DateTimeFormat;
    return { count: () => constructed };
  }

  it('two calls with the same locale and options construct one DateTimeFormat', () => {
    const counter = countDateConstructions();
    // Options no other test uses, so the module-level cache starts empty for this pair.
    const options: Intl.DateTimeFormatOptions = { weekday: 'narrow', era: 'short', month: '2-digit' };
    const first = formatWithLocale(MONDAY_MORNING, 'fr-FR', options);
    const second = formatWithLocale(new Date(2026, 5, 3), 'fr-FR', options);
    expect(counter.count()).toBe(1);
    expect(first).not.toBe('');
    expect(second).not.toBe('');
  });

  it('the same options in a different key order are one entry; another locale is a second', () => {
    const counter = countDateConstructions();
    formatWithLocale(MONDAY_MORNING, 'en-GB', { weekday: 'narrow', era: 'long', month: '2-digit' });
    formatWithLocale(MONDAY_MORNING, 'en-GB', { month: '2-digit', era: 'long', weekday: 'narrow' });
    expect(counter.count()).toBe(1);
    formatWithLocale(MONDAY_MORNING, 'fr-FR', { month: '2-digit', era: 'long', weekday: 'narrow' });
    expect(counter.count()).toBe(2);
  });

  it('a pattern called twice builds one formatter, and a number format likewise', () => {
    formatLongDate(MONDAY_MORNING, 'en');
    formatLongDate(MONDAY_MORNING, 'en');
    const counter = countDateConstructions();
    formatLongDate(MONDAY_MORNING, 'en');
    formatLongDate(new Date(2026, 1, 1), 'en');
    expect(counter.count()).toBe(0);
    let numbers = 0;
    class CountingNumber extends RealNumberFormat {
      constructor(...args: ConstructorParameters<typeof Intl.NumberFormat>) {
        super(...args);
        numbers += 1;
      }
    }
    Intl.NumberFormat = CountingNumber as unknown as typeof Intl.NumberFormat;
    formatNumberWithLocale(1.25, 'fr-FR', { maximumFractionDigits: 3, minimumFractionDigits: 3 });
    formatNumberWithLocale(2.5, 'fr-FR', { maximumFractionDigits: 3, minimumFractionDigits: 3 });
    expect(numbers).toBe(1);
  });

  it('is bounded: the oldest entry goes and is rebuilt on its next use', () => {
    let built = 0;
    const cache = createFormatterCache<number, { n: number }>(() => ++built, 3);
    for (const n of [1, 2, 3, 4]) cache.get('en', { n });
    expect(cache.size).toBe(3);
    expect(built).toBe(4);
    cache.get('en', { n: 4 });
    expect(built).toBe(4);
    cache.get('en', { n: 1 });
    expect(built).toBe(5);
  });

  it('a recently used entry survives eviction', () => {
    let built = 0;
    const cache = createFormatterCache<number, { n: number }>(() => ++built, 3);
    cache.get('en', { n: 1 });
    cache.get('en', { n: 2 });
    cache.get('en', { n: 3 });
    cache.get('en', { n: 1 });
    cache.get('en', { n: 4 });
    cache.get('en', { n: 1 });
    expect(built).toBe(4);
  });

  it('the module-level caches stay under the limit after every pattern in both languages', () => {
    for (const language of ['en', 'fr']) {
      formatLongDate(MONDAY_MORNING, language);
      formatShortDate(MONDAY_MORNING, language, NOON_NOW);
      formatShortDate(MONDAY_MORNING, language, new Date(2030, 0, 1));
      formatWeekdayShortDate(MONDAY_MORNING, language);
      formatMonthYear(MONDAY_MORNING, language);
      formatTime(MONDAY_MORNING, language);
      formatFcfa(25000, language);
    }
    const sizes = formatterCacheSizes();
    expect(sizes.date).toBeLessThanOrEqual(FORMATTER_CACHE_LIMIT);
    expect(sizes.number).toBeLessThanOrEqual(FORMATTER_CACHE_LIMIT);
  });
});

describe('formatDecimal (Story 33.2)', () => {
  // The minus sign is whatever the platform's ICU emits for the language (Node prints the ASCII hyphen, Hermes may print U+2212): pinned as "one sign".
  const MINUS = '[-\\u2212]';

  it('English reads a measurement with a dot, French with a comma', () => {
    expect(formatDecimal(72.4, 'en')).toBe('72.4');
    expect(formatDecimal(72.4, 'fr')).toBe('72,4');
    expect(formatDecimal(72.4, 'ar')).toBe('72.4');
  });

  it('forces no digit when none is asked for: a whole value stays whole', () => {
    expect(formatDecimal(86, 'en')).toBe('86');
    expect(formatDecimal(86, 'fr')).toBe('86');
    expect(formatDecimal(0, 'en')).toBe('0');
    expect(formatDecimal(72.25, 'fr')).toBe('72,25');
  });

  it('keeps the value as typed up to 10 digits, never rounding to three', () => {
    expect(formatDecimal(72.123456, 'en')).toBe('72.123456');
    expect(formatDecimal(0.1 + 0.2, 'en')).toBe('0.3');
  });

  it('does not group thousands', () => {
    expect(formatDecimal(1234.5, 'en')).toBe('1234.5');
    expect(formatDecimal(1234.5, 'fr')).toBe('1234,5');
  });

  it('a signed delta has exactly the digits asked for and a plus on a gain', () => {
    expect(formatDecimal(1.5, 'en', { fractionDigits: 1, signed: true })).toBe('+1.5');
    expect(formatDecimal(1.5, 'fr', { fractionDigits: 1, signed: true })).toBe('+1,5');
    expect(formatDecimal(2, 'en', { fractionDigits: 1, signed: true })).toBe('+2.0');
    expect(formatDecimal(0.04, 'en', { fractionDigits: 1, signed: true })).toBe('0.0');
  });

  it('a zero delta has no sign', () => {
    expect(formatDecimal(0, 'en', { fractionDigits: 1, signed: true })).toBe('0.0');
    expect(formatDecimal(0, 'fr', { fractionDigits: 1, signed: true })).toBe('0,0');
    expect(formatDecimal(-0, 'en', { fractionDigits: 1, signed: true })).toBe('0.0');
  });

  it('a negative delta carries the platform minus sign', () => {
    expect(formatDecimal(-1.5, 'en', { fractionDigits: 1, signed: true })).toMatch(new RegExp(`^${MINUS}1\\.5$`));
    expect(formatDecimal(-1.5, 'fr', { fractionDigits: 1, signed: true })).toMatch(new RegExp(`^${MINUS}1,5$`));
    expect(formatDecimal(-1.5, 'fr', { fractionDigits: 1, signed: true })).toBe(
      new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }).format(-1.5),
    );
  });

  it('a delta that rounds to zero at one digit prints "0.0", not "-0.0" (the old toFixed(1) printed "-0.0")', () => {
    expect((-0.04).toFixed(1)).toBe('-0.0');
    expect(formatDecimal(-0.04, 'en', { fractionDigits: 1, signed: true })).toBe('0.0');
    expect(formatDecimal(-0.04, 'fr', { fractionDigits: 1, signed: true })).toBe('0,0');
  });

  it('matches the old display for every English value the Progress screen printed', () => {
    for (const delta of [1.5, 2, 0.1, 12.3, 100, 0.94]) {
      expect(formatDecimal(delta, 'en', { fractionDigits: 1, signed: true })).toBe(`+${delta.toFixed(1)}`);
    }
    for (const value of [72.4, 86, 0.5, 100.25]) {
      expect(formatDecimal(value, 'en')).toBe(`${value}`);
    }
  });

  it('a value that is not finite gives an empty string (as formatFcfa does), never "NaN" or a made-up 0', () => {
    expect(formatDecimal(Number.NaN, 'en')).toBe('');
    expect(formatDecimal(Number.POSITIVE_INFINITY, 'fr', { fractionDigits: 1 })).toBe('');
  });

  it('goes through the cache: repeated calls build no new formatter', () => {
    formatDecimal(72.4, 'fr');
    formatDecimal(1.5, 'fr', { fractionDigits: 1, signed: true });
    const before = formatterCacheSizes().number;
    for (let index = 0; index < 20; index += 1) {
      formatDecimal(72.4 + index, 'fr');
      formatDecimal(1.5 + index, 'fr', { fractionDigits: 1, signed: true });
    }
    expect(formatterCacheSizes().number).toBe(before);
  });
});

// Epic 33 review (2026-11-30).
describe('formatDecimal without the engine: signs, zero, digit limits', () => {
  it('an unsigned -0 prints "0", never "-0"', () => {
    expect(formatDecimal(-0, 'en')).toBe('0');
    expect(formatDecimal(-0, 'fr', { fractionDigits: 1 })).toBe('0,0');
  });

  it('a negative value that rounds to zero at the digits asked for has no minus sign, signed or not', () => {
    expect(formatDecimal(-0.04, 'en', { fractionDigits: 1 })).toBe('0.0');
    expect(formatDecimal(-0.04, 'en', { fractionDigits: 1, signed: true })).toBe('0.0');
  });

  it('fractionDigits that Intl would reject are clamped to 0 to 10, never a RangeError on a render path', () => {
    expect(formatDecimal(1.5, 'en', { fractionDigits: -1 })).toBe('2');
    expect(formatDecimal(1.25, 'en', { fractionDigits: 2.9 })).toBe('1.25');
    expect(formatDecimal(1.5, 'en', { fractionDigits: 50 })).toBe('1.5000000000');
    expect(formatDecimal(1.5, 'en', { fractionDigits: Number.NaN })).toBe('1.5');
  });

  it('the "+" and the zero sign do not depend on the engine honouring signDisplay (an old Android Hermes may not)', () => {
    const Real = Intl.NumberFormat;
    const spy = vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (locale?: string | string[], options?: Intl.NumberFormatOptions) {
      // An engine that ignores the option: the formatter is built without it.
      const { signDisplay: _ignored, ...rest } = (options ?? {}) as Intl.NumberFormatOptions & { signDisplay?: string };
      void _ignored;
      return new Real(locale, rest);
    } as never);
    try {
      // 3 fraction digits is a key no other test uses, so these formatters are built under the spy.
      expect(formatDecimal(1.5, 'en', { fractionDigits: 3, signed: true })).toBe('+1.500');
      expect(formatDecimal(1.5, 'fr', { fractionDigits: 3, signed: true })).toBe('+1,500');
      expect(formatDecimal(0.0001, 'en', { fractionDigits: 3, signed: true })).toBe('0.000');
      expect(formatDecimal(-0.0001, 'en', { fractionDigits: 3, signed: true })).toBe('0.000');
      expect(formatDecimal(-1.5, 'en', { fractionDigits: 3, signed: true })).toMatch(/^[-\u2212]1\.500$/);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('the formatter caches hold everything the app uses', () => {
  const ISO = '2026-10-12T08:14:00';
  function runEveryPattern() {
    for (const language of ['en', 'fr']) {
      for (const value of [new Date(ISO), ISO, '2026-10-12']) {
        formatLongDate(value, language);
        formatShortDate(value, language, NOON_NOW);
        formatShortDate(value, language, new Date(2030, 0, 1));
        formatWeekdayShortDate(value, language);
        formatMonthYear(value, language);
        formatTime(value, language);
      }
      formatFcfa(25000, language);
    }
  }

  it('after one pass of every pattern, instant and date-only, in both languages, a second pass builds no formatter', () => {
    runEveryPattern();
    const RealDate = Intl.DateTimeFormat;
    const RealNumber = Intl.NumberFormat;
    let built = 0;
    const dateSpy = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (locale?: string | string[], options?: Intl.DateTimeFormatOptions) {
      built += 1;
      return new RealDate(locale, options);
    } as never);
    const numberSpy = vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (locale?: string | string[], options?: Intl.NumberFormatOptions) {
      built += 1;
      return new RealNumber(locale, options);
    } as never);
    try {
      runEveryPattern();
      expect(built).toBe(0);
    } finally {
      dateSpy.mockRestore();
      numberSpy.mockRestore();
    }
  });

  it('the patterns alone take at most half of the date cache, leaving room for the converted call sites (and a language switch)', async () => {
    // A fresh module: this file's other tests have already put dozens of option sets in the shared cache.
    vi.resetModules();
    const fresh = await import('./localeFormat');
    for (const language of ['en', 'fr']) {
      for (const value of [new Date(ISO), ISO, '2026-10-12']) {
        fresh.formatLongDate(value, language);
        fresh.formatShortDate(value, language, NOON_NOW);
        fresh.formatShortDate(value, language, new Date(2030, 0, 1));
        fresh.formatWeekdayShortDate(value, language);
        fresh.formatMonthYear(value, language);
        fresh.formatTime(value, language);
      }
    }
    const patterns = fresh.formatterCacheSizes().date;
    expect(patterns).toBeGreaterThan(0);
    expect(patterns * 2).toBeLessThanOrEqual(fresh.FORMATTER_CACHE_LIMIT);
  });

  it('a cache key tells an undefined option from no option and an object option from another one', () => {
    let built = 0;
    const cache = createFormatterCache<number, Record<string, unknown>>(() => ++built, 8);
    const a = cache.get('en', { style: 'decimal' });
    expect(cache.get('en', { style: 'decimal', currency: undefined })).toBe(a);
    const first = cache.get('en', { nested: { x: 1 } });
    const second = cache.get('en', { nested: { x: 2 } });
    expect(second).not.toBe(first);
    expect(cache.get('en', { nested: { x: 1 } })).toBe(first);
  });
});
