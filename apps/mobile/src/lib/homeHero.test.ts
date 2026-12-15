import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import { STATUS_COLORS, type BadgeStatus } from '@/constants/subscription-status';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { buildHomeHero, HERO_STATUS_ICON, MAX_QUIET_ACTIONS, type HeroActionId, type HomeHeroInput } from './homeHero';
import { deriveHomeActions } from './homeView';
import type { ChargingContext, SessionsLine } from './sessionState';
import type { TFn } from './weeklyGoalSheet';

// Story 34.4: the hero view model, every row of the UX-DR119 table for both Mobile Money states. The fake translator keeps the key and its values in the
// string so a rule can be read off it; the real-catalogue block below proves the keys exist in both languages.

const t: TFn = (key, options) => (options ? `${key}|${JSON.stringify(options)}` : key);

const STATUSES: BadgeStatus[] = ['active', 'expiring_soon', 'grace_period', 'expired', 'no_plan'];

const charged: ChargingContext = { chargingEnabled: true, planType: 'pay_per_session', planPrice: 1000, planCurrency: 'XOF', subscriptionStatus: 'active', timezone: 'UTC' };
const exempt: ChargingContext = { ...charged, chargingEnabled: false };
const covered: SessionsLine = { tone: 'success', usableCount: 0, soonestUsableUntil: null, coveredToday: true };
const usable: SessionsLine = { tone: 'neutral', usableCount: 3, soonestUsableUntil: '2026-12-10T10:00:00Z', coveredToday: false };
const none: SessionsLine = { tone: 'info', usableCount: 0, soonestUsableUntil: null, coveredToday: false };

function hero(over: Partial<HomeHeroInput> = {}) {
  return buildHomeHero({
    badgeStatus: 'active',
    planName: 'Monthly',
    expiryDate: '2099-01-01',
    dayCount: 20,
    taraMoneyConnected: true,
    chargingCtx: exempt,
    sessionsLine: null,
    engagementGate: 'on',
    streakWeeks: null,
    locale: 'en',
    t,
    ...over,
  });
}

const ids = (view: ReturnType<typeof hero>) => [view.primary.id, ...view.quiet.map((a) => a.id)];

