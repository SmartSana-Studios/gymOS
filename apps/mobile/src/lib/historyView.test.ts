import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import { STATE_ROLE } from '@/constants/status-roles';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';
import type { PaymentListRow } from '@/services/payments';

import {
  buildCheckInItems,
  buildPaymentItems,
  checkInsSummary,
  checkInsThisMonth,
  durationParts,
  groupByMonth,
  historyErrorBody,
  historyHero,
  monthKey,
  paymentChip,
  paymentRowLabel,
  paymentsSummary,
  type HistoryCheckIn,
  type HistoryT,
} from './historyView';

// Story 36.9: the pure rules of the History screen, with the real English and French catalogues (the way `workoutPlanView.test.ts` builds its `t`). Dates are built from local
// date parts, so no test depends on the time zone of the machine.

function makeT(lng: 'en' | 'fr'): HistoryT {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const LANGS = ['en', 'fr'] as const;
const iso = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min).toISOString();
const NOW = new Date(2026, 9, 20, 10, 0); // 20 October 2026

function checkIn(id: string, at: string, out: string | null = null): HistoryCheckIn {
  return { id, checkedInAt: at, checkedOutAt: out };
}

function payment(overrides: Partial<PaymentListRow> = {}): PaymentListRow {
  return {
    id: 'p1',
    createdAt: iso(2026, 10, 12, 14, 30),
    amount: 25000,
    currency: 'XAF',
    method: 'mtn_momo',
    status: 'verified',
    planName: 'Monthly',
    isRegistrationFee: false,
    isSession: false,
    ...overrides,
  };
}

describe('monthKey and groupByMonth', () => {
  it('names the calendar month on this phone, and nothing for an unreadable date', () => {
    expect(monthKey(iso(2026, 10, 31, 23, 59))).toBe('2026-10');
    expect(monthKey(iso(2026, 11, 1, 0, 5))).toBe('2026-11');
    expect(monthKey('not a date')).toBeNull();
  });

  it('groups a list that crosses a month boundary into two sections, in order, each with its month and year title', () => {
    const rows = [checkIn('a', iso(2026, 11, 2)), checkIn('b', iso(2026, 11, 1, 0, 30)), checkIn('c', iso(2026, 10, 31, 23, 30)), checkIn('d', iso(2026, 10, 3))];
    const en = groupByMonth(rows, (row) => row.checkedInAt, 'en');
    expect(en.map((s) => [s.key, s.title, s.data.map((r) => r.id)])).toEqual([
      ['2026-11', 'November 2026', ['a', 'b']],
      ['2026-10', 'October 2026', ['c', 'd']],
    ]);
    expect(groupByMonth(rows, (row) => row.checkedInAt, 'fr').map((s) => s.title)).toEqual(['novembre 2026', 'octobre 2026']);
  });

  it('keeps the same month in one section across a year boundary, and splits December from January', () => {
    const rows = [checkIn('a', iso(2027, 1, 1)), checkIn('b', iso(2026, 12, 31))];
    expect(groupByMonth(rows, (row) => row.checkedInAt, 'en').map((s) => s.key)).toEqual(['2027-01', '2026-12']);
  });

  it('gives an empty list no section, never changes its input, and puts an unreadable date with the row before it', () => {
    expect(groupByMonth([], () => '', 'en')).toEqual([]);
    const rows = [checkIn('a', iso(2026, 10, 5)), checkIn('b', 'broken'), checkIn('c', iso(2026, 9, 5))];
    const copy = JSON.stringify(rows);
    const sections = groupByMonth(rows, (row) => row.checkedInAt, 'en');
    expect(JSON.stringify(rows)).toBe(copy);
    expect(sections.map((s) => s.data.map((r) => r.id))).toEqual([['a', 'b'], ['c']]);
    expect(groupByMonth([checkIn('x', 'broken')], (row) => row.checkedInAt, 'en')[0]).toMatchObject({ key: 'unknown', title: '' });
  });
});

