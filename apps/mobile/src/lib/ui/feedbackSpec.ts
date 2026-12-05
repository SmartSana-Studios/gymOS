import type { IconName, IconSize } from '@/constants/icons';
import { motionDurations, motionEasings, PULSE_LIMIT, PULSES } from '@/constants/motion';
import { STATE_ROLE, type StateName } from '@/constants/status-roles';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import type { TypographyName } from '@/constants/typography';
import { pulseKeyframes, pulsePlan } from '@/lib/motion';
import type { ResolvedColors, StatusRole } from '@/lib/themeResolve';

/**
 * Story 32.10 (UX-DR56, UX-DR57, UX-DR74, UX-DR75, UX-DR78, UX-DR79, UX-DR80,
 * UX-DR143, UX-DR144, UX-DR145; DESIGN.md Components "banner", "status-chip",
 * "toast", "notice-card", "skeleton", "empty-state", "error-face"): what the
 * feedback components look like, as data. Each function returns a frozen object
 * the component only draws, cached per resolved colour set (there are two), so
 * a render allocates nothing. Pure: no react-native import, so a test runs it
 * over both themes.
 *
 * The danger-red rule is binding: a recoverable load error, offline, pending
 * and a suspended gym are never red. A banner has three tones (warning, info,
 * neutral) and cannot be danger; the error face is always warning.
 */

// ---------------------------------------------------------------------------
// Tone choice
// ---------------------------------------------------------------------------

export const BANNER_TONES = ['warning', 'info', 'neutral'] as const;
export type BannerTone = (typeof BANNER_TONES)[number];

/** What a banner can be about. Each name is a row of `STATE_ROLE` (the one table that decides the role of every named state), so the tone is data and
 * a state cannot be added here without a role there. */
export const BANNER_STATES = [
  'recoverable_load_error',
  'offline',
  'pending_sync',
  'pending',
  'failed_save',
  'post_sync_denial_notice',
  'offline_verify',
  'suspended_gym',
] as const satisfies readonly StateName[];
export type BannerState = (typeof BANNER_STATES)[number];

/** UX-DR143 to UX-DR146: the tone of a banner for a state. Warning for offline, pending, a failed save and a recoverable load error; info for notices the
 * member acknowledges; neutral for the suspended-gym wording. Never danger. */
export function bannerToneOf(state: BannerState): BannerTone {
  const role = STATE_ROLE[state];
  if (role !== 'warning' && role !== 'info' && role !== 'neutral') throw new Error(`State "${state}" has role "${role}", which a banner cannot show`);
  return role;
}

/** UX-DR80, UX-DR143: the error face is the warning tone, never danger. A recoverable load error is `warning` in `STATE_ROLE`. */
export const ERROR_FACE_ROLE: StatusRole = STATE_ROLE.recoverable_load_error;

// ---------------------------------------------------------------------------
// Banner
// ---------------------------------------------------------------------------

export interface BannerSpec {
  readonly background: string;
  readonly foreground: string;
  readonly radius: number;
  readonly paddingVertical: number;
  readonly paddingHorizontal: number;
  readonly icon: IconName;
  readonly iconSize: IconSize;
  readonly type: TypographyName;
}

/** The glyph a tone carries by default (a banner always has one: colour is never the only cue). The caller may pass another. */
export const BANNER_ICONS: Readonly<Record<BannerTone, IconName>> = Object.freeze({ warning: 'warning', info: 'info', neutral: 'pause' });

const bannerCache = new WeakMap<ResolvedColors, Readonly<Record<BannerTone, BannerSpec>>>();

export function bannerSpec(tone: BannerTone, colors: ResolvedColors): BannerSpec {
  let table = bannerCache.get(colors);
  if (!table) {
    const make = (t: BannerTone): BannerSpec =>
      Object.freeze({
        background: colors.status[t].tint,
        foreground: colors.status[t].text,
        radius: radiusTokens.md,
        paddingVertical: spacingTokens['3'],
        paddingHorizontal: spacingTokens['4'],
        icon: BANNER_ICONS[t],
        iconSize: 'sm',
        type: 'body-small',
      });
    table = Object.freeze({ warning: make('warning'), info: make('info'), neutral: make('neutral') });
    bannerCache.set(colors, table);
  }
  const spec = table[tone];
  if (!spec) throw new Error(`Unknown banner tone "${String(tone)}"`);
  return spec;
}

// ---------------------------------------------------------------------------
// Status chip
// ---------------------------------------------------------------------------

export interface StatusChipSpec {
  readonly background: string;
  readonly foreground: string;
  readonly radius: number;
  readonly paddingVertical: number;
  readonly paddingHorizontal: number;
  readonly gap: number;
  readonly iconSize: IconSize;
  readonly type: TypographyName;
  /** DESIGN: no border. */
  readonly borderWidth: 0;
}

/** A default glyph per role (a chip is always icon plus word); the caller passes the glyph that fits its word. */
export const STATUS_CHIP_ICONS: Readonly<Record<StatusRole, IconName>> = Object.freeze({
  success: 'check-circle',
  warning: 'warning',
  danger: 'x-circle',
  info: 'info',
  action: 'clock',
  neutral: 'info',
});

