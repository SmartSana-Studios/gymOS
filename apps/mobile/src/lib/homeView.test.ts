import { afterEach, describe, expect, it, vi } from 'vitest';

import type { BadgeStatus } from '@/constants/subscription-status';
import {
  BELL_BADGE_CAP,
  bellBadgeText,
  bellLabel,
  buildActivityRows,
  buildDenialText,
  buildSessionsText,
  buildStatusNote,
  daysUntil,
  deriveHomeActions,
  eligibleDayCount,
  firstNameOf,
  formatDateOnly,
  frontDeskDetails,
  headerTargetSize,
  mergeRecentActivity,
  parseDateOnly,
  RECENT_ACTIVITY_LIMIT,
  resolveBadgeStatus,
  UPCOMING_CLASSES_LIMIT,
} from './homeView';
import type { ChargingContext, SessionsLine } from './sessionState';

// Story 34.3: characterisation. These pin what Home did inline before its rules moved to lib/homeView.ts; they were written against the moved code and
// must pass unchanged after the redesign stories (34.4 to 34.6) rebuild the screen on top.

const STATUSES: BadgeStatus[] = ['active', 'expiring_soon', 'grace_period', 'expired', 'no_plan'];

const chargedCtx: ChargingContext = {
  chargingEnabled: true,
  planType: 'pay_per_session',
  planPrice: 1000,
  planCurrency: 'XOF',
  subscriptionStatus: 'active',
  timezone: 'UTC',
};
const exemptCtx: ChargingContext = { ...chargedCtx, chargingEnabled: false };

const noCover: SessionsLine = { tone: 'info', usableCount: 0, soonestUsableUntil: null, coveredToday: false };

describe('constants', () => {
  it('keeps the two limits', () => {
    expect(RECENT_ACTIVITY_LIMIT).toBe(3);
    expect(UPCOMING_CLASSES_LIMIT).toBe(2);
  });
});

describe('resolveBadgeStatus', () => {
  it('no active plan wins, then the row status, else no_plan', () => {
    expect(resolveBadgeStatus({ noActivePlan: true, subscriptionStatus: 'active' })).toBe('no_plan');
    expect(resolveBadgeStatus({ noActivePlan: false, subscriptionStatus: 'grace_period' })).toBe('grace_period');
    expect(resolveBadgeStatus({ noActivePlan: false, subscriptionStatus: null })).toBe('no_plan');
  });
});

describe('deriveHomeActions', () => {
  for (const status of STATUSES) {
    for (const tara of [true, false]) {
      it(`${status}, Tara ${tara ? 'connected' : 'not connected'}, exempt member`, () => {
        const actions = deriveHomeActions({ badgeStatus: status, chargingCtx: exemptCtx, taraMoneyConnected: tara, sessionsLine: null });
        expect(actions.showRenewCta).toBe(status === 'expiring_soon' || status === 'grace_period' || status === 'expired');
        expect(actions.showCheckInAction).toBe(status !== 'expired');
        expect(actions.showSessionPay).toBe(false);
      });

      it(`${status}, Tara ${tara ? 'connected' : 'not connected'}, charged member with no cover and no usable session`, () => {
        const actions = deriveHomeActions({ badgeStatus: status, chargingCtx: chargedCtx, taraMoneyConnected: tara, sessionsLine: noCover });
        expect(actions.showRenewCta).toBe(status === 'expiring_soon' || status === 'grace_period' || status === 'expired');
        expect(actions.showCheckInAction).toBe(status !== 'expired');
        expect(actions.showSessionPay).toBe(tara);
      });
    }
  }

  it('the session pay action needs every one of its conditions', () => {
    const base = { badgeStatus: 'active' as const, chargingCtx: chargedCtx, taraMoneyConnected: true, sessionsLine: noCover };
    expect(deriveHomeActions(base).showSessionPay).toBe(true);
    expect(deriveHomeActions({ ...base, sessionsLine: null }).showSessionPay).toBe(false);
    expect(deriveHomeActions({ ...base, sessionsLine: { ...noCover, coveredToday: true } }).showSessionPay).toBe(false);
    expect(deriveHomeActions({ ...base, sessionsLine: { ...noCover, usableCount: 1 } }).showSessionPay).toBe(false);
    // The refusal reads the charging context's own status: an expired one is not a missing session.
    expect(deriveHomeActions({ ...base, chargingCtx: { ...chargedCtx, subscriptionStatus: 'expired' } }).showSessionPay).toBe(false);
    expect(deriveHomeActions({ ...base, chargingCtx: null }).showSessionPay).toBe(false);
  });
});