describe('the Check-ins summary', () => {
  const thisMonth = [checkIn('a', iso(2026, 10, 19)), checkIn('b', iso(2026, 10, 2))];

  it('counts the loaded check-ins of the current month', () => {
    expect(checkInsThisMonth([...thisMonth, checkIn('c', iso(2026, 9, 28))], false, NOW)).toEqual({ count: 2, atLeast: false });
  });

  it('gives an empty list no summary count at all (no "0 check-ins")', () => {
    expect(checkInsThisMonth([], false, NOW)).toBeNull();
    for (const lang of LANGS) expect(checkInsSummary([], true, makeT(lang), NOW)).toBeNull();
  });

  it('says 0 when rows exist but none is this month, and marks a lower bound when more pages exist and the oldest loaded row is still this month', () => {
    expect(checkInsThisMonth([checkIn('a', iso(2026, 9, 28))], false, NOW)).toEqual({ count: 0, atLeast: false });
    expect(checkInsThisMonth(thisMonth, true, NOW)).toEqual({ count: 2, atLeast: true });
    expect(checkInsThisMonth([...thisMonth, checkIn('c', iso(2026, 9, 28))], true, NOW)).toEqual({ count: 2, atLeast: false });
  });

  it('writes the sentence in English and French, singular and plural, and the lower bound', () => {
    const e = makeT('en');
    const f = makeT('fr');
    expect(checkInsSummary(thisMonth, false, e, NOW)).toBe('2 check-ins this month');
    expect(checkInsSummary([thisMonth[0]], false, e, NOW)).toBe('1 check-in this month');
    expect(checkInsSummary(thisMonth, true, e, NOW)).toBe('2+ check-ins this month');
    expect(checkInsSummary(thisMonth, false, f, NOW)).toBe('2 enregistrements ce mois-ci');
    expect(checkInsSummary([thisMonth[0]], false, f, NOW)).toBe('1 enregistrement ce mois-ci');
    expect(checkInsSummary(thisMonth, true, f, NOW)).toBe('2+ enregistrements ce mois-ci');
  });
});

describe('the Payments summary', () => {
  it('names the most recent verified payment with the amount through formatFcfa and the short date', () => {
    const rows = [payment({ id: 'a', status: 'pending', amount: 1000 }), payment({ id: 'b', status: 'verified', amount: 25000, createdAt: iso(2026, 10, 12) }), payment({ id: 'c', amount: 9000, createdAt: iso(2026, 9, 1) })];
    expect(paymentsSummary(rows, 'en', makeT('en'))).toBe('Last payment 25,000\u00A0FCFA on 12 Oct');
    expect(paymentsSummary(rows, 'fr', makeT('fr'))).toBe('Dernier paiement de 25\u202f000\u00A0FCFA le 12 octobre');
  });

  it('has no summary when no loaded payment is verified (pending, processing and flagged are not a last payment) or the list is empty', () => {
    const t = makeT('en');
    expect(paymentsSummary([], 'en', t)).toBeNull();
    expect(paymentsSummary([payment({ status: 'pending' }), payment({ status: 'processing' }), payment({ status: 'flagged' })], 'en', t)).toBeNull();
  });
});

describe('the payment chip', () => {
  it('reads Failed for a flagged session payment and Flagged for a flagged subscription payment, both danger', () => {
    for (const lang of LANGS) {
      const t = makeT(lang);
      const failed = paymentChip({ status: 'flagged', isSession: true }, t);
      const flagged = paymentChip({ status: 'flagged', isSession: false }, t);
      expect(failed.role).toBe(STATE_ROLE.flagged);
      expect(flagged.role).toBe(STATE_ROLE.flagged);
      expect(failed.role).toBe('danger');
      expect(failed.label).toBe(t('payments.status.failed'));
      expect(flagged.label).toBe(t('payments.status.flagged'));
      expect(failed.label).not.toBe(flagged.label);
    }
    expect(paymentChip({ status: 'flagged', isSession: true }, makeT('en')).label).toBe('Failed');
    expect(paymentChip({ status: 'flagged', isSession: false }, makeT('en')).label).toBe('Flagged');
  });

  it('keeps the words and roles of the other three known statuses, and shows an unknown one as itself in the neutral role', () => {
    const t = makeT('en');
    expect(paymentChip({ status: 'verified', isSession: false }, t)).toEqual({ role: STATE_ROLE.verified, label: 'Verified' });
    expect(paymentChip({ status: 'pending', isSession: false }, t)).toEqual({ role: STATE_ROLE.pending, label: 'Pending' });
    expect(paymentChip({ status: 'processing', isSession: true }, t)).toEqual({ role: STATE_ROLE.processing, label: 'Processing' });
    expect(paymentChip({ status: 'refunded', isSession: false }, t)).toEqual({ role: 'neutral', label: 'refunded' });
  });
});

