import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { durationText, isAnnual, onboardingPlanErrorBody, onboardingPlanView, planPrice, type OnboardingPlanInput, type OnboardingPlanT } from './onboardingPlanView';

// Story 37.7 (MA-08): the pure rules of the onboarding plan step, through the real English and French catalogues.

function makeT(lng: 'en' | 'fr'): OnboardingPlanT {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options as never) as unknown as string;
}

const tEn = makeT('en');
const tFr = makeT('fr');
const NOW = new Date(2026, 11, 2);
const NBSP = ' ';

function plan(overrides: Partial<OnboardingPlanInput> = {}): OnboardingPlanInput {
  return {
    planName: 'Monthly Gold',
    planType: 'monthly',
    price: 25000,
    currency: 'XAF',
    billingInterval: 'monthly',
    durationDays: 30,
    startDate: '2026-10-12',
    expiryDate: '2026-11-11',
    ...overrides,
  };
}

const values = (rows: { key: string; value: string }[]) => Object.fromEntries(rows.map((row) => [row.key, row.value]));

describe('onboardingPlanView, a monthly plan', () => {
  const view = onboardingPlanView(plan(), 'en', tEn, NOW);

  it('is the name, the price as one string, the period and the spoken amount', () => {
    expect(view.name).toBe('Monthly Gold');
    expect(view.price).toBe(`25,000${NBSP}FCFA`);
    expect(view.period).toBe('per month');
    expect(view.spoken).toBe('25,000 francs CFA per month');
  });

  it('has the three rows in order, each a separate label and value (no colon join)', () => {
    expect(view.rows.map((row) => row.key)).toEqual(['duration', 'activeFrom', 'expires']);
    expect(view.rows.map((row) => row.label)).toEqual(['Duration', 'Active from', 'Expires']);
    expect(view.rows.map((row) => row.value)).toEqual(['30 days', '12 Oct', '11 Nov']);
    for (const row of view.rows) expect(row.label + row.value).not.toMatch(/:/);
  });

  it('never prints the currency code or the old suffix', () => {
    expect(view.price).not.toMatch(/XAF|\//);
    expect(view.period).not.toMatch(/\//);
  });
});

describe('onboardingPlanView, the interval', () => {
  it('an annual plan is per year, spoken per year', () => {
    const view = onboardingPlanView(plan({ billingInterval: 'annual', price: 120000 }), 'en', tEn, NOW);
    expect(view.period).toBe('per year');
    expect(view.spoken).toBe('120,000 francs CFA per year');
    expect(view.price).toBe(`120,000${NBSP}FCFA`);
  });

  it('anything that is not annual reads per month, as the screen always did', () => {
    expect(isAnnual('annual')).toBe(true);
    for (const interval of ['monthly', 'weekly', '', 'one_time']) expect(isAnnual(interval)).toBe(false);
    expect(onboardingPlanView(plan({ billingInterval: 'weekly' }), 'en', tEn, NOW).period).toBe('per month');
  });
});

describe('onboardingPlanView, the duration row', () => {
  it('a pay-per-session plan has no fixed duration, whatever its days', () => {
    const view = onboardingPlanView(plan({ planType: 'pay_per_session', durationDays: 1, expiryDate: null }), 'en', tEn, NOW);
    expect(values(view.rows).duration).toBe('No fixed duration');
  });

  it('a null durationDays has no fixed duration', () => {
    expect(values(onboardingPlanView(plan({ durationDays: null }), 'en', tEn, NOW).rows).duration).toBe('No fixed duration');
  });

  it('one day is singular, many are plural, in both languages', () => {
    expect(durationText('monthly', 1, tEn)).toBe('1 day');
    expect(durationText('monthly', 7, tEn)).toBe('7 days');
    expect(durationText('monthly', 1, tFr)).toBe('1 jour');
    expect(durationText('monthly', 7, tFr)).toBe('7 jours');
  });
});

describe('onboardingPlanView, the expiry row', () => {
  it('a null expiry reads "No expiry" ("Pas d\'expiration")', () => {
    expect(values(onboardingPlanView(plan({ expiryDate: null }), 'en', tEn, NOW).rows).expires).toBe('No expiry');
    expect(values(onboardingPlanView(plan({ expiryDate: null }), 'fr', tFr, NOW).rows).expires).toBe("Pas d'expiration");
  });

  it('a date in another year carries the year, a date this year does not', () => {
    const rows = values(onboardingPlanView(plan({ startDate: '2026-12-01', expiryDate: '2027-01-01' }), 'en', tEn, NOW).rows);
    expect(rows.activeFrom).toBe('1 Dec');
    expect(rows.expires).toBe('1 Jan 2027');
  });

  it('a date-only string is the calendar day it says, never a day earlier (the local-component rule of the old screen, kept)', () => {
    // The first day of a month is the case a negative offset used to roll back into the previous month.
    const rows = values(onboardingPlanView(plan({ startDate: '2026-03-01', expiryDate: '2026-03-31' }), 'en', tEn, new Date(2026, 5, 1)).rows);
    expect(rows.activeFrom).toBe('1 Mar');
    expect(rows.expires).toBe('31 Mar');
  });
});

describe('onboardingPlanView, French', () => {
  const view = onboardingPlanView(plan(), 'fr', tFr, NOW);

  it('groups with a space, keeps the no-break space before the unit and says par mois', () => {
    expect(view.price).toMatch(/^25\s000 FCFA$/);
    expect(view.price.endsWith(`${NBSP}FCFA`)).toBe(true);
    expect(view.period).toBe('par mois');
  });

  it('has French labels and French dates', () => {
    expect(view.rows.map((row) => row.label)).toEqual(['Durée', 'Actif depuis', 'Expire']);
    expect(values(view.rows).activeFrom).toBe('12 octobre');
  });

  it('is spoken in French from the catalog', () => {
    expect(view.spoken).toMatch(/^25\s000 francs CFA par mois$/);
    expect(onboardingPlanView(plan({ billingInterval: 'annual' }), 'fr', tFr, NOW).spoken).toMatch(/par an$/);
  });
});

describe('a currency that is not the CFA franc', () => {
  it('keeps its own code, with grouped digits and a no-break space', () => {
    expect(planPrice(25000, 'USD', 'en')).toBe(`25,000${NBSP}USD`);
    expect(planPrice(25000, 'usd', 'en')).toBe(`25,000${NBSP}USD`);
    const view = onboardingPlanView(plan({ currency: 'EUR' }), 'en', tEn, NOW);
    expect(view.price).toBe(`25,000${NBSP}EUR`);
    expect(view.spoken).toBe(`25,000${NBSP}EUR per month`);
  });

  it('XAF, XOF and an empty code are the CFA franc', () => {
    for (const code of ['XAF', 'XOF', 'xaf', ' XOF ', '']) expect(planPrice(25000, code, 'en')).toBe(`25,000${NBSP}FCFA`);
  });

  it('a price that is not a number is empty text, never "NaN"', () => {
    expect(planPrice(Number.NaN, 'USD', 'en')).toBe('');
    expect(planPrice(Number.NaN, 'XAF', 'en')).toBe('');
  });
});

describe('onboardingPlanErrorBody', () => {
  it('is the generic sentence while connected and the offline sentence while not, in both languages, never "Network error"', () => {
    expect(onboardingPlanErrorBody(true, tEn)).toBe('Check your connection and try again.');
    expect(onboardingPlanErrorBody(false, tEn)).toBe("You're offline. Reconnect and try again.");
    expect(onboardingPlanErrorBody(true, tFr)).toBe('Vérifiez votre connexion et réessayez.');
    expect(onboardingPlanErrorBody(false, tFr)).not.toBe(onboardingPlanErrorBody(true, tFr));
    for (const t of [tEn, tFr]) expect(onboardingPlanErrorBody(false, t) + onboardingPlanErrorBody(true, t)).not.toMatch(/network error/i);
  });
});

describe('the catalog keys the view and the screen read', () => {
  type Node = { [key: string]: string | Node };
  const lookup = (tree: Node, key: string) => key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Node)[part] : undefined), tree);
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it.each([
    'onboarding.plan.perMonth',
    'onboarding.plan.perYear',
    'onboarding.plan.durationLabel',
    'onboarding.plan.activeFromLabel',
    'onboarding.plan.expiresLabel',
    'onboarding.plan.noExpiry',
    'onboarding.plan.noFixedDuration',
    'onboarding.plan.priceSpokenPerMonth',
    'onboarding.plan.priceSpokenPerYear',
    'onboarding.plan.errorNoPlanAssigned',
    'onboarding.plan.errorSaveFailed',
    'onboarding.plan.note',
    'plan.errorLoadTitle',
    'plan.errorLoadFailed',
    'plan.errorLoadOffline',
    'profile.logOut',
    'profile.logOutConfirmTitle',
  ])('%s exists in en and fr with the same placeholders', (key) => {
    const english = lookup(en as unknown as Node, key);
    const french = lookup(fr as unknown as Node, key);
    expect(typeof english, key).toBe('string');
    expect(typeof french, key).toBe('string');
    expect(holes(french as string)).toEqual(holes(english as string));
  });

  it('the spoken keys take the amount as their one parameter', () => {
    expect(holes((en as unknown as { onboarding: { plan: Node } }).onboarding.plan.priceSpokenPerMonth as string)).toEqual(['amount']);
    expect(holes((fr as unknown as { onboarding: { plan: Node } }).onboarding.plan.priceSpokenPerYear as string)).toEqual(['amount']);
  });

  it('the colon-join date keys are gone', () => {
    const plan = (en as unknown as { onboarding: { plan: Node } }).onboarding.plan;
    expect(Object.keys(plan)).not.toContain('activeFrom');
    expect(Object.keys(plan)).not.toContain('expires');
    expect(Object.keys(plan)).not.toContain('errorLoadFailed');
  });
});
