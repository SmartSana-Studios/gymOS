import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import { STATE_ROLE } from '@/constants/status-roles';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

import { amountParts, receiptRows, receiptStatus, type ReceiptT, type ReceiptView } from './paymentReceiptView';

// Story 36.8: the pure rules of the payment receipt screen, with the real English and French catalogues.

function makeT(lng: 'en' | 'fr'): ReceiptT {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options) as string;
}

const LANGS = ['en', 'fr'] as const;
const NBSP = ' ';

function receipt(overrides: Partial<ReceiptView> = {}): ReceiptView {
  return {
    amount: 25000,
    method: 'cash',
    createdAt: '2020-03-12T14:32:00',
    transactionRef: 'TX-123',
    actorName: 'Awa',
    status: 'verified',
    planName: 'Premium',
    memberName: 'Mireille',
    isRegistrationFee: false,
    isSession: false,
    sessionUsableUntil: null,
    sessionCoveredDay: null,
    ...overrides,
  };
}

const keys = (rows: { key: string }[]) => rows.map((row) => row.key);

describe('amountParts (formatFcfa split for the numeral and the unit)', () => {
  it('splits "25,000 FCFA" into digits and unit with the counts the fit rule needs', () => {
    expect(amountParts(25000, 'en')).toEqual({ value: '25,000', digits: 5, separators: 1, unit: 'FCFA' });
    expect(amountParts(120000, 'en')).toEqual({ value: '120,000', digits: 6, separators: 1, unit: 'FCFA' });
  });

  it('is French with the narrow no-break group space', () => {
    expect(amountParts(25000, 'fr')).toEqual({ value: '25 000', digits: 5, separators: 1, unit: 'FCFA' });
  });

  it('counts two separators for a million, none below a thousand, and keeps a zero', () => {
    expect(amountParts(12345678, 'en')).toEqual({ value: '12,345,678', digits: 8, separators: 2, unit: 'FCFA' });
    expect(amountParts(500, 'en')).toEqual({ value: '500', digits: 3, separators: 0, unit: 'FCFA' });
    expect(amountParts(0, 'en')).toEqual({ value: '0', digits: 1, separators: 0, unit: 'FCFA' });
  });

  it('is the one formatter: value plus a no-break space plus the unit is exactly formatFcfa', async () => {
    const { formatFcfa } = await import('./localeFormat');
    for (const lang of LANGS) {
      const parts = amountParts(7500, lang);
      expect(`${parts?.value}${NBSP}${parts?.unit}`).toBe(formatFcfa(7500, lang));
    }
  });

  it('is null for an amount that is not a number (no amount block)', () => {
    expect(amountParts(Number.NaN, 'en')).toBeNull();
    expect(amountParts(Number.POSITIVE_INFINITY, 'fr')).toBeNull();
  });
});

describe('receiptStatus (the chip role and word)', () => {
  it('a flagged SESSION payment reads "Failed" and a flagged SUBSCRIPTION payment "Flagged", both danger', () => {
    for (const lang of LANGS) {
      const t = makeT(lang);
      const session = receiptStatus({ isSession: true, status: 'flagged' }, t);
      const subscription = receiptStatus({ isSession: false, status: 'flagged' }, t);
      expect(session.role).toBe('danger');
      expect(subscription.role).toBe('danger');
      expect(session.label).toBe(lang === 'en' ? 'Failed' : 'Échoué');
      expect(subscription.label).toBe(lang === 'en' ? 'Flagged' : 'Signalé');
    }
  });

  it('keeps the word and the role of pending, processing and verified', () => {
    const t = makeT('en');
    expect(receiptStatus({ isSession: false, status: 'verified' }, t)).toEqual({ role: STATE_ROLE.verified, label: 'Verified' });
    expect(receiptStatus({ isSession: false, status: 'pending' }, t)).toEqual({ role: STATE_ROLE.pending, label: 'Pending' });
    expect(receiptStatus({ isSession: true, status: 'processing' }, t)).toEqual({ role: STATE_ROLE.processing, label: 'Processing' });
  });

  it('shows an unknown status as itself in the neutral role', () => {
    expect(receiptStatus({ isSession: false, status: 'refunded' }, makeT('en'))).toEqual({ role: 'neutral', label: 'refunded' });
  });
});

