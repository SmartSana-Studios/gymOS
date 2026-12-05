import { describe, expect, it } from 'vitest';

import { ICON_NAMES, ICON_SIZES } from '@/constants/icons';
import { MIN_PULSE_CYCLE_MS, motionDurations, PULSE_LIMIT } from '@/constants/motion';
import { DANGER_STATES, NEVER_DANGER_STATES, STATE_ROLE } from '@/constants/status-roles';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, STATUS_ROLES, type ResolvedColors, type Scheme } from '@/lib/themeResolve';
import {
  BANNER_ICONS,
  BANNER_STATES,
  BANNER_TONES,
  bannerSpec,
  bannerToneOf,
  emptyStateSpec,
  ERROR_FACE_ROLE,
  errorFaceSpec,
  noticeCardSpec,
  SKELETON_KEYFRAMES,
  SKELETON_PLAN,
  skeletonSpec,
  STATUS_CHIP_ICONS,
  statusChipSpec,
  toastSpec,
  type BannerState,
} from './feedbackSpec';

// Story 32.10 AC 1 to 4: the look of every feedback component is a pure spec, proven over both themes. The danger-red rule (D1) is the test that matters
// most: a recoverable load error, offline, pending and a suspended gym are never red.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];
const GROUNDS = (c: ResolvedColors) => [c.background, c.surface, c.surfaceRaised];

function* everyScheme() {
  for (const scheme of SCHEMES) yield [scheme, resolveColors(scheme)] as const;
}

describe('tone choice per kind (D1, UX-DR143 to UX-DR146)', () => {
  it('a banner has three tones and none is danger', () => {
    expect([...BANNER_TONES]).toEqual(['warning', 'info', 'neutral']);
    expect((BANNER_TONES as readonly string[]).includes('danger')).toBe(false);
  });

  it('offline, pending, a failed save and a recoverable load error are warning', () => {
    for (const state of ['recoverable_load_error', 'offline', 'pending_sync', 'pending', 'failed_save'] as const) {
      expect(bannerToneOf(state), state).toBe('warning');
    }
  });

  it('notices the member acknowledges are info, and a suspended gym is neutral', () => {
    expect(bannerToneOf('post_sync_denial_notice')).toBe('info');
    expect(bannerToneOf('offline_verify')).toBe('info');
    expect(bannerToneOf('suspended_gym')).toBe('neutral');
  });

  it('every banner state has a banner tone, comes from the one role table, and none is a danger state', () => {
    for (const state of BANNER_STATES) {
      expect(BANNER_TONES, state).toContain(bannerToneOf(state));
      expect(bannerToneOf(state), state).toBe(STATE_ROLE[state]);
      expect((DANGER_STATES as readonly string[]).includes(state), state).toBe(false);
    }
  });

  it('every state the red rule says is never red that a banner can show is not danger', () => {
    for (const state of NEVER_DANGER_STATES) {
      if ((BANNER_STATES as readonly string[]).includes(state)) expect(bannerToneOf(state as BannerState), state).not.toBe('danger');
    }
  });

  it('a state with a role a banner cannot show is refused', () => {
    expect(() => bannerToneOf('expired' as unknown as BannerState)).toThrow(/cannot show/);
    expect(() => bannerToneOf('processing' as unknown as BannerState)).toThrow(/cannot show/);
  });

  it('the error face is the warning role, taken from the recoverable-load-error row', () => {
    expect(ERROR_FACE_ROLE).toBe('warning');
    expect(ERROR_FACE_ROLE).toBe(STATE_ROLE.recoverable_load_error);
  });
});