describe('Active', () => {
  it('gate on with a streak: success chip, the weeks numeral, primary Check in, quiet View plan', () => {
    const view = hero({ streakWeeks: 12 });
    expect(view.chip).toEqual({ role: 'success', icon: 'check-circle', label: 'home.status.active' });
    expect(view.largest).toEqual({
      kind: 'numeral',
      unit: 'weeks',
      value: 12,
      caption: 'home.hero.weeksCaption|{"count":12}',
      spoken: 'engage.streak.weeks|{"count":12}',
    });
    expect(view.planName).toBe('Monthly');
    expect(view.primary).toEqual({ id: 'checkIn', label: 'home.checkIn' });
    expect(view.quiet.map((a) => a.id)).toEqual(['viewPlan']);
  });

  it('gate off: the days-left numeral even with a streak, never the weeks', () => {
    const view = hero({ engagementGate: 'off', streakWeeks: 12 });
    expect(view.largest).toMatchObject({ kind: 'numeral', unit: 'days', value: 20, spoken: 'home.expiresInDays|{"count":20}' });
    expect(hero({ engagementGate: 'unknown', streakWeeks: 12 }).largest).toMatchObject({ unit: 'days' });
  });

  it('no streak: the days-left numeral, primary Check in', () => {
    const view = hero();
    expect(view.largest).toMatchObject({ kind: 'numeral', unit: 'days', value: 20, caption: 'home.hero.daysCaption|{"count":20}' });
    expect(view.primary.id).toBe('checkIn');
    expect(view.sentence).toContain('home.expiresOn');
  });

  it('the expiry date reaches the sentence as the short date in the member\'s language (38 review, 2026-12-15)', () => {
    expect(hero({ locale: 'en' }).sentence).toContain('1 Jan 2099');
    expect(hero({ locale: 'fr' }).sentence).toContain('1 janvier 2099');
  });

  it('no expiry: the plan name is the headline and is not repeated above it', () => {
    const view = hero({ expiryDate: null, dayCount: null });
    expect(view.largest).toEqual({ kind: 'headline', text: 'Monthly' });
    expect(view.planName).toBeNull();
    expect(view.sentence).toBeNull();
  });

  it('no expiry and no plan name: the status word is the headline', () => {
    const view = hero({ expiryDate: null, dayCount: null, planName: null });
    expect(view.largest).toEqual({ kind: 'headline', text: 'home.status.active' });
    expect(view.planName).toBeNull();
    expect(hero({ expiryDate: null, dayCount: null, planName: '  ' }).largest).toEqual({ kind: 'headline', text: 'home.status.active' });
  });

  it('never a zero: a streak of 0, a day count of 0 or below, and a null count fall to the headline', () => {
    expect(hero({ streakWeeks: 0 }).largest).toMatchObject({ unit: 'days' });
    for (const dayCount of [0, -4, null]) {
      const view = hero({ dayCount, streakWeeks: 0 });
      expect(view.largest.kind).toBe('headline');
    }
  });

  it('a fractional, NaN or infinite streak is not drawn as a numeral', () => {
    for (const streakWeeks of [2.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(hero({ streakWeeks }).largest, String(streakWeeks)).toMatchObject({ unit: 'days' });
  });
});

describe('Expiring soon', () => {
  it('Mobile Money connected: warning chip with the clock, days-left numeral, primary Renew, quiet Check in then View plan', () => {
    const view = hero({ badgeStatus: 'expiring_soon', dayCount: 5 });
    expect(view.chip).toEqual({ role: 'warning', icon: 'clock', label: 'home.status.expiringSoon' });
    expect(view.largest).toMatchObject({ kind: 'numeral', unit: 'days', value: 5 });
    expect(view.primary.id).toBe('renew');
    expect(view.quiet.map((a) => a.id)).toEqual(['checkIn', 'viewPlan']);
  });

  it('Mobile Money not connected: primary Check in, quiet See front desk then View plan', () => {
    const view = hero({ badgeStatus: 'expiring_soon', dayCount: 5, taraMoneyConnected: false });
    expect(view.primary.id).toBe('checkIn');
    expect(view.quiet.map((a) => a.id)).toEqual(['seeFrontDesk', 'viewPlan']);
  });

  it('a streak never replaces the days left here, and a day count of 0 shows the plan name', () => {
    expect(hero({ badgeStatus: 'expiring_soon', dayCount: 5, streakWeeks: 12 }).largest).toMatchObject({ unit: 'days', value: 5 });
    const today = hero({ badgeStatus: 'expiring_soon', dayCount: 0 });
    expect(today.largest).toEqual({ kind: 'headline', text: 'Monthly' });
    expect(today.sentence).toContain('home.expiresOn');
  });
});

describe('Grace period', () => {
  it('Mobile Money connected: warning chip with the warning glyph, the headline, primary Renew, Check in stays quiet', () => {
    const view = hero({ badgeStatus: 'grace_period', dayCount: 3 });
    expect(view.chip).toEqual({ role: 'warning', icon: 'warning', label: 'home.status.gracePeriod' });
    expect(view.largest).toEqual({ kind: 'headline', text: 'home.hero.graceHeadline' });
    expect(view.primary.id).toBe('renew');
    expect(view.quiet.map((a) => a.id)).toEqual(['checkIn', 'viewPlan']);
    expect(view.sentence).toBe('home.expiresInDays|{"count":3}');
  });

  it('not connected: primary See front desk, Check in stays quiet', () => {
    const view = hero({ badgeStatus: 'grace_period', taraMoneyConnected: false });
    expect(view.primary.id).toBe('seeFrontDesk');
    expect(view.quiet.map((a) => a.id)).toEqual(['checkIn', 'viewPlan']);
  });

  it('with no day count the sentence is the expiry date, and with no expiry there is none', () => {
    expect(hero({ badgeStatus: 'grace_period', dayCount: 0 }).sentence).toContain('home.expiresOn');
    expect(hero({ badgeStatus: 'grace_period', expiryDate: null, dayCount: null }).sentence).toBeNull();
  });
});

describe('Expired', () => {
  it('danger chip with the x-circle, the expired note as the headline, no Check in, either way', () => {
    for (const tara of [true, false]) {
      const view = hero({ badgeStatus: 'expired', taraMoneyConnected: tara });
      expect(view.chip).toEqual({ role: 'danger', icon: 'x-circle', label: 'home.status.expired' });
      expect(view.largest).toEqual({ kind: 'headline', text: 'home.expiredNote' });
      expect(view.primary.id).toBe(tara ? 'renew' : 'seeFrontDesk');
      expect(view.quiet.map((a) => a.id)).toEqual(['viewPlan']);
      expect(ids(view)).not.toContain('checkIn');
    }
  });
});

describe('No plan', () => {
  it('neutral chip, the no-plan headline, primary Check in', () => {
    const view = hero({ badgeStatus: 'no_plan', planName: null, expiryDate: null, dayCount: null });
    expect(view.chip).toEqual({ role: 'neutral', icon: 'info', label: 'home.status.noPlan' });
    expect(view.largest).toEqual({ kind: 'headline', text: 'home.noPlanNote' });
    expect(view.primary.id).toBe('checkIn');
    expect(view.quiet.map((a) => a.id)).toEqual(['viewPlan']);
    expect(view.planName).toBeNull();
  });
});

describe('Guest', () => {
  const guest = (sessionsLine: SessionsLine, over: Partial<HomeHeroInput> = {}) =>
    hero({ chargingCtx: charged, sessionsLine, expiryDate: null, dayCount: null, planName: 'Pay per session plan', ...over });

  it('covered today: the success "Today covered" chip', () => {
    const view = guest(covered);
    expect(view.chip).toEqual({ role: 'success', icon: 'check-circle', label: 'home.sessions.coveredToday' });
    expect(view.primary.id).toBe('checkIn');
  });

  it('usable sessions: the neutral "Pay per session" chip with the ticket, the sessions numeral, primary Check in', () => {
    const view = guest(usable);
    expect(view.chip).toEqual({ role: 'neutral', icon: 'ticket', label: 'home.hero.payPerSession' });
    expect(view.largest).toMatchObject({ kind: 'numeral', unit: 'sessions', value: 3, caption: 'home.hero.sessionsCaption|{"count":3}' });
    expect(view.primary.id).toBe('checkIn');
    expect(view.quiet.map((a) => a.id)).toEqual(['viewPlan']);
  });

  it('none, Mobile Money connected: the info chip, the headline, primary "Pay for a session", Check in quiet', () => {
    const view = guest(none);
    expect(view.chip).toEqual({ role: 'info', icon: 'ticket', label: 'home.hero.payPerSession' });
    expect(view.largest).toEqual({ kind: 'headline', text: 'home.hero.payPerSessionHeadline' });
    expect(view.primary).toEqual({ id: 'paySession', label: 'home.paySession' });
    expect(view.quiet.map((a) => a.id)).toEqual(['checkIn', 'viewPlan']);
  });

  it('none, Mobile Money not connected: primary Check in and no pay action', () => {
    const view = guest(none, { taraMoneyConnected: false });
    expect(view.primary.id).toBe('checkIn');
    expect(ids(view)).not.toContain('paySession');
  });

  it('"Pay for a session" is never primary with a usable session or cover today', () => {
    expect(guest(usable).primary.id).not.toBe('paySession');
    expect(guest(covered).primary.id).not.toBe('paySession');
  });

  it('a charged member who is expired or has no plan reads as that state, not as a guest', () => {
    expect(guest(none, { badgeStatus: 'expired' }).chip.label).toBe('home.status.expired');
    expect(guest(none, { badgeStatus: 'no_plan' }).chip.label).toBe('home.status.noPlan');
  });
});

describe('every state', () => {
  const contexts = [null, exempt, charged, { ...charged, subscriptionStatus: 'expired' as const }];
  const lines: (SessionsLine | null)[] = [null, covered, usable, none];
  const combos = STATUSES.flatMap((badgeStatus) =>
    [true, false].flatMap((taraMoneyConnected) =>
      contexts.flatMap((chargingCtx) =>
        lines.flatMap((sessionsLine) =>
          [0, 4, null].flatMap((dayCount) => [null, 6].map((streakWeeks) => ({ badgeStatus, taraMoneyConnected, chargingCtx, sessionsLine, dayCount, streakWeeks }))),
        ),
      ),
    ),
  );

  it('has at most two quiet actions, in every state', () => {
    expect(combos.length).toBeGreaterThan(400);
    for (const combo of combos) expect(hero(combo).quiet.length, JSON.stringify(combo)).toBeLessThanOrEqual(MAX_QUIET_ACTIONS);
  });

  it('keeps every action that exists today reachable (View plan is the only one a state with four may drop), and never repeats one', () => {
    for (const combo of combos) {
      const view = hero(combo);
      const shown = ids(view);
      expect(new Set(shown).size, JSON.stringify(combo)).toBe(shown.length);
      const today = deriveHomeActions(combo);
      const expected: HeroActionId[] = [];
      if (today.showSessionPay) expected.push('paySession');
      if (today.showRenewCta) expected.push(combo.taraMoneyConnected ? 'renew' : 'seeFrontDesk');
      if (today.showCheckInAction) expected.push('checkIn');
      for (const id of expected) expect(shown, `${id} in ${JSON.stringify(combo)}`).toContain(id);
      if (expected.length < 3) expect(shown).toContain('viewPlan');
      // Nothing is offered that does not exist today.
      for (const id of shown) if (id !== 'viewPlan') expect(expected).toContain(id);
    }
  });

  it('only an expired plan is red, and the largest element is never a zero', () => {
    for (const combo of combos) {
      const view = hero(combo);
      const expiredShown = view.chip.role === 'danger';
      expect(expiredShown, JSON.stringify(combo)).toBe(combo.badgeStatus === 'expired');
      if (view.largest.kind === 'numeral') expect(view.largest.value).toBeGreaterThanOrEqual(1);
    }
  });

  it('draws the weeks only with the gate on, an active plan and a streak of at least 1', () => {
    for (const combo of combos) {
      for (const engagementGate of ['on', 'off', 'unknown'] as const) {
        const view = hero({ ...combo, engagementGate });
        const weeks = view.largest.kind === 'numeral' && view.largest.unit === 'weeks';
        const guest = combo.sessionsLine !== null && combo.badgeStatus === 'active';
        expect(weeks, JSON.stringify({ ...combo, engagementGate })).toBe(engagementGate === 'on' && combo.badgeStatus === 'active' && !guest && combo.streakWeeks !== null);
      }
    }
  });

  it('uses the chip glyph table and the status roles', () => {
    expect(HERO_STATUS_ICON).toEqual({ active: 'check-circle', expiring_soon: 'clock', grace_period: 'warning', expired: 'x-circle', no_plan: 'info' });
    for (const status of STATUSES) if (status !== 'expired') expect(STATUS_COLORS[status]).not.toBe('danger');
  });
});

describe('the words come from both catalogues', () => {
  for (const lng of ['en', 'fr'] as const) {
    const i18n = createInstance();
    void i18n.init({ lng, fallbackLng: false, resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
    const real: TFn = (key, options) => i18n.t(key, options) as string;
    const missing: string[] = [];
    const strict: TFn = (key, options) => {
      if (!i18n.exists(key, options)) missing.push(key);
      return real(key, options);
    };

    it(`${lng}: every string the hero builds exists, with no key or placeholder left in it`, () => {
      const inputs: Partial<HomeHeroInput>[] = [
        { streakWeeks: 1 },
        { streakWeeks: 12 },
        {},
        { dayCount: 1 },
        { badgeStatus: 'expiring_soon', dayCount: 1 },
        { badgeStatus: 'expiring_soon', dayCount: 9 },
        { badgeStatus: 'grace_period', dayCount: 2 },
        { badgeStatus: 'grace_period', dayCount: 1, taraMoneyConnected: false },
        { badgeStatus: 'expired' },
        { badgeStatus: 'no_plan', expiryDate: null, dayCount: null },
        { chargingCtx: charged, sessionsLine: covered },
        { chargingCtx: charged, sessionsLine: usable },
        { chargingCtx: charged, sessionsLine: { ...usable, usableCount: 1 } },
        { chargingCtx: charged, sessionsLine: none },
      ];
      for (const input of inputs) {
        const view = hero({ ...input, locale: lng, t: strict });
        const strings = [view.chip.label, view.planName, view.sentence, view.primary.label, ...view.quiet.map((a) => a.label)];
        if (view.largest.kind === 'numeral') strings.push(view.largest.caption, view.largest.spoken);
        else strings.push(view.largest.text);
        for (const text of strings) {
          if (text === null) continue;
          expect(text, JSON.stringify(input)).not.toMatch(/\{\{|\bhome\.|\bengage\./);
          expect(text.trim()).not.toBe('');
        }
        expect(view.sentence ?? '').not.toMatch(/!/);
      }
      expect(missing).toEqual([]);
    });
  }

  it('reads the plurals in each language: one, other', () => {
    const make = (lng: 'en' | 'fr'): TFn => {
      const i18n = createInstance();
      void i18n.init({ lng, fallbackLng: false, resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
      return (key, options) => i18n.t(key, options) as string;
    };
    const english = hero({ t: make('en'), dayCount: 1, streakWeeks: null });
    expect(english.largest).toMatchObject({ caption: 'day left', spoken: 'Expires in 1 day' });
    expect(hero({ t: make('en'), dayCount: 20 }).largest).toMatchObject({ caption: 'days left', spoken: 'Expires in 20 days' });
    expect(hero({ t: make('en'), streakWeeks: 12 }).largest).toMatchObject({ caption: 'weeks in a row', spoken: '12 weeks in a row' });
    expect(hero({ t: make('fr'), streakWeeks: 1 }).largest).toMatchObject({ caption: "semaine d'affilée", spoken: "1 semaine d'affilée" });
    expect(hero({ t: make('fr'), dayCount: 20 }).largest).toMatchObject({ caption: 'jours restants', spoken: 'Expire dans 20 jours' });
    expect(hero({ t: make('en'), chargingCtx: charged, sessionsLine: usable }).largest).toMatchObject({ caption: 'sessions' });
    expect(hero({ t: make('en'), badgeStatus: 'grace_period' }).largest).toEqual({ kind: 'headline', text: 'You can still check in' });
  });
});
