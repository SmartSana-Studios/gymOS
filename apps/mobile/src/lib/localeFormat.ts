/**
 * Story 33.1 (FR-264, UX-DR171, UX-DR172): the one place the mobile app turns a date, a time, a number or a price into text for English or French.
 * Screens import a pattern from here instead of calling `toLocale*String` or `Intl.*` themselves (`localeFormat.source.test.ts` fails on a new raw call).
 *
 * Two rules shape the file:
 *  - Each pattern is ONE formatter call per locale, never a string join, never an ordinal suffix, never "12/10".
 *  - A formatter is expensive to build on Hermes (the reference phone is an Android 7.0 handset with about 2 GB), so one `Intl.DateTimeFormat` or
 *    `Intl.NumberFormat` is built per (locale, options) pair and kept in a small module-level cache. A render path never constructs one.
 *
 * The week starts on Monday in every locale (the server counts Monday to Sunday; `lib/calendarGrid.ts` names its header from a fixed Monday). This
 * file never asks the platform which day a locale starts its week on.
 */

/** The shape of `i18n.t` the relative-day pattern needs. */
export type LocaleTranslate = (key: string, options?: Record<string, unknown>) => string;

/** A `YYYY-MM-DD` string is a calendar day with no zone; a `Date` or a number is an instant; any other string is an instant (ISO timestamp). */
export type DateInput = Date | number | string;

/** The tag every format uses: French is `fr-FR`, anything else (English) is `en-GB`. */
export function intlLocale(language: string): string {
  return language === 'fr' ? 'fr-FR' : 'en-GB';
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The formatter cache
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** The date cache holds every (locale, options) pair the app uses: the patterns of both languages and their UTC variants for date-only values, and the
 * converted call sites, which together pass about 35 once a member has switched language in a session. The bound sits well above that, so steady use never
 * evicts and rebuilds a formatter on a render path (Epic 33 review); it only guards against a caller feeding the cache unbounded option sets. */
export const FORMATTER_CACHE_LIMIT = 64;

function optionsKey(options: object): string {
  const record = options as Record<string, unknown>;
  return Object.keys(record)
    .sort()
    .filter((name) => record[name] !== undefined)
    .map((name) => {
      const value = record[name];
      // An option value is a primitive in every call the app makes; an object would otherwise print as "[object Object]" and two different ones would share a key.
      return `${name}=${typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value)}`;
    })
    .join('&');
}

export interface FormatterCache<T, O extends object> {
  get(locale: string, options: O): T;
  readonly size: number;
}

/** A tiny least-recently-used map from (locale, options) to a built formatter. `make` runs only on a miss. */
export function createFormatterCache<T, O extends object>(make: (locale: string, options: O) => T, limit: number = FORMATTER_CACHE_LIMIT): FormatterCache<T, O> {
  const entries = new Map<string, T>();
  return {
    get(locale, options) {
      const key = `${locale}|${optionsKey(options)}`;
      const hit = entries.get(key);
      if (hit !== undefined) {
        entries.delete(key);
        entries.set(key, hit);
        return hit;
      }
      const built = make(locale, options);
      entries.set(key, built);
      if (entries.size > limit) {
        const oldest = entries.keys().next().value;
        if (oldest !== undefined) entries.delete(oldest);
      }
      return built;
    },
    get size() {
      return entries.size;
    },
  };
}

// `Intl` is read at call time (not captured at import) so a test can count constructions.
const dateFormatters = createFormatterCache<Intl.DateTimeFormat, Intl.DateTimeFormatOptions>((locale, options) => new Intl.DateTimeFormat(locale, options));
const numberFormatters = createFormatterCache<Intl.NumberFormat, Intl.NumberFormatOptions>((locale, options) => new Intl.NumberFormat(locale, options));

/** How many formatters are held (for the cache tests). */
export function formatterCacheSizes(): { date: number; number: number } {
  return { date: dateFormatters.size, number: numberFormatters.size };
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The call-site wrappers: the legacy `toLocale*String(tag, options)` calls, with the same tag and options
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** What `Date.prototype.toLocale*String` returns for a date that is not a date. A screen that printed it before still prints it. */
const INVALID_DATE_TEXT = 'Invalid Date';

/**
 * `new Date(value).toLocaleDateString(locale, options)` (and its time and date-time siblings) through the cache. `locale` is the tag the caller
 * passed before (`'en'` or `'fr'` from a screen, `intlLocale(language)` from a library file); `options` are the ones it passed before.
 */
export function formatWithLocale(value: DateInput, locale: string, options: Intl.DateTimeFormatOptions): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return INVALID_DATE_TEXT;
  return dateFormatters.get(locale, options).format(date);
}

/** `Intl.NumberFormat(locale, options).format(value)` through the cache. */
export function formatNumberWithLocale(value: number, locale: string, options: Intl.NumberFormatOptions): string {
  return numberFormatters.get(locale, options).format(value);
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The date and time patterns (EXPERIENCE "Date and time patterns")
// ---------------------------------------------------------------------------------------------------------------------------------------------

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

interface ResolvedDate {
  date: Date;
  /** The input was a `YYYY-MM-DD` string: the date is that calendar day in UTC and is formatted in UTC so no zone shifts it. */
  dateOnly: boolean;
}

function resolve(value: DateInput): ResolvedDate | null {
  if (typeof value === 'string') {
    const match = DATE_ONLY.exec(value);
    if (match) return { date: new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))), dateOnly: true };
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : { date, dateOnly: false };
}