describe('receiptRows (each row only when the record has the field)', () => {
  it('a subscription payment is Plan, Method, Date and time, Reference, Recorded by, Member, in order', () => {
    const rows = receiptRows(receipt(), 'en', makeT('en'));
    expect(keys(rows)).toEqual(['subject', 'method', 'dateTime', 'reference', 'actor', 'member']);
    expect(rows.map((row) => row.label)).toEqual(['Plan', 'Method', 'Date and time', 'Reference', 'Recorded by', 'Member']);
    expect(rows.map((row) => row.value)).toEqual(['Premium', 'Cash', '12 Mar 2020 at 2:32 PM', 'TX-123', 'Awa', 'Mireille']);
  });

  it('is French: labels, the method word, the date and the 24-hour time', () => {
    const rows = receiptRows(receipt(), 'fr', makeT('fr'));
    expect(rows.map((row) => row.label)).toEqual(['Forfait', 'Méthode', 'Date et heure', 'Référence', 'Enregistré par', 'Membre']);
    expect(rows[1].value).toBe('Espèces');
    expect(rows[2].value).toBe('12 mars 2020 à 14:32');
  });

  it('says mobile_money (what the in-app payments are written with) in words in both languages, and prints an unknown token as written', () => {
    expect(receiptRows(receipt({ method: 'mobile_money' }), 'en', makeT('en'))[1].value).toBe('Mobile money');
    expect(receiptRows(receipt({ method: 'mobile_money' }), 'fr', makeT('fr'))[1].value).toBe('Mobile money');
    expect(receiptRows(receipt({ method: 'wave' }), 'en', makeT('en'))[1].value).toBe('wave');
  });

  it('joins no label to its value with a colon and builds no sentence by concatenation', () => {
    for (const lang of LANGS) {
      for (const row of receiptRows(receipt({ isSession: true, sessionUsableUntil: '2020-03-19' }), lang, makeT(lang))) {
        expect(row.label).not.toMatch(/:/);
      }
    }
  });

  it('a plan with no name reads "Plan unavailable"', () => {
    expect(receiptRows(receipt({ planName: null }), 'en', makeT('en'))[0].value).toBe('Plan unavailable');
  });

  it('a registration fee is a "For" row that says "Registration fee", whatever else the receipt holds', () => {
    const row = receiptRows(receipt({ isRegistrationFee: true, isSession: true }), 'en', makeT('en'))[0];
    expect(row).toEqual({ key: 'subject', label: 'For', value: 'Registration fee' });
    expect(receiptRows(receipt({ isRegistrationFee: true }), 'fr', makeT('fr'))[0]).toEqual({ key: 'subject', label: 'Pour', value: "Frais d'inscription" });
  });

  it('a paid session is one catalogue message with the plan name as a parameter, replacing the template-string join', () => {
    expect(receiptRows(receipt({ isSession: true }), 'en', makeT('en'))[0]).toEqual({ key: 'subject', label: 'For', value: 'Paid session — Premium' });
    expect(receiptRows(receipt({ isSession: true }), 'fr', makeT('fr'))[0]).toEqual({ key: 'subject', label: 'Pour', value: 'Séance — Premium' });
    expect(receiptRows(receipt({ isSession: true, planName: null }), 'en', makeT('en'))[0].value).toBe('Paid session');
  });

  it('an unused session shows "Use by", a used one "Used on", and a subscription payment neither', () => {
    const unused = receiptRows(receipt({ isSession: true, sessionUsableUntil: '2020-03-19' }), 'en', makeT('en'));
    expect(keys(unused)).toEqual(['subject', 'method', 'dateTime', 'reference', 'actor', 'useBy', 'member']);
    expect(unused.find((row) => row.key === 'useBy')).toEqual({ key: 'useBy', label: 'Use by', value: '19 Mar 2020' });
    const used = receiptRows(receipt({ isSession: true, sessionUsableUntil: '2020-03-19', sessionCoveredDay: '2020-03-14' }), 'en', makeT('en'));
    expect(keys(used)).toEqual(['subject', 'method', 'dateTime', 'reference', 'actor', 'usedOn', 'member']);
    expect(used.find((row) => row.key === 'usedOn')).toEqual({ key: 'usedOn', label: 'Used on', value: '14 Mar 2020' });
    const notSession = receiptRows(receipt({ sessionUsableUntil: '2020-03-19', sessionCoveredDay: '2020-03-14' }), 'en', makeT('en'));
    expect(keys(notSession)).not.toContain('useBy');
    expect(keys(notSession)).not.toContain('usedOn');
    expect(keys(receiptRows(receipt({ isSession: true }), 'en', makeT('en')))).not.toContain('useBy');
  });

  it('an empty reference says "No reference", in both languages', () => {
    for (const reference of [null, '', '   ']) {
      expect(receiptRows(receipt({ transactionRef: reference }), 'en', makeT('en')).find((row) => row.key === 'reference')?.value).toBe('No reference');
    }
    expect(receiptRows(receipt({ transactionRef: null }), 'fr', makeT('fr')).find((row) => row.key === 'reference')?.value).toBe('Aucune référence');
  });

  it('shows the gym name for a support record and no row at all when nobody recorded the payment', () => {
    expect(receiptRows(receipt({ actorName: 'Smart Gym' }), 'en', makeT('en')).find((row) => row.key === 'actor')?.value).toBe('Smart Gym');
    expect(keys(receiptRows(receipt({ actorName: null }), 'en', makeT('en')))).not.toContain('actor');
  });

  it('an unknown method shows as the raw string', () => {
    expect(receiptRows(receipt({ method: 'crypto' }), 'en', makeT('en')).find((row) => row.key === 'method')?.value).toBe('crypto');
    expect(receiptRows(receipt({ method: 'orange_money' }), 'en', makeT('en')).find((row) => row.key === 'method')?.value).toBe('Orange Money');
  });

  it('drops the date row for an unreadable date rather than showing a label alone', () => {
    expect(keys(receiptRows(receipt({ createdAt: 'nope' }), 'en', makeT('en')))).not.toContain('dateTime');
  });
});