const chipCache = new WeakMap<ResolvedColors, Readonly<Record<StatusRole, StatusChipSpec>>>();

export function statusChipSpec(role: StatusRole, colors: ResolvedColors): StatusChipSpec {
  let table = chipCache.get(colors);
  if (!table) {
    const make = (r: StatusRole): StatusChipSpec =>
      Object.freeze({
        background: colors.status[r].tint,
        foreground: colors.status[r].text,
        radius: radiusTokens.pill,
        paddingVertical: spacingTokens['1'],
        paddingHorizontal: spacingTokens['3'],
        gap: spacingTokens['1'],
        iconSize: 'sm',
        type: 'label',
        borderWidth: 0,
      } as const);
    table = Object.freeze({
      success: make('success'),
      warning: make('warning'),
      danger: make('danger'),
      info: make('info'),
      action: make('action'),
      neutral: make('neutral'),
    });
    chipCache.set(colors, table);
  }
  const spec = table[role];
  if (!spec) throw new Error(`Unknown status role "${String(role)}"`);
  return spec;
}

// ---------------------------------------------------------------------------
// Toast
// ---------------------------------------------------------------------------

export interface ToastSpec {
  readonly background: string;
  readonly foreground: string;
  readonly radius: number;
  readonly paddingVertical: number;
  readonly paddingHorizontal: number;
  readonly type: TypographyName;
  /** The leading glyph of an error toast: `warning-circle` in `inverse-text`. A toast carries no status colour. */
  readonly errorIcon: IconName;
  readonly iconSize: IconSize;
  /** `duration-base`. */
  readonly enterMs: number;
  /** The exit is a quick fade (`duration-quick`). */
  readonly exitMs: number;
  readonly enterEasing: typeof motionEasings.enter;
  /** How far the toast rises while it enters, in points; under Reduce Motion it only fades. */
  readonly rise: number;
}

export const TOAST_RISE = spacingTokens['4'];

const toastCache = new WeakMap<ResolvedColors, ToastSpec>();

export function toastSpec(colors: ResolvedColors): ToastSpec {
  let spec = toastCache.get(colors);
  if (!spec) {
    spec = Object.freeze({
      background: colors.inverseSurface,
      foreground: colors.inverseText,
      radius: radiusTokens.control,
      paddingVertical: spacingTokens['3'],
      paddingHorizontal: spacingTokens['4'],
      type: 'body',
      errorIcon: 'warning-circle',
      iconSize: 'sm',
      enterMs: motionDurations.base,
      exitMs: motionDurations.quick,
      enterEasing: motionEasings.enter,
      rise: TOAST_RISE,
    } as const);
    toastCache.set(colors, spec);
  }
  return spec;
}

// ---------------------------------------------------------------------------
// Error face and empty state
// ---------------------------------------------------------------------------

export interface ErrorFaceSpec {
  readonly icon: IconName;
  readonly iconSize: IconSize;
  readonly iconColor: string;
  readonly titleType: TypographyName;
  readonly bodyType: TypographyName;
  readonly gap: number;
}

const errorFaceCache = new WeakMap<ResolvedColors, ErrorFaceSpec>();
const infoErrorFaceCache = new WeakMap<ResolvedColors, ErrorFaceSpec>();

/** The tone of an error face: `warning` (a recoverable load error, the default) or, since Story 36.11, `info` for a face that is not an error at all (Pay for session's "See the
 * front desk"). Never danger. */
export type ErrorFaceTone = 'warning' | 'info';

/** UX-DR80: a 32-pt `warning-circle` in `status-warning-text`, a `heading`, one `body` sentence and a secondary "Try again". The `info` tone swaps the glyph for `info` in
 * `status-info-text` and changes nothing else. */
export function errorFaceSpec(colors: ResolvedColors, tone: ErrorFaceTone = 'warning'): ErrorFaceSpec {
  const cache = tone === 'info' ? infoErrorFaceCache : errorFaceCache;
  let spec = cache.get(colors);
  if (!spec) {
    spec = Object.freeze({
      icon: tone === 'info' ? 'info' : 'warning-circle',
      iconSize: 'lg',
      iconColor: colors.status[tone === 'info' ? 'info' : ERROR_FACE_ROLE].text,
      titleType: 'heading',
      bodyType: 'body',
      gap: spacingTokens['3'],
    } as const);
    cache.set(colors, spec);
  }
  return spec;
}

export interface EmptyStateSpec {
  readonly iconSize: IconSize;
  readonly iconColor: string;
  readonly titleType: TypographyName;
  readonly bodyType: TypographyName;
  readonly bodyColor: string;
  /** DESIGN: start-aligned, never centred. */
  readonly alignment: 'start';
  /** `hero-top`: the space above the block, under the safe area. */
  readonly topSpace: number;
  readonly gap: number;
}

const emptyCache = new WeakMap<ResolvedColors, EmptyStateSpec>();

