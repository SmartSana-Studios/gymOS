import type { IconSize } from '@/constants/icons';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import type { TypographyName } from '@/constants/typography';
import type { ResolvedColors } from '@/lib/themeResolve';

/**
 * Story 32.11 (UX-DR40, UX-DR41, UX-DR42, UX-DR64, UX-DR81, UX-DR185; DESIGN.md
 * Components "list-row", "section-header", "stat-numeral", "avatar",
 * "back-control", "Divided list row", "Stat numeral", "Gym logos"): what the
 * structure components look like, as data. Each function returns a frozen object
 * the component only draws, cached per resolved colour set (there are two), so a
 * list of a hundred rows shares the same style objects and a render allocates
 * nothing. Pure: no react-native import, so a test runs it over both themes.
 *
 * Layout uses start and end only. The glyphs are drawn as they are.
 */

// ---------------------------------------------------------------------------
// List row
// ---------------------------------------------------------------------------

export interface ListRowSpec {
  readonly minHeight: number;
  /** The row's own inset at the start edge: the divider begins where the content begins, so it is not full width. */
  readonly insetStart: number;
  readonly insetEnd: number;
  readonly paddingVertical: number;
  readonly gap: number;
  readonly divider: string;
  readonly background: string;
  readonly pressedBackground: string;
  /** A row inside a card presses to `surface-raised` (the card itself is `surface`). */
  readonly cardPressedBackground: string;
  /** Story 36.2: the title colour of a disabled row (`text-tertiary`; the meta stays `text-secondary`, it may be the reason). */
  readonly disabledTitle: string;
  readonly icon: IconSize;
  readonly titleType: TypographyName;
  readonly metaType: TypographyName;
  readonly valueType: TypographyName;
  /** Story 36.8: the `detail` variant's label (`body-small`, `text-secondary`) and value (`body-strong`). */
  readonly detailLabelType: TypographyName;
  readonly detailValueType: TypographyName;
  readonly caret: IconSize;
}

const rowCache = new WeakMap<ResolvedColors, ListRowSpec>();

/** UX-DR40: minimum height 56, content inset by `screen-margin`, a `border` divider starting at the content edge, a 24-pt icon only where the caller passes
 * one, `body-strong` title, `body-small` meta in `text-secondary`, pressed `surface`. No box, no icon chip. */
export function listRowSpec(colors: ResolvedColors): ListRowSpec {
  let spec = rowCache.get(colors);
  if (!spec) {
    spec = Object.freeze({
      minHeight: spacingTokens['row-min-height'],
      insetStart: spacingTokens['screen-margin'],
      insetEnd: spacingTokens['screen-margin'],
      paddingVertical: spacingTokens['3'],
      gap: spacingTokens['3'],
      divider: colors.border,
      background: colors.background,
      pressedBackground: colors.surface,
      cardPressedBackground: colors.surfaceRaised,
      disabledTitle: colors.textTertiary,
      icon: 'md',
      titleType: 'body-strong',
      metaType: 'body-small',
      valueType: 'body',
      detailLabelType: 'body-small',
      detailValueType: 'body-strong',
      caret: 'sm',
    } as const);
    rowCache.set(colors, spec);
  }
  return spec;
}

const raisedRowCache = new WeakMap<ResolvedColors, ListRowSpec>();

/**
 * Epic 37 review: the same row for a surface that is already inset and raised (the body of a `BottomSheet`: `surface-raised`, padded by `screen-margin` on both sides). The row draws
 * no ground of its own (transparent), takes no side inset (the host's padding is the only one, so a search field above and the rows below share an edge), and its pressed fill is
 * `surface`, the next tone of the same family. Everything else (height, divider, types) is `listRowSpec`'s, so the two never drift. Additive: `listRowSpec` is unchanged.
 */
export function listRowOnRaisedSpec(colors: ResolvedColors): ListRowSpec {
  let spec = raisedRowCache.get(colors);
  if (!spec) {
    spec = Object.freeze({ ...listRowSpec(colors), insetStart: 0, insetEnd: 0, background: 'transparent', pressedBackground: colors.surface });
    raisedRowCache.set(colors, spec);
  }
  return spec;
}