/** One formatter call for the pattern; a date-only input is formatted in UTC. Empty text for a value that is not a date. */
function pattern(value: DateInput, language: string, options: Intl.DateTimeFormatOptions): string {
  const resolved = resolve(value);
  if (!resolved) return '';
  return dateFormatters.get(intlLocale(language), resolved.dateOnly ? { ...options, timeZone: 'UTC' } : options).format(resolved.date);
}

/** The month as the patterns spell it: English abbreviates ("Oct"), French spells it out ("octobre"; its short form ends in a full stop). */
function monthStyle(language: string): 'long' | 'short' {
  return language === 'fr' ? 'long' : 'short';
}

/** "Monday 12 October 2026" / "lundi 12 octobre 2026". The comma some ICU versions put after the English weekday is removed so every version prints the same. */
export function formatLongDate(value: DateInput, language: string): string {
  const text = pattern(value, language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return text.replace(',', '');
}

/** "12 Oct" / "12 octobre", plus the year ("12 Oct 2025") when the date is not in the current year. `now` defaults to the clock. */
export function formatShortDate(value: DateInput, language: string, now: Date = new Date()): string {
  const resolved = resolve(value);
  if (!resolved) return '';
  const year = resolved.dateOnly ? resolved.date.getUTCFullYear() : resolved.date.getFullYear();
  const showYear = year !== now.getFullYear();
  return pattern(value, language, showYear ? { day: 'numeric', month: monthStyle(language), year: 'numeric' } : { day: 'numeric', month: monthStyle(language) });
}

/** "Mon" / "lun.": the short weekday of a day, the name above a day-strip cell. */
export function formatWeekdayShort(value: DateInput, language: string): string {
  return pattern(value, language, { weekday: 'short' });
}

/** "Mon 12 Oct" / "lun. 12 octobre". */
export function formatWeekdayShortDate(value: DateInput, language: string): string {
  return pattern(value, language, { weekday: 'short', day: 'numeric', month: monthStyle(language) });
}

/** "October 2026" / "octobre 2026". */
export function formatMonthYear(value: DateInput, language: string): string {
  return pattern(value, language, { month: 'long', year: 'numeric' });
}

/**
 * The time of day of an instant on this phone: English 12-hour "8:14 AM", French 24-hour "08:14". English uses the `en-US` tag here because `en-GB`
 * prints "8:14 am". A date-only string has no time of day; it is read as the instant it parses to.
 */
export function formatTime(value: DateInput, language: string): string {
  const resolved = resolve(value);
  if (!resolved) return '';
  const english = language !== 'fr';
  return dateFormatters.get(english ? 'en-US' : 'fr-FR', english ? { hour: 'numeric', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit' }).format(resolved.date);
}

function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/**
 * "Today" / "Yesterday" (words from `common.dateToday` and `common.dateYesterday`), otherwise the short date. The day is the calendar day on this
 * phone for an instant, and the named day for a date-only string.
 */
export function formatRelativeDay(value: DateInput, language: string, t: LocaleTranslate, now: Date = new Date()): string {
  const resolved = resolve(value);
  if (!resolved) return '';
  const valueKey = resolved.dateOnly
    ? `${resolved.date.getUTCFullYear()}-${resolved.date.getUTCMonth()}-${resolved.date.getUTCDate()}`
    : localDayKey(resolved.date);
  if (valueKey === localDayKey(now)) return t('common.dateToday');
  if (valueKey === localDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return t('common.dateYesterday');
  return formatShortDate(value, language, now);
}

/** "4:59": whole minutes, a colon and two-digit seconds. Plain arithmetic; a negative or non-finite input shows "0:00". */
export function formatCountdown(totalSeconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const seconds = total % 60;
  return `${Math.floor(total / 60)}:${seconds < 10 ? '0' : ''}${seconds}`;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------------------------------------------------------------------------

/**
 * The digits of a whole amount, grouped for the language ("25,000" in English, "25 000" in French with the narrow no-break space `Intl` emits). No
 * currency and no fraction. A value that is not a number reads as 0. `lib/spoken.ts` uses this for the spoken amount.
 */
export function formatAmountDigits(amount: number, language: string): string {
  const whole = Number.isFinite(amount) ? Math.round(amount) || 0 : 0;
  return formatNumberWithLocale(whole, intlLocale(language), { maximumFractionDigits: 0, useGrouping: true });
}

/** U+00A0, so an amount never splits from its currency across two lines. */
const NO_BREAK_SPACE = '\u00A0';

/** "25,000 FCFA" / "25 000 FCFA": an integer with no decimals, a no-break space, then "FCFA". A negative amount keeps its sign; a non-finite one is empty. */
export function formatFcfa(amount: number, language: string): string {
  if (!Number.isFinite(amount)) return '';
  return `${formatAmountDigits(amount, language)}${NO_BREAK_SPACE}FCFA`;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Measurements (Story 33.2)
// ---------------------------------------------------------------------------------------------------------------------------------------------

export interface FormatDecimalOptions {
  /** Exactly this many fraction digits ("86,0" for 1), from 0 to 10 (anything else is clamped, so `Intl` can never throw a RangeError on a render path). When
   * absent: as many as the value has, up to 10, none forced ("72,4", "86"). */
  fractionDigits?: number;
  /** A "+" before a positive value and the language's minus sign before a negative one (whatever the platform's ICU prints); zero, and a value that rounds to zero, has no sign. */
  signed?: boolean;
}

const MAX_FRACTION_DIGITS = 10;

/** True when a formatted number has no digit but 0: the value is zero, or rounds to zero at the digits asked for. */
function readsAsZero(text: string): boolean {
  return !/[1-9]/.test(text);
}

/**
 * A measurement or a delta with the language's decimal separator: "72.4" / "72,4". No grouping. The unit is not part of the text: the caller adds a
 * plain space and the Latin unit ("kg", "cm"). A value that is not finite gives an empty string, as `formatFcfa` does.
 *
 * The sign is decided here, not by the engine's `signDisplay` option: Hermes on an old Android phone may not honour it, and then a gain would lose its "+" and
 * a loss that rounds to zero would print "-0.0". The magnitude is formatted on its own; zero (and -0) read with no sign; a gain gets "+" when `signed`; a
 * loss takes the engine's own negative form, so the minus sign is the platform's.
 */
export function formatDecimal(value: number, language: string, options: FormatDecimalOptions = {}): string {
  if (!Number.isFinite(value)) return '';
  const { fractionDigits, signed = false } = options;
  const locale = intlLocale(language);
  const digits: Intl.NumberFormatOptions =
    fractionDigits === undefined || !Number.isFinite(fractionDigits)
      ? { maximumFractionDigits: MAX_FRACTION_DIGITS }
      : (() => {
          const count = Math.min(MAX_FRACTION_DIGITS, Math.max(0, Math.trunc(fractionDigits)));
          return { minimumFractionDigits: count, maximumFractionDigits: count };
        })();
  const base: Intl.NumberFormatOptions = { ...digits, useGrouping: false };
  const magnitude = formatNumberWithLocale(Math.abs(value), locale, base);
  if (readsAsZero(magnitude)) return magnitude;
  if (value > 0) return signed ? `+${magnitude}` : magnitude;
  return formatNumberWithLocale(value, locale, base);
}