describe('eligibleDayCount', () => {
  it('is the count only for expiring_soon and grace_period, and only above 0', () => {
    expect(eligibleDayCount('expiring_soon', 5)).toBe(5);
    expect(eligibleDayCount('grace_period', 1)).toBe(1);
    expect(eligibleDayCount('expiring_soon', 0)).toBeNull();
    expect(eligibleDayCount('grace_period', -3)).toBeNull();
    expect(eligibleDayCount('expiring_soon', null)).toBeNull();
    for (const status of ['active', 'expired', 'no_plan'] as const) expect(eligibleDayCount(status, 9)).toBeNull();
  });
});

describe('date helpers', () => {
  const tz = process.env.TZ;
  afterEach(() => {
    vi.useRealTimers();
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  });

  it('parseDateOnly builds local midnight', () => {
    const date = parseDateOnly('2026-03-09');
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 2, 9, 0]);
  });

  it('daysUntil is a whole number across a spring-forward change', () => {
    process.env.TZ = 'America/New_York';
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-07T17:30:00Z')); // 12:30 local, the day before the clocks go forward
    const raw = (parseDateOnly('2026-03-10').getTime() - new Date(2026, 2, 7).getTime()) / 86400000;
    expect(Number.isInteger(raw)).toBe(false); // the raw millisecond difference is 3 days minus an hour
    expect(daysUntil('2026-03-10')).toBe(3);
    expect(daysUntil('2026-03-07')).toBe(0);
    expect(daysUntil('2026-03-06')).toBe(-1);
  });

  it('daysUntil is a whole number across a fall-back change', () => {
    process.env.TZ = 'America/New_York';
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-31T16:00:00Z')); // noon local, the day before the clocks go back
    const raw = (parseDateOnly('2026-11-03').getTime() - new Date(2026, 9, 31).getTime()) / 86400000;
    expect(Number.isInteger(raw)).toBe(false);
    expect(daysUntil('2026-11-03')).toBe(3);
  });

  it('formatDateOnly prints the local date in the given locale', () => {
    expect(formatDateOnly('2026-03-09', 'en-US')).toBe(new Date(2026, 2, 9).toLocaleDateString('en-US'));
  });
});

describe('mergeRecentActivity', () => {
  const checkIns = [
    { id: 'c1', checkedInAt: '2026-11-01T10:00:00Z', checkedOutAt: null },
    { id: 'c2', checkedInAt: '2026-11-04T10:00:00Z', checkedOutAt: null },
  ];
  const payment = (id: string, createdAt: string, purpose = 'subscription', status = 'verified') => ({ id, createdAt, amount: 5000, currency: 'XOF', purpose, status });

  it('puts check-ins and payments together, newest first', () => {
    const merged = mergeRecentActivity(checkIns, [payment('p1', '2026-11-03T10:00:00Z')]);
    expect(merged.map((item) => `${item.kind}-${item.id}`)).toEqual(['checkin-c2', 'payment-p1', 'checkin-c1']);
  });

  it('caps at the limit, 3 by default', () => {
    const merged = mergeRecentActivity(checkIns, [payment('p1', '2026-11-03T10:00:00Z'), payment('p2', '2026-11-05T10:00:00Z')]);
    expect(merged).toHaveLength(RECENT_ACTIVITY_LIMIT);
    expect(merged.map((item) => item.id)).toEqual(['p2', 'c2', 'p1']);
    expect(mergeRecentActivity(checkIns, [], 1).map((item) => item.id)).toEqual(['c2']);
  });

  it('drops an unconfirmed session payment but keeps a verified one and any other purpose', () => {
    const merged = mergeRecentActivity([], [
      payment('unconfirmed', '2026-11-05T10:00:00Z', 'session', 'pending'),
      payment('flagged', '2026-11-05T11:00:00Z', 'session', 'flagged'),
      payment('verified', '2026-11-04T10:00:00Z', 'session', 'verified'),
      payment('plan', '2026-11-03T10:00:00Z', 'subscription', 'pending'),
    ]);
    expect(merged.map((item) => item.id)).toEqual(['verified', 'plan']);
  });
});