describe('banner (AC 1)', () => {
  it.each(BANNER_TONES)('%s: tint background, tone text colour, radius md, padding 12 by 16, a 20-pt glyph, body-small, in both themes', (tone) => {
    for (const [scheme, colors] of everyScheme()) {
      const spec = bannerSpec(tone, colors);
      expect(spec.background, scheme).toBe(colors.status[tone].tint);
      expect(spec.foreground, scheme).toBe(colors.status[tone].text);
      expect(spec.radius).toBe(radiusTokens.md);
      expect(spec.paddingVertical).toBe(12);
      expect(spec.paddingHorizontal).toBe(16);
      expect(ICON_SIZES[spec.iconSize]).toBe(20);
      expect(spec.type).toBe('body-small');
      expect(ICON_NAMES).toContain(spec.icon);
    }
  });

  it('text and glyph meet 4.5:1 on the tint in both themes', () => {
    for (const [scheme, colors] of everyScheme()) {
      for (const tone of BANNER_TONES) {
        const spec = bannerSpec(tone, colors);
        expect(contrastRatio(spec.foreground, spec.background), `${scheme} ${tone}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('the three tones have three different glyphs, so the tone is never colour alone', () => {
    expect(new Set(BANNER_TONES.map((tone) => BANNER_ICONS[tone])).size).toBe(3);
  });

  it('is the same object for the same colour set (a render allocates nothing)', () => {
    const colors = resolveColors('dark');
    expect(bannerSpec('warning', colors)).toBe(bannerSpec('warning', colors));
  });

  it('refuses a tone it does not know', () => {
    expect(() => bannerSpec('danger' as never, resolveColors('dark'))).toThrow(/Unknown banner tone/);
  });
});

describe('status chip (AC 1, UX-DR56)', () => {
  it.each(STATUS_ROLES)('%s: tint background, role text, pill, no border, 20-pt glyph, label type, in both themes', (role) => {
    for (const [scheme, colors] of everyScheme()) {
      const spec = statusChipSpec(role, colors);
      expect(spec.background, scheme).toBe(colors.status[role].tint);
      expect(spec.foreground, scheme).toBe(colors.status[role].text);
      expect(spec.radius).toBe(radiusTokens.pill);
      expect(spec.borderWidth).toBe(0);
      expect(spec.paddingVertical).toBe(spacingTokens['1']);
      expect(spec.paddingHorizontal).toBe(spacingTokens['3']);
      expect(ICON_SIZES[spec.iconSize]).toBe(20);
      expect(spec.type).toBe('label');
      expect(contrastRatio(spec.foreground, spec.background), `${scheme} ${role}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('every role has a default glyph that exists in the registry (a chip is always glyph plus word)', () => {
    for (const role of STATUS_ROLES) expect(ICON_NAMES).toContain(STATUS_CHIP_ICONS[role]);
  });

});

describe('toast (AC 2, UX-DR57)', () => {
  it('uses the inverse colours, radius 12, body, a base-length enter, and no status colour, in both themes', () => {
    for (const [scheme, colors] of everyScheme()) {
      const spec = toastSpec(colors);
      expect(spec.background, scheme).toBe(colors.inverseSurface);
      expect(spec.foreground, scheme).toBe(colors.inverseText);
      expect(spec.radius).toBe(radiusTokens.control);
      expect(spec.type).toBe('body');
      expect(spec.enterMs).toBe(motionDurations.base);
      expect(spec.exitMs).toBe(motionDurations.quick);
      for (const role of STATUS_ROLES) {
        expect(spec.background).not.toBe(colors.status[role].fill);
        expect(spec.background).not.toBe(colors.status[role].tint);
        expect(spec.foreground).not.toBe(colors.status[role].text);
      }
      expect(contrastRatio(spec.foreground, spec.background), scheme).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('an error toast leads with a warning-circle glyph, drawn in inverse-text by the component', () => {
    const spec = toastSpec(resolveColors('light'));
    expect(spec.errorIcon).toBe('warning-circle');
    expect(ICON_NAMES).toContain(spec.errorIcon);
  });
});

describe('error face (AC 3, UX-DR80)', () => {
  it('is a 32-pt warning-circle in status-warning-text, never danger, a heading and a body, in both themes', () => {
    for (const [scheme, colors] of everyScheme()) {
      const spec = errorFaceSpec(colors);
      expect(spec.icon).toBe('warning-circle');
      expect(ICON_SIZES[spec.iconSize]).toBe(32);
      expect(spec.iconColor, scheme).toBe(colors.status.warning.text);
      expect(spec.iconColor, scheme).not.toBe(colors.status.danger.text);
      expect(spec.iconColor, scheme).not.toBe(colors.status.danger.fill);
      expect(spec.titleType).toBe('heading');
      expect(spec.bodyType).toBe('body');
    }
  });

  it('the glyph is at least 3:1 on every ground in both themes', () => {
    for (const [scheme, colors] of everyScheme()) {
      const spec = errorFaceSpec(colors);
      for (const ground of GROUNDS(colors)) expect(contrastRatio(spec.iconColor, ground), scheme).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('error face info tone (Story 36.11)', () => {
  it('the info tone is an info glyph in status-info-text, never danger, and the warning tone is unchanged', () => {
    for (const [scheme, colors] of everyScheme()) {
      const info = errorFaceSpec(colors, 'info');
      expect(info.icon).toBe('info');
      expect(ICON_NAMES).toContain(info.icon);
      expect(info.iconColor, scheme).toBe(colors.status.info.text);
      expect(info.iconColor, scheme).not.toBe(colors.status.danger.text);
      expect(info.titleType).toBe('heading');
      expect(info.bodyType).toBe('body');
      expect(errorFaceSpec(colors, 'warning')).toBe(errorFaceSpec(colors));
      expect(errorFaceSpec(colors, 'warning').icon).toBe('warning-circle');
      expect(errorFaceSpec(colors, 'info')).toBe(info);
    }
  });

  it('the info glyph is at least 3:1 on every ground in both themes', () => {
    for (const [scheme, colors] of everyScheme()) {
      for (const ground of GROUNDS(colors)) expect(contrastRatio(errorFaceSpec(colors, 'info').iconColor, ground), scheme).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('empty state (AC 3, UX-DR79)', () => {
  it('is start-aligned with a 48-pt text-secondary glyph, a heading, a body in text-secondary and hero-top space', () => {
    for (const [scheme, colors] of everyScheme()) {
      const spec = emptyStateSpec(colors);
      expect(spec.alignment).toBe('start');
      expect(ICON_SIZES[spec.iconSize]).toBe(48);
      expect(spec.iconColor, scheme).toBe(colors.textSecondary);
      expect(spec.bodyColor, scheme).toBe(colors.textSecondary);
      expect(spec.titleType).toBe('heading');
      expect(spec.bodyType).toBe('body');
      expect(spec.topSpace).toBe(spacingTokens['hero-top']);
      expect(spec.topSpace).toBe(48);
    }
  });

  it('the sentence is at least 4.5:1 on every ground in both themes', () => {
    for (const [scheme, colors] of everyScheme()) {
      const spec = emptyStateSpec(colors);
      for (const ground of GROUNDS(colors)) expect(contrastRatio(spec.bodyColor, ground), scheme).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('notice card (AC 4, UX-DR75)', () => {
  it.each(BANNER_TONES)('%s: surface with a border, radius lg, padding 16, subheading and body, the tone only in the glyph, never raised', (tone) => {
    for (const [scheme, colors] of everyScheme()) {
      const spec = noticeCardSpec(tone, colors);
      expect(spec.background, scheme).toBe(colors.surface);
      expect(spec.border, scheme).toBe(colors.border);
      expect(spec.borderWidth).toBeGreaterThan(0);
      expect(spec.radius).toBe(radiusTokens.lg);
      expect(spec.padding).toBe(16);
      expect(spec.titleType).toBe('subheading');
      expect(spec.bodyType).toBe('body');
      expect(ICON_SIZES[spec.glyphSize]).toBe(20);
      expect(spec.glyphColor, scheme).toBe(colors.status[tone].text);
      expect(spec.background).not.toBe(colors.status[tone].tint);
      expect(Object.keys(spec).some((key) => /shadow|elevation/i.test(key))).toBe(false);
      expect(contrastRatio(spec.glyphColor, spec.background), `${scheme} ${tone}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('skeleton (AC 4, UX-DR78)', () => {
  it('a block is surface on the background and surface-raised inside a surface parent, in both themes', () => {
    for (const [scheme, colors] of everyScheme()) {
      expect(skeletonSpec('block', 'background', colors).background, scheme).toBe(colors.surface);
      expect(skeletonSpec('block', 'surface', colors).background, scheme).toBe(colors.surfaceRaised);
      expect(skeletonSpec('line', 'background', colors).background, scheme).toBe(colors.surface);
      expect(skeletonSpec('line', 'surface', colors).background, scheme).toBe(colors.surfaceRaised);
    }
  });

  it('a text line has radius sm and a block radius lg', () => {
    const colors = resolveColors('dark');
    expect(skeletonSpec('line', 'background', colors).radius).toBe(radiusTokens.sm);
    expect(skeletonSpec('block', 'background', colors).radius).toBe(radiusTokens.lg);
  });

  it('refuses a shape or a parent it does not know', () => {
    const colors = resolveColors('dark');
    expect(() => skeletonSpec('circle' as never, 'background', colors)).toThrow(/Unknown skeleton/);
    expect(() => skeletonSpec('line', 'raised' as never, colors)).toThrow(/Unknown skeleton/);
  });

  it('pulses 1 to 0.5 over a full 1200 ms cycle, never faster than one flash a second', () => {
    expect(SKELETON_PLAN.cycleMs).toBe(1200);
    expect(SKELETON_PLAN.cycleMs).toBeGreaterThanOrEqual(MIN_PULSE_CYCLE_MS);
    expect(SKELETON_PLAN.low).toBe(0.5);
  });

  it('is finite: three whole cycles (3.6 s), inside the pulse limit, then it holds at full opacity', () => {
    expect(SKELETON_PLAN.cycles).toBe(3);
    expect(SKELETON_PLAN.cycles).toBeLessThanOrEqual(PULSE_LIMIT.cycles);
    expect(SKELETON_PLAN.totalMs).toBe(3600);
    expect(SKELETON_PLAN.totalMs).toBeLessThanOrEqual(PULSE_LIMIT.maxMs);
    const { inputRange, outputRange } = SKELETON_KEYFRAMES;
    expect(inputRange[0]).toBe(0);
    expect(inputRange[inputRange.length - 1]).toBe(SKELETON_PLAN.cycles);
    expect(outputRange[0]).toBe(1);
    expect(outputRange[outputRange.length - 1]).toBe(1);
    expect(Math.min(...outputRange)).toBe(0.5);
    expect(Math.max(...outputRange)).toBe(1);
  });

  // Story 34.6, Epic 32 closure item 2: the stated state of a load that outlasts the three pulses.
  it('a load that outlasts the pulses holds at full opacity: the interpolation clamps instead of extending past the last keyframe', () => {
    expect(SKELETON_KEYFRAMES.extrapolate).toBe('clamp');
  });
});