/** UX-DR79: a 48-pt `text-secondary` glyph, a `heading`, one `body` `text-secondary` sentence, top space `hero-top`. */
export function emptyStateSpec(colors: ResolvedColors): EmptyStateSpec {
  let spec = emptyCache.get(colors);
  if (!spec) {
    spec = Object.freeze({
      iconSize: 'xl',
      iconColor: colors.textSecondary,
      titleType: 'heading',
      bodyType: 'body',
      bodyColor: colors.textSecondary,
      alignment: 'start',
      topSpace: spacingTokens['hero-top'],
      gap: spacingTokens['3'],
    } as const);
    emptyCache.set(colors, spec);
  }
  return spec;
}

// ---------------------------------------------------------------------------
// Notice card
// ---------------------------------------------------------------------------

export interface NoticeCardSpec {
  readonly background: string;
  readonly border: string;
  readonly borderWidth: number;
  readonly radius: number;
  readonly padding: number;
  readonly titleType: TypographyName;
  readonly bodyType: TypographyName;
  /** The tone sits in the leading 20-pt glyph only, never in the fill. */
  readonly glyphColor: string;
  readonly glyphSize: IconSize;
  readonly gap: number;
}

const noticeCache = new WeakMap<ResolvedColors, Readonly<Record<BannerTone, NoticeCardSpec>>>();

/** UX-DR75: `surface` with a `border`, radius `lg`, padding 16, a `subheading` title, a `body` text, one tertiary action; never raised (no shadow, no elevation). */
export function noticeCardSpec(tone: BannerTone, colors: ResolvedColors): NoticeCardSpec {
  let table = noticeCache.get(colors);
  if (!table) {
    const make = (t: BannerTone): NoticeCardSpec =>
      Object.freeze({
        background: colors.surface,
        border: colors.border,
        borderWidth: 1,
        radius: radiusTokens.lg,
        padding: spacingTokens['4'],
        titleType: 'subheading',
        bodyType: 'body',
        glyphColor: colors.status[t].text,
        glyphSize: 'sm',
        gap: spacingTokens['3'],
      } as const);
    table = Object.freeze({ warning: make('warning'), info: make('info'), neutral: make('neutral') });
    noticeCache.set(colors, table);
  }
  const spec = table[tone];
  if (!spec) throw new Error(`Unknown notice tone "${String(tone)}"`);
  return spec;
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

export const SKELETON_SHAPES = ['line', 'block'] as const;
export type SkeletonShape = (typeof SKELETON_SHAPES)[number];
export const SKELETON_PARENTS = ['background', 'surface'] as const;
export type SkeletonParent = (typeof SKELETON_PARENTS)[number];

export interface SkeletonSpec {
  readonly background: string;
  readonly radius: number;
}

const skeletonCache = new WeakMap<ResolvedColors, Readonly<Record<SkeletonParent, Readonly<Record<SkeletonShape, SkeletonSpec>>>>>();

/** UX-DR78: `surface`, or `surface-raised` inside a `surface` parent so the block still shows; radius `sm` for a text line, `lg` for a block. */
export function skeletonSpec(shape: SkeletonShape, parent: SkeletonParent, colors: ResolvedColors): SkeletonSpec {
  let table = skeletonCache.get(colors);
  if (!table) {
    const make = (p: SkeletonParent, s: SkeletonShape): SkeletonSpec =>
      Object.freeze({ background: p === 'surface' ? colors.surfaceRaised : colors.surface, radius: s === 'line' ? radiusTokens.sm : radiusTokens.lg });
    table = Object.freeze({
      background: Object.freeze({ line: make('background', 'line'), block: make('background', 'block') }),
      surface: Object.freeze({ line: make('surface', 'line'), block: make('surface', 'block') }),
    });
    skeletonCache.set(colors, table);
  }
  const spec = table[parent]?.[shape];
  if (!spec) throw new Error(`Unknown skeleton parent or shape "${String(parent)}" "${String(shape)}"`);
  return spec;
}

/** UX-DR78 and the pulse limit (WCAG 2.2.2): opacity 1 down to 0.5 and back over a full 1200 ms cycle, for at most three cycles or 5 s, whichever is
 * first, then it holds at full opacity. A full cycle is never under `MIN_PULSE_CYCLE_MS`, so nothing flashes more than once a second. */
export const SKELETON_PLAN = Object.freeze({
  ...pulsePlan(PULSE_LIMIT, PULSES.skeleton.cycleMs),
  low: PULSES.skeleton.low,
});

/** The `interpolate` arguments of the group's one animated value, which runs 0 to `SKELETON_PLAN.cycles`. `clamp` is the stated state of a load that outlasts
 * the pulses (Story 34.6, Epic 32 closure item 2): the value can never leave the range, so the blocks hold at the last keyframe, full opacity. */
export const SKELETON_KEYFRAMES = Object.freeze({ ...pulseKeyframes(SKELETON_PLAN.cycles, SKELETON_PLAN.low), extrapolate: 'clamp' as const });