describe('the built strings', () => {
  const t = (key: string, options?: Record<string, unknown>) => (options ? `${key}|${JSON.stringify(options)}` : key);

  it('the status note follows today\'s order: no plan, expired, day count, grace date, plain date', () => {
    const base = { expiryDate: '2099-01-01', locale: 'en', t };
    expect(buildStatusNote({ ...base, badgeStatus: 'no_plan' })).toEqual({ kind: 'text', text: 'home.noPlanNote' });
    expect(buildStatusNote({ ...base, badgeStatus: 'expired' })).toEqual({ kind: 'text', text: 'home.expiredNote' });
    const days = buildStatusNote({ ...base, badgeStatus: 'expiring_soon', expiryDate: '2099-01-01' });
    expect(days).toEqual({ kind: 'days', count: expect.any(Number), text: expect.stringContaining('home.expiresInDays|') });
    expect(buildStatusNote({ ...base, badgeStatus: 'expiring_soon', expiryDate: '2000-01-01' })).toEqual({ kind: 'text', text: expect.stringContaining('home.expiresOn') });
    expect(buildStatusNote({ ...base, badgeStatus: 'grace_period', expiryDate: '2000-01-01' })).toEqual({ kind: 'text', text: expect.stringContaining('home.gracePeriodNote') });
    expect(buildStatusNote({ ...base, badgeStatus: 'grace_period', expiryDate: null })).toBeNull();
    expect(buildStatusNote({ ...base, badgeStatus: 'active', expiryDate: null })).toBeNull();
    expect(buildStatusNote({ ...base, badgeStatus: 'active' })).toEqual({ kind: 'text', text: expect.stringContaining('home.expiresOn') });
  });

  it('the sessions text is absent for expired and no plan, and the lapse caption needs usable sessions without cover', () => {
    const ready: SessionsLine = { tone: 'neutral', usableCount: 2, soonestUsableUntil: '2026-11-25T10:00:00Z', coveredToday: false };
    expect(buildSessionsText({ badgeStatus: 'expired', sessionsLine: ready, locale: 'en', t })).toBeNull();
    expect(buildSessionsText({ badgeStatus: 'no_plan', sessionsLine: ready, locale: 'en', t })).toBeNull();
    expect(buildSessionsText({ badgeStatus: 'active', sessionsLine: null, locale: 'en', t })).toBeNull();
    const usable = buildSessionsText({ badgeStatus: 'active', sessionsLine: ready, locale: 'en', t });
    expect(usable?.text).toContain('home.sessions.ready');
    expect(usable?.lapseCaption).toContain('home.sessions.lapseCaption');
    const covered = buildSessionsText({ badgeStatus: 'active', sessionsLine: { ...ready, coveredToday: true, tone: 'success' }, locale: 'en', t });
    expect(covered).toEqual({ tone: 'success', text: 'home.sessions.coveredToday', lapseCaption: null });
    expect(buildSessionsText({ badgeStatus: 'active', sessionsLine: noCover, locale: 'en', t })).toEqual({ tone: 'info', text: 'home.sessions.none', lapseCaption: null });
  });

  it('the denial text adds the "more" part only when there are others', () => {
    const latest = { scanId: 's1', scannedAt: '2026-11-05T10:00:00Z' };
    expect(buildDenialText({ latest, more: 0 }, 'en', t)).not.toContain('sessionDeniedMore');
    expect(buildDenialText({ latest, more: 2 }, 'en', t)).toContain(' home.sessionDeniedMore|{"count":2}');
    // Story 34.5: the count is a plural count, so the catalogue's _one and _other forms are chosen by i18next ("+1 more", "+3 more"; fr "+1 autre", "+3 autres").
    expect(buildDenialText({ latest, more: 1 }, 'en', t)).toContain(' home.sessionDeniedMore|{"count":1}');
  });

  it('the activity rows keep the keys and the session wording', () => {
    const rows = buildActivityRows(
      [
        { kind: 'checkin', id: 'c1', checkedInAt: '2026-11-01T10:00:00Z', checkedOutAt: null },
        { kind: 'payment', id: 'p1', createdAt: '2026-11-01T09:00:00Z', amount: 1, currency: 'XOF', purpose: 'session', status: 'verified' },
        { kind: 'payment', id: 'p2', createdAt: '2026-11-01T08:00:00Z', amount: 1, currency: 'XOF', purpose: 'subscription', status: 'verified' },
      ],
      'en',
      t,
    );
    expect(rows.map((row) => row.key)).toEqual(['checkin-c1', 'payment-p1', 'payment-p2']);
    expect(rows[0].title).toBe('home.checkedIn');
    expect(rows[1].title).toContain('home.sessionPaymentRecorded');
    expect(rows[2].title).toContain('home.paymentRecorded');
  });

  it('the first name is the first word, or null', () => {
    expect(firstNameOf('  Awa  Diop ')).toBe('Awa');
    expect(firstNameOf(null)).toBeNull();
  });
});

