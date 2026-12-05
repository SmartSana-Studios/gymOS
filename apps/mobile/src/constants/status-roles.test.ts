import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { PAYMENT_STATUS_COLORS, PAYMENT_STATUSES } from '@/constants/payment-status';
import {
  badgeColors,
  chipColors,
  DANGER_STATES,
  NEVER_DANGER_STATES,
  STATE_ROLE,
  type ChipTint,
  type StateName,
} from '@/constants/status-roles';
import { STATUS_COLORS } from '@/constants/subscription-status';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, STATUS_ROLES, type Scheme } from '@/lib/themeResolve';

// Story 32.4 AC 2 (UX-DR6 to UX-DR9): every named state maps to one of the six
// roles, and the red rule is data.

const SCHEMES: Scheme[] = ['dark', 'light'];
const names = Object.keys(STATE_ROLE) as StateName[];

const BY_ROLE = {
  success: ['checked_in', 'active', 'verified', 'paid', 'today_covered', 'met_goal'],
  warning: [
    'expiring_soon',
    'grace_period',
    'at_risk',
    'already_done',
    'wrong_qr',
    'recoverable_load_error',
    'offline',
    'pending_sync',
    'failed_save',
  ],
  info: ['offline_verify', 'post_sync_denial_notice', 'guest_no_paid_session', 'pending_verification'],
  action: ['session_required', 'approve_on_phone'],
  neutral: ['no_plan', 'locked', 'gate_screen', 'suspended_gym', 'secondary_people_chip'],
} as const;

describe('state to role registry', () => {
  it('maps every state the story names to its role', () => {
    for (const [role, states] of Object.entries(BY_ROLE)) {
      for (const state of states) expect(STATE_ROLE[state], `${state}`).toBe(role);
    }
  });

  it('only ever uses the six roles (plus the bell, which is not a status role)', () => {
    for (const name of names) {
      const role: string = STATE_ROLE[name];
      expect([...STATUS_ROLES, 'inverse']).toContain(role);
    }
  });

  it('danger appears for exactly the red list and nothing else', () => {
    const red = names.filter((n) => STATE_ROLE[n] === 'danger').sort();
    expect(red).toEqual([...DANGER_STATES].sort());
    expect(red).toEqual(
      [
        'access_denied',
        'destructive_action',
        'destructive_confirmation',
        'expired',
        'field_validation_error',
        'flagged',
        'payment_refused',
        'suspended_membership',
      ].sort(),
    );
  });

  it('none of the never-red states maps to danger', () => {
    for (const state of NEVER_DANGER_STATES) {
      expect(STATE_ROLE[state], state).not.toBe('danger');
    }
    // The ones the story lists by name.
    for (const state of [
      'recoverable_load_error',
      'offline',
      'pending',
      'unknown_payment_result',
      'streak_missed',
      'streak_ended',
      'suspended_gym',
      'bell_unread_count',
    ] as const) {
      expect(NEVER_DANGER_STATES).toContain(state);
    }
    expect(STATE_ROLE.bell_unread_count).toBe('inverse');
    expect(STATE_ROLE.suspended_gym).toBe('neutral');
    expect(STATE_ROLE.unknown_payment_result).toBe('info');
  });
});

describe('the existing lookup tables hold roles, not hex', () => {
  it('subscription statuses', () => {
    expect(STATUS_COLORS).toEqual({
      active: 'success',
      expiring_soon: 'warning',
      grace_period: 'warning',
      expired: 'danger',
      no_plan: 'neutral',
    });
  });

  it('payment statuses, and processing moves to action-required (UX-DR9)', () => {
    expect(PAYMENT_STATUS_COLORS).toEqual({
      pending: 'warning',
      processing: 'action',
      verified: 'success',
      flagged: 'danger',
    });
    expect(Object.keys(PAYMENT_STATUS_COLORS).sort()).toEqual([...PAYMENT_STATUSES].sort());
  });

  it('the info status constant is gone (Story 34.8): the info role is read as colors.status.info', () => {
    expect(existsSync(fileURLToPath(new URL('./info-status.ts', import.meta.url)))).toBe(false);
  });

  it('the two files hold no hex literal', () => {
    for (const rel of ['constants/subscription-status.ts', 'constants/payment-status.ts']) {
      const source = readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');
      expect(source, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });
});

describe('badge and chip colours resolve in both themes', () => {
  it('a badge is the role tint with the role text, 4.5:1 on its own tint', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const role of STATUS_ROLES) {
        const badge = badgeColors(role, colors);
        expect(badge.bg).toBe(colors.status[role].tint);
        expect(badge.text).toBe(colors.status[role].text);
        expect(contrastRatio(badge.text, badge.bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('the same object comes back for the same role and colour set (no render allocation)', () => {
    const colors = resolveColors('light');
    expect(badgeColors('danger', colors)).toBe(badgeColors('danger', colors));
    expect(chipColors('success', colors)).toBe(chipColors('success', colors));
    expect(badgeColors('danger', resolveColors('dark'))).not.toBe(badgeColors('danger', colors));
  });

  it('chips take the role tint and text; primary is surface-raised with a text-primary glyph and a border hairline', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      for (const tint of ['success', 'warning', 'danger', 'neutral'] as const) {
        const chip = chipColors(tint, colors);
        expect(chip.bg).toBe(colors.status[tint].tint);
        expect(chip.icon).toBe(colors.status[tint].text);
      }
      expect(chipColors('primary', colors)).toEqual({
        bg: colors.surfaceRaised,
        border: colors.border,
        icon: colors.textPrimary,
      });
    }
  });

  it('an unknown tint falls back to neutral', () => {
    const colors = resolveColors('dark');
    expect(chipColors('mystery' as ChipTint, colors)).toBe(chipColors('neutral', colors));
  });
});