// ---------------------------------------------------------------------------
// Section header
// ---------------------------------------------------------------------------

export const SECTION_HEADER = Object.freeze({
  paddingTop: spacingTokens['section-gap'],
  paddingBottom: spacingTokens['2'],
  paddingHorizontal: spacingTokens['screen-margin'],
  type: 'label' as TypographyName,
});

/**
 * UX-DR41, UX-DR23: whether a `label` caption (a section header, a stat caption) is set in capitals. English does it through the `label` style; French renders
 * the catalogue text as written (the spine says sentence case is "not forced" for French, `[ASSUMPTION]` the owner confirms on a device), and Arabic is
 * sentence case. Anything unknown counts as not English.
 */
export function uppercaseLabels(language: string | null | undefined): boolean {
  return typeof language === 'string' && /^en(?:[-_]|$)/i.test(language);
}

// ---------------------------------------------------------------------------
// Stat numeral
// ---------------------------------------------------------------------------

export interface StatContent {
  /** What is drawn in the numeral style (or in `heading` for a name). */
  readonly text: string;
  /** The one spoken sentence for the whole element: the value (its spoken form when the caller gives one), then the caption. */
  readonly label: string;
}

/**
 * UX-DR42: a stat that has no value is not drawn at all (a missing figure is not "0"). `0` is a value; `null`, `undefined`, an empty or blank string and `NaN`
 * are not. `spoken` is the figure's spoken form from `lib/spoken.ts` ("12 weeks in a row"); without it the digits are read as they are.
 */
export function statContent(value: string | number | null | undefined, caption: string, spoken?: string): StatContent | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && !Number.isFinite(value)) return null;
  const text = String(value).trim();
  if (text === '') return null;
  const said = spoken !== undefined && spoken.trim() !== '' ? spoken.trim() : text;
  return Object.freeze({ text, label: caption.trim() === '' ? said : `${said}, ${caption.trim()}` });
}

export const STAT_NUMERAL = Object.freeze({
  numeralType: 'stat-numeral' as TypographyName,
  nameType: 'heading' as TypographyName,
  captionType: 'label' as TypographyName,
  captionGap: spacingTokens['1'],
});

// ---------------------------------------------------------------------------
// Avatar
// ---------------------------------------------------------------------------

export const AVATAR_SIZES = [36, 72, 96] as const;
export type AvatarSize = (typeof AVATAR_SIZES)[number];

export interface AvatarSpec {
  readonly size: AvatarSize;
  readonly radius: number;
  readonly background: string;
  readonly border: string;
  readonly letterType: TypographyName;
  /** Cap on the letter's font scale so a 36-pt circle never overflows at 200%: the line height of `heading` is 28. */
  readonly letterMaxScale: number;
  readonly letterColor: string;
  readonly silhouette: IconSize;
  readonly silhouetteColor: string;
  /** The whole circle as one frozen style object, shared by every avatar of this size and colour set. */
  readonly circle: Readonly<{ width: number; height: number; borderRadius: number; backgroundColor: string; borderColor: string; borderWidth: number; alignItems: 'center'; justifyContent: 'center'; overflow: 'hidden' }>;
  readonly letterStyle: Readonly<{ color: string }>;
}

const AVATAR_SILHOUETTE: Readonly<Record<AvatarSize, IconSize>> = Object.freeze({ 36: 'md', 72: 'lg', 96: 'xl' });
const AVATAR_LETTER_SCALE: Readonly<Record<AvatarSize, number>> = Object.freeze({ 36: 1.1, 72: 1.3, 96: 1.3 });

const avatarCache = new WeakMap<ResolvedColors, Readonly<Record<AvatarSize, AvatarSpec>>>();

/** UX-DR64: a circle in 36 (Home header), 72 (Profile) or 96 (onboarding) on `surface-raised` with a `border` hairline; the letter is `heading` in `text-primary`,
 * the silhouette `text-secondary`. The gym accent is never used here. */