describe('the Check-in rows', () => {
  it('has the title, the date and time then the gym on line two, and the duration only for a closed check-in', () => {
    const rows = [checkIn('a', iso(2026, 10, 12, 14, 30), iso(2026, 10, 12, 15, 50)), checkIn('b', iso(2026, 10, 11, 9, 5))];
    const en = buildCheckInItems(rows, 'Iron Gym', 'en', makeT('en'));
    expect(en[0]).toMatchObject({ kind: 'checkin', id: 'a', title: 'Checked in', meta: '12 Oct at 2:30 PM · Iron Gym', value: '1h 20m' });
    expect(en[1]).toMatchObject({ meta: '11 Oct at 9:05 AM · Iron Gym', value: null });
    const fr = buildCheckInItems(rows, 'Iron Gym', 'fr', makeT('fr'));
    expect(fr[0].meta).toBe('12 octobre à 14:30 · Iron Gym');
    expect(fr[0].value).toBe('1 h 20 min');
  });

  it('shows the date and time alone when the gym name is not known, and computes the duration as the screen always did', () => {
    expect(buildCheckInItems([checkIn('a', iso(2026, 10, 12, 14, 30))], null, 'en', makeT('en'))[0].meta).toBe('12 Oct at 2:30 PM');
    expect(durationParts(iso(2026, 10, 12, 14, 0), iso(2026, 10, 12, 15, 5))).toEqual({ hours: 1, minutes: 5 });
    expect(durationParts(iso(2026, 10, 12, 14, 0), iso(2026, 10, 12, 13, 0))).toEqual({ hours: 0, minutes: 0 });
  });
});

describe('the Payment rows', () => {
  it('has the amount through formatFcfa and line two with the date and time, the plan and the method', () => {
    const e = buildPaymentItems([payment()], 'en', makeT('en'))[0];
    expect(e).toMatchObject({ kind: 'payment', id: 'p1', title: '25,000\u00A0FCFA', meta: '12 Oct at 2:30 PM · Monthly · MTN Mobile Money' });
    expect(e.chip).toEqual({ role: 'success', label: 'Verified' });
    const f = buildPaymentItems([payment()], 'fr', makeT('fr'))[0];
    expect(f.title).toBe('25\u202f000\u00A0FCFA');
    expect(f.meta.startsWith('12 octobre à 14:30 · Monthly · ')).toBe(true);
  });

  it('says mobile_money (what the in-app payments are written with) in words in both languages', () => {
    expect(buildPaymentItems([payment({ method: 'mobile_money' })], 'en', makeT('en'))[0].meta.endsWith('· Mobile money')).toBe(true);
    expect(buildPaymentItems([payment({ method: 'mobile_money' })], 'fr', makeT('fr'))[0].meta.endsWith('· Mobile money')).toBe(true);
  });

  it('names a registration fee, a paid session and a missing plan, and shows an unknown method as written', () => {
    const t = makeT('en');
    expect(buildPaymentItems([payment({ isRegistrationFee: true })], 'en', t)[0].meta).toContain('Registration fee');
    expect(buildPaymentItems([payment({ isSession: true, planName: null })], 'en', t)[0].meta).toContain('Paid session');
    expect(buildPaymentItems([payment({ planName: null })], 'en', t)[0].meta).toContain('Plan unavailable');
    expect(buildPaymentItems([payment({ method: 'wire' })], 'en', t)[0].meta.endsWith('· wire')).toBe(true);
  });

  it('shows a failed session payment as Failed and a flagged subscription payment as Flagged, and the spoken label carries the status word', () => {
    const t = makeT('en');
    const [failed, flagged] = buildPaymentItems([payment({ id: 'f', isSession: true, status: 'flagged' }), payment({ id: 'g', status: 'flagged' })], 'en', t);
    expect(failed.chip).toEqual({ role: 'danger', label: 'Failed' });
    expect(flagged.chip).toEqual({ role: 'danger', label: 'Flagged' });
    expect(failed.label).toBe(`25,000\u00A0FCFA, Failed, ${failed.meta}`);
    expect(paymentRowLabel('25,000 FCFA', 'Verified', 'x', t)).toBe('25,000 FCFA, Verified, x');
  });

  it('builds a row for every payment row it is given and for nothing else: a free session has no payment row, so it can never be listed', () => {
    const rows = [payment({ id: 'a' }), payment({ id: 'b', isSession: true })];
    expect(buildPaymentItems(rows, 'en', makeT('en')).map((item) => item.id)).toEqual(['a', 'b']);
    expect(buildPaymentItems([], 'en', makeT('en'))).toEqual([]);
  });
});