// Story 34.5.
describe('the bell badge', () => {
  const t = (key: string, options?: Record<string, unknown>) => (options ? `${key}|${JSON.stringify(options)}` : key);

  it('shows nothing at 0, the number at 3, and "9+" at 12 (the cap is 9)', () => {
    expect(bellBadgeText(0)).toBeNull();
    expect(bellBadgeText(3)).toBe('3');
    expect(bellBadgeText(12)).toBe('9+');
    expect(BELL_BADGE_CAP).toBe(9);
  });

  it('counts exactly 9 as "9", 10 as "9+", and ignores a negative or non-finite count', () => {
    expect(bellBadgeText(1)).toBe('1');
    expect(bellBadgeText(9)).toBe('9');
    expect(bellBadgeText(10)).toBe('9+');
    expect(bellBadgeText(250)).toBe('9+');
    for (const bad of [-1, Number.NaN, Number.POSITIVE_INFINITY]) expect(bellBadgeText(bad)).toBeNull();
  });

  it('the label carries the real number, not the capped one, and is the plain title with nothing unread', () => {
    expect(bellLabel(0, t)).toBe('notifications.title');
    expect(bellLabel(3, t)).toBe('home.header.bellUnread|{"count":3}');
    expect(bellLabel(12, t)).toBe('home.header.bellUnread|{"count":12}');
    expect(bellLabel(-2, t)).toBe('notifications.title');
  });
});

describe('the header hit areas', () => {
  it('are 44 on iOS and 48 on Android', () => {
    expect(headerTargetSize('ios')).toBe(44);
    expect(headerTargetSize('android')).toBe(48);
    expect(headerTargetSize('web')).toBe(44);
  });
});

describe('frontDeskDetails', () => {
  it('trims the gym and member names and leaves a blank one out', () => {
    expect(frontDeskDetails(' Iron Temple ', ' Mireille K. ')).toEqual({ gymName: 'Iron Temple', memberName: 'Mireille K.' });
    expect(frontDeskDetails('Iron Temple', '   ')).toEqual({ gymName: 'Iron Temple', memberName: null });
    expect(frontDeskDetails(null, 'Mireille K.')).toEqual({ gymName: null, memberName: 'Mireille K.' });
  });

  it('is null when there is nothing to show, and carries no payment method or member ID', () => {
    expect(frontDeskDetails(null, null)).toBeNull();
    expect(frontDeskDetails('  ', undefined)).toBeNull();
    expect(Object.keys(frontDeskDetails('G', 'M')!).sort()).toEqual(['gymName', 'memberName']);
  });
});