export function avatarSpec(size: AvatarSize, colors: ResolvedColors): AvatarSpec {
  let table = avatarCache.get(colors);
  if (!table) {
    const make = (s: AvatarSize): AvatarSpec =>
      Object.freeze({
        size: s,
        radius: s / 2,
        background: colors.surfaceRaised,
        border: colors.border,
        letterType: 'heading',
        letterMaxScale: AVATAR_LETTER_SCALE[s],
        letterColor: colors.textPrimary,
        silhouette: AVATAR_SILHOUETTE[s],
        silhouetteColor: colors.textSecondary,
        circle: Object.freeze({
          width: s,
          height: s,
          borderRadius: s / 2,
          backgroundColor: colors.surfaceRaised,
          borderColor: colors.border,
          borderWidth: 1,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        } as const),
        letterStyle: Object.freeze({ color: colors.textPrimary }),
      } as const);
    table = Object.freeze({ 36: make(36), 72: make(72), 96: make(96) });
    avatarCache.set(colors, table);
  }
  const spec = table[size];
  if (!spec) throw new Error(`Unknown avatar size "${String(size)}"; use 36, 72 or 96`);
  return spec;
}

// ---------------------------------------------------------------------------
// Gym logo
// ---------------------------------------------------------------------------

export interface GymLogoSpec {
  readonly background: string;
  readonly radius: number;
  /** `contain`: the logo is never cropped. */
  readonly contentFit: 'contain';
}

const logoCache = new WeakMap<ResolvedColors, GymLogoSpec>();

/** UX-DR185: unclipped on `surface-raised` with radius `sm`, never recoloured (there is no tint field). */
export function gymLogoSpec(colors: ResolvedColors): GymLogoSpec {
  let spec = logoCache.get(colors);
  if (!spec) {
    spec = Object.freeze({ background: colors.surfaceRaised, radius: radiusTokens.sm, contentFit: 'contain' } as const);
    logoCache.set(colors, spec);
  }
  return spec;
}

/**
 * UX-DR185: the address the logo is drawn from, or null when nothing is drawn (no logo, a blank address, or `failedUri` is the address that already failed to
 * load). A failure belongs to an address, so a different gym's logo after a switch is tried afresh and nothing of the previous gym remains.
 */
export function logoSource(uri: string | null | undefined, failedUri: string | null): string | null {
  const trimmed = typeof uri === 'string' ? uri.trim() : '';
  if (trimmed === '' || trimmed === failedUri) return null;
  return trimmed;
}

// ---------------------------------------------------------------------------
// Back and close control
// ---------------------------------------------------------------------------

export const BACK_CONTROL_KINDS = ['back', 'close'] as const;
export type BackControlKind = (typeof BACK_CONTROL_KINDS)[number];

export interface BackControlSpec {
  readonly icon: 'arrow-left' | 'x';
  readonly iconSize: IconSize;
  /** The `common` catalogue key of its label. */
  readonly labelKey: 'common.back' | 'common.close';
  /** Which end of the title row it belongs at: back at the start, close at the end. */
  readonly end: 'start' | 'end';
  /** The hit area, a square, per platform. */
  readonly hit: number;
}

const BACK_CONTROL: Readonly<Record<BackControlKind, Omit<BackControlSpec, 'hit'>>> = Object.freeze({
  back: Object.freeze({ icon: 'arrow-left', iconSize: 'md', labelKey: 'common.back', end: 'start' } as const),
  close: Object.freeze({ icon: 'x', iconSize: 'md', labelKey: 'common.close', end: 'end' } as const),
});

const backCache = new Map<string, BackControlSpec>();

/** UX-DR81: 44 by 44 (48 on Android), a 24-pt glyph in `text-primary` (the Icon default), `arrow-left` for back and `x` for close, drawn as they are. */
export function backControlSpec(kind: BackControlKind, platform: string): BackControlSpec {
  const base = BACK_CONTROL[kind];
  if (!base) throw new Error(`Unknown back control kind "${String(kind)}"`);
  const hit = platform === 'android' ? spacingTokens['touch-min-android'] : spacingTokens['touch-min'];
  const key = `${kind}:${hit}`;
  let spec = backCache.get(key);
  if (!spec) {
    spec = Object.freeze({ ...base, hit });
    backCache.set(key, spec);
  }
  return spec;
}
