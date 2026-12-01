import type { IconName } from '@/constants/icons';
import { spacingTokens } from '@/constants/tokens';
import type { TypographyName } from '@/constants/typography';
import type { ResolvedColors } from '@/lib/themeResolve';

/**
 * Story 34.6 (UX-DR63, UX-DR67, UX-DR68; DESIGN.md "occupancy-meter", "session-chip", "loyalty-progress"): what the three small parts of Home's stack look
 * like, as data. Each function returns a frozen object the component only draws, cached per resolved colour set (there are two), so a render allocates
 * nothing. Pure: no react-native import, so a test runs it over both themes.
 *
 * Colour rules the tests pin: the occupancy meter has no accent and no traffic-light colour (it is information, not status or progress); the session chip
 * is status-neutral (paid), status-success (free) or `surface` with `text-secondary` (dormant); the loyalty bar is the gym accent, which the caller passes.
 */

// ---------------------------------------------------------------------------
// Occupancy meter
// ---------------------------------------------------------------------------

export interface OccupancyMeterSpec {
  readonly segmentWidth: number;
  readonly segmentHeight: number;
  readonly segmentRadius: number;
  readonly gap: number;
  /** Between the segments and the word. */
  readonly wordGap: number;
  /** A filled segment: a neutral text colour, never the accent and never a status colour. */
  readonly filled: string;
  /** An empty segment. */
  readonly empty: string;
  /** The word beside the meter. */
  readonly wordType: TypographyName;
  readonly wordColor: string;
}

const meterCache = new WeakMap<ResolvedColors, OccupancyMeterSpec>();

export function occupancyMeterSpec(colors: ResolvedColors): OccupancyMeterSpec {
  let spec = meterCache.get(colors);
  if (!spec) {
    spec = Object.freeze({
      segmentWidth: spacingTokens['5'],
      segmentHeight: spacingTokens['2'],
      segmentRadius: spacingTokens['1'],
      gap: spacingTokens['1'],
      wordGap: spacingTokens['3'],
      filled: colors.textSecondary,
      empty: colors.border,
      wordType: 'body',
      wordColor: colors.textPrimary,
    } as const);
    meterCache.set(colors, spec);
  }
  return spec;
}

// ---------------------------------------------------------------------------
// Session chip
// ---------------------------------------------------------------------------

export const SESSION_CHIP_KINDS = ['paid', 'free', 'dormant'] as const;
export type SessionChipKind = (typeof SESSION_CHIP_KINDS)[number];

export interface SessionChipSpec {
  readonly background: string;
  readonly foreground: string;
  readonly glyph: IconName;
  readonly minHeight: number;
  readonly radius: number;
  readonly paddingHorizontal: number;
  readonly gap: number;
  readonly type: TypographyName;
}

const chipCache = new WeakMap<ResolvedColors, Readonly<Record<SessionChipKind, SessionChipSpec>>>();

/** UX-DR67: a 36-high pill in `body-small-strong`, always glyph plus word. Paid is a `ticket` on `status-neutral`; free is a `gift` on `status-success`; a free
 * session that cannot be used on the current plan is dormant: a `gift` on `surface` with `text-secondary`. */
export function sessionChipSpec(kind: SessionChipKind, colors: ResolvedColors): SessionChipSpec {
  let table = chipCache.get(colors);
  if (!table) {
    const make = (background: string, foreground: string, glyph: IconName): SessionChipSpec =>
      Object.freeze({
        background,
        foreground,
        glyph,
        minHeight: spacingTokens['chip-height'],
        radius: 9999,
        paddingHorizontal: spacingTokens['3'],
        gap: spacingTokens['1'],
        type: 'body-small-strong',
      } as const);
    table = Object.freeze({
      paid: make(colors.status.neutral.tint, colors.status.neutral.text, 'ticket'),
      free: make(colors.status.success.tint, colors.status.success.text, 'gift'),
      dormant: make(colors.surface, colors.textSecondary, 'gift'),
    });
    chipCache.set(colors, table);
  }
  const spec = table[kind];
  if (!spec) throw new Error(`Unknown session chip kind "${String(kind)}"`);
  return spec;
}

// ---------------------------------------------------------------------------
// Loyalty progress
// ---------------------------------------------------------------------------

export interface LoyaltyProgressSpec {
  readonly segmentHeight: number;
  readonly gap: number;
  readonly radius: number;
  /** The unfilled part of the segments or of the bar. */
  readonly track: string;
  /** The "n / N" numeral: `stat-numeral`. */
  readonly numeralType: TypographyName;
  readonly captionType: TypographyName;
  readonly captionColor: string;
  readonly blockGap: number;
}

const loyaltyCache = new WeakMap<ResolvedColors, LoyaltyProgressSpec>();

/** UX-DR68: N segments of height 8 with a 4 gap (a continuous bar of the same height above 12), the filled part in the gym accent, which the caller passes. */
export function loyaltyProgressSpec(colors: ResolvedColors): LoyaltyProgressSpec {
  let spec = loyaltyCache.get(colors);
  if (!spec) {
    spec = Object.freeze({
      segmentHeight: 8,
      gap: spacingTokens['1'],
      radius: spacingTokens['1'],
      track: colors.border,
      numeralType: 'stat-numeral',
      captionType: 'body-small',
      captionColor: colors.textSecondary,
      blockGap: spacingTokens['2'],
    } as const);
    loyaltyCache.set(colors, spec);
  }
  return spec;
}