describe('the error body', () => {
  it('is the offline sentence when the phone is offline and the generic one otherwise, in both languages', () => {
    expect(historyErrorBody(false, makeT('en'))).toBe("You're offline. Reconnect and try again.");
    expect(historyErrorBody(true, makeT('en'))).toBe('Check your connection and try again.');
    expect(historyErrorBody(false, makeT('fr'))).toBe('Vous êtes hors ligne. Reconnectez-vous et réessayez.');
    expect(historyErrorBody(true, makeT('fr'))).toBe('Vérifiez votre connexion et réessayez.');
  });
});

describe('the hero card (Ladder cards, 2026-12-06)', () => {
  const thisMonth = [checkIn('a', iso(2026, 10, 3)), checkIn('b', iso(2026, 10, 9)), checkIn('c', iso(2026, 9, 28))];

  it('counts this month\'s check-ins as the numeral, tags it with the unit and carries the last-payment line as its subtitle', () => {
    const rows = [payment({ id: 'b', status: 'verified', amount: 25000, createdAt: iso(2026, 10, 12) })];
    const en = historyHero(thisMonth, false, rows, 'en', makeT('en'), NOW);
    expect(en).toMatchObject({ count: 2, atLeast: false, tag: 'Check-ins this month', line: 'Last payment 25,000\u00A0FCFA on 12 Oct' });
    expect(en.spoken).toBe('2 check-ins this month. Last payment 25,000\u00A0FCFA on 12 Oct');
    const fr = historyHero(thisMonth, false, rows, 'fr', makeT('fr'), NOW);
    expect(fr.tag).toBe('Enregistrements ce mois-ci');
    expect(fr.line).toBe('Dernier paiement de 25\u202f000\u00A0FCFA le 12 octobre');
  });

  it('says "check-in" for one and marks a lower bound as at least', () => {
    expect(historyHero([checkIn('a', iso(2026, 10, 3))], false, [], 'en', makeT('en'), NOW).tag).toBe('Check-in this month');
    const bound = historyHero([checkIn('a', iso(2026, 10, 3)), checkIn('b', iso(2026, 10, 2))], true, [], 'en', makeT('en'), NOW);
    expect(bound.atLeast).toBe(true);
    expect(bound.spoken).toBe('2+ check-ins this month');
  });

  it('still shows 0 with no check-ins and no verified payment (the list below says it is empty), with no subtitle', () => {
    for (const lang of LANGS) {
      const hero = historyHero([], false, [payment({ status: 'pending' })], lang, makeT(lang), NOW);
      expect(hero.count).toBe(0);
      expect(hero.atLeast).toBe(false);
      expect(hero.line).toBeNull();
      expect(hero.spoken).toBe(makeT(lang)('history.summary.checkins', { count: 0 }));
    }
  });
});
