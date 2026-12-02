import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { ACCESS_DESCRIPTION_KEY, planDetailRows, planErrorBody, priceLine, sessionNotes, type PlanType, type PlanViewInput, type PlanViewT } from './planDetailsView';
import { SESSION_LAPSE_DAYS } from './sessionState';

// Story 36.8: the pure rules of the membership plan screen, with the real English and French catalogues (the same way `workoutPlanView.test.ts` builds its `t`).

function makeT(lng: 'en' | 'fr'): PlanViewT {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const LANGS = ['en', 'fr'] as const;
const NBSP = ' ';
const FR_GROUP = ' ';

function plan(overrides: Partial<PlanViewInput> = {}): PlanViewInput {
  return { planType: 'monthly', price: 25000, billingInterval: 'monthly', durationDays: 30, startDate: '2020-03-01', expiryDate: '2020-03-31', ...overrides };
}

describe('priceLine (the price per period as one sentence, the interval folded in)', () => {
  it('reads "per month" for a monthly interval and "per year" for an annual one, through formatFcfa', () => {
    expect(priceLine(plan(), 'en', makeT('en'))).toBe(`25,000${NBSP}FCFA per month`);
    expect(priceLine(plan({ billingInterval: 'annual' }), 'en', makeT('en'))).toBe(`25,000${NBSP}FCFA per year`);
  });

  it('is French with the narrow group space and the no-break space before the unit', () => {
    expect(priceLine(plan(), 'fr', makeT('fr'))).toBe(`25${FR_GROUP}000${NBSP}FCFA par mois`);
    expect(priceLine(plan({ billingInterval: 'annual' }), 'fr', makeT('fr'))).toBe(`25${FR_GROUP}000${NBSP}FCFA par an`);
  });

  it('treats any other interval as the month form, as the old screen did', () => {
    expect(priceLine(plan({ billingInterval: 'weekly' }), 'en', makeT('en'))).toBe(`25,000${NBSP}FCFA per month`);
  });

  it('a pay-per-session plan has no interval, so it reads per day whatever the interval says', () => {
    for (const interval of ['monthly', 'annual']) {
      expect(priceLine(plan({ planType: 'pay_per_session', billingInterval: interval }), 'en', makeT('en'))).toBe(`25,000${NBSP}FCFA per day`);
    }
    expect(priceLine(plan({ planType: 'pay_per_session' }), 'fr', makeT('fr'))).toBe(`25${FR_GROUP}000${NBSP}FCFA par jour`);
  });
});

describe('planDetailRows (Price per period, Duration, Active from, Expires, Access)', () => {
  it('is the five rows in order with no "Billing" row, in English and French', () => {
    for (const lang of LANGS) {
      const rows = planDetailRows(plan(), lang, makeT(lang));
      expect(rows.map((row) => row.key)).toEqual(['price', 'duration', 'activeFrom', 'expires', 'access']);
      expect(rows.every((row) => row.label !== '' && row.value !== '')).toBe(true);
    }
    const labels = planDetailRows(plan(), 'en', makeT('en')).map((row) => row.label);
    expect(labels).toEqual(['Price per period', 'Duration', 'Active from', 'Expires', 'Access']);
    expect(labels.join(' ')).not.toMatch(/billing/i);
  });

  it('joins no label to its value with a colon', () => {
    for (const lang of LANGS) {
      for (const row of planDetailRows(plan(), lang, makeT(lang))) {
        expect(row.label).not.toMatch(/:/);
        expect(row.value).not.toMatch(/^\s*:/);
      }
    }
  });

  it('puts the price sentence in the first row, the duration plural in the second, the dates through the date formatter', () => {
    const rows = planDetailRows(plan({ durationDays: 1 }), 'en', makeT('en'));
    expect(rows[0].value).toBe(`25,000${NBSP}FCFA per month`);
    expect(rows[1].value).toBe('1 day');
    expect(planDetailRows(plan({ durationDays: 30 }), 'en', makeT('en'))[1].value).toBe('30 days');
    expect(planDetailRows(plan({ durationDays: 30 }), 'fr', makeT('fr'))[1].value).toBe('30 jours');
    expect(rows[2].value).toBe('1 Mar 2020');
    expect(rows[3].value).toBe('31 Mar 2020');
    expect(planDetailRows(plan(), 'fr', makeT('fr'))[2].value).toBe('1 mars 2020');
  });

  it('reads a date-only value as the named day (no off-by-one from a time zone)', () => {
    expect(planDetailRows(plan({ startDate: '2020-12-01' }), 'en', makeT('en'))[2].value).toBe('1 Dec 2020');
    expect(planDetailRows(plan({ startDate: '2020-01-01' }), 'en', makeT('en'))[2].value).toBe('1 Jan 2020');
  });

  it('says "No fixed duration" and "No expiry" when the plan has none', () => {
    const rows = planDetailRows(plan({ durationDays: null, expiryDate: null }), 'en', makeT('en'));
    expect(rows[1].value).toBe('No fixed duration');
    expect(rows[3].value).toBe('No expiry');
    expect(planDetailRows(plan({ durationDays: null, expiryDate: null }), 'fr', makeT('fr'))[3].value).toBe("Pas d'expiration");
  });

  it('a pay-per-session plan reads "Price per day", "No fixed duration" even with a duration on file, and its own access sentence', () => {
    const rows = planDetailRows(plan({ planType: 'pay_per_session', durationDays: 30, expiryDate: null }), 'en', makeT('en'));
    expect(rows[0]).toEqual({ key: 'price', label: 'Price per day', value: `25,000${NBSP}FCFA per day` });
    expect(rows[1].value).toBe('No fixed duration');
    expect(rows[3].value).toBe('No expiry');
    expect(rows[4].value).toBe('Member pays per visit; no fixed expiry');
  });

  it('every plan type has an Access sentence in both languages', () => {
    for (const type of Object.keys(ACCESS_DESCRIPTION_KEY) as PlanType[]) {
      for (const lang of LANGS) {
        const row = planDetailRows(plan({ planType: type }), lang, makeT(lang)).find((r) => r.key === 'access');
        expect(row?.value, `${type} ${lang}`).toBeTruthy();
        expect(row?.value).not.toBe(ACCESS_DESCRIPTION_KEY[type]);
      }
    }
  });

  it('drops a row whose value is empty (an unreadable start date) instead of drawing a label alone', () => {
    const rows = planDetailRows(plan({ startDate: 'not a date' }), 'en', makeT('en'));
    expect(rows.map((row) => row.key)).toEqual(['price', 'duration', 'expires', 'access']);
  });
});

describe('sessionNotes (the two lines only a pay-per-session plan adds)', () => {
  it('is "Covers the whole day." and the lapse caption with the constant, in both languages', () => {
    expect(sessionNotes('pay_per_session', makeT('en'))).toEqual(['Covers the whole day.', `An unused paid session lapses after ${SESSION_LAPSE_DAYS} days.`]);
    expect(sessionNotes('pay_per_session', makeT('fr'))).toEqual(['Couvre toute la journée.', `Une séance payante non utilisée expire après ${SESSION_LAPSE_DAYS} jours.`]);
  });

  it('is empty for every other plan type', () => {
    for (const type of ['monthly', 'coach_inclusive', 'class_only'] as const) expect(sessionNotes(type, makeT('en'))).toEqual([]);
  });
});

describe('planErrorBody (the offline sentence only when connectivity is known to be down)', () => {
  it('is the offline sentence when not connected and the generic one otherwise, in both languages', () => {
    expect(planErrorBody(false, makeT('en'))).toBe("You're offline. Reconnect and try again.");
    expect(planErrorBody(true, makeT('en'))).toBe('Check your connection and try again.');
    expect(planErrorBody(false, makeT('fr'))).toBe('Vous êtes hors ligne. Reconnectez-vous et réessayez.');
    expect(planErrorBody(true, makeT('fr'))).toBe('Vérifiez votre connexion et réessayez.');
  });
});
