import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 32.10 AC 5 (UX-DR153): the Voice and Tone rules of EXPERIENCE.md as a test over the English and French catalogues. A member-facing string has no
// exclamation mark, no loss word ("Streak lost", "0 weeks"), no game word (unlock, level up) and no billing word; and no key builds a sentence from a
// prefix and a suffix. Today's offenders sit in a shrinking allowlist: the test fails on any offender that is not on it, and fails on an allowlist entry
// that no longer offends, so the list can only get shorter. Stories 34.4, 34.6, 36.8 and 36.11 each remove their own keys; Story 38.4 checks that nothing
// but the owner-ruled `engage.badges.grantsNothing` is left.

const load = (name: 'en' | 'fr'): Record<string, unknown> =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../locales/${name}.json`, import.meta.url)), 'utf8'));

function flatten(tree: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(tree)) {
    const key = prefix === '' ? name : `${prefix}.${name}`;
    if (typeof value === 'string') out[key] = value;
    else if (value !== null && typeof value === 'object') Object.assign(out, flatten(value as Record<string, unknown>, key));
  }
  return out;
}

export type Rule = 'exclamation' | 'loss' | 'game' | 'billing' | 'prefix-suffix';

const VALUE_RULES: readonly { rule: Exclude<Rule, 'prefix-suffix'>; pattern: RegExp }[] = [
  { rule: 'exclamation', pattern: /!/ },
  // Loss language: a lost or broken streak, a zero count, a missed day said to the member.
  {
    rule: 'loss',
    pattern: /\bstreak (lost|broken)\b|\b0 weeks?\b|\bstreak: 0\b|\byou (missed|lost)\b|série (perdue|brisée)|\b0 semaines?\b|vous avez (manqué|perdu)/i,
  },
  // Game words: unlock, level up.
  { rule: 'game', pattern: /\bunlock(s|ed|ing)?\b|\blevel(s|ed|ing)? up\b|\bdébloqu\w*|\bniveau supérieur\b/i },
  // Billing and dunning words to a member.
  {
    rule: 'billing',
    pattern: /\b(billing|unpaid|overdue|dunning|invoices?|invoiced|owes?|outstanding balance)\b|\b(facturation|facturée?s?|impayée?s?|arriérés?)\b|en retard de paiement|solde dû/i,
  },
];

/** A key whose last segment ends in `Prefix` or `Suffix`, optionally followed by a plural form (`_one`, `_other`): half of a sentence built from pieces. */
const PIECE_KEY = /(Prefix|Suffix)(_[a-z]+)?$/;

/** The rules a string or a key breaks. Pure, so the known-bad and known-good cases below run it directly. */
export function voiceViolations(key: string, value: string): Rule[] {
  const found: Rule[] = [];
  for (const { rule, pattern } of VALUE_RULES) if (pattern.test(value)) found.push(rule);
  if (PIECE_KEY.test(key)) found.push('prefix-suffix');
  return found;
}

/** Today's offenders, the shrinking allowlist. A trailing `*` matches every key that starts with what comes before it. */
export const VOICE_ALLOWLIST: readonly string[] = [
  // Story 34.6
  'home.recentActivityEmpty',
  // Story 36.11
  'renew.success.title',
  // Story 36.8
  'plan.billingLabel',
  // Story 34.4
  'home.expiresInDaysPrefix',
  'home.expiresInDaysSuffix_*',
  'home.gracePeriodDaysSuffix_*',
  // Owner-ruled (left for the owner): the sentence says badges do not "unlock" anything.
  'engage.badges.grantsNothing',
];

const allowed = (key: string) => VOICE_ALLOWLIST.some((entry) => (entry.endsWith('*') ? key.startsWith(entry.slice(0, -1)) : key === entry));

describe.each(['en', 'fr'] as const)('voice rules over %s.json', (locale) => {
  const strings = flatten(load(locale));
  const offenders = Object.entries(strings)
    .map(([key, value]) => ({ key, rules: voiceViolations(key, value) }))
    .filter((entry) => entry.rules.length > 0);

  it('has strings to check', () => {
    expect(Object.keys(strings).length).toBeGreaterThan(500);
  });

  it('no string or key outside the allowlist breaks a voice rule', () => {
    const fresh = offenders.filter((entry) => !allowed(entry.key)).map((entry) => `${entry.key}: ${entry.rules.join(', ')}`);
    expect(fresh, 'new copy must follow the voice rules (EXPERIENCE.md Voice and Tone)').toEqual([]);
  });

  it('every allowlist entry is still an offender somewhere in the catalogues, so the list only shrinks', () => {
    const both = [...Object.entries(flatten(load('en'))), ...Object.entries(flatten(load('fr')))].filter(([key, value]) => voiceViolations(key, value).length > 0);
    const stale = VOICE_ALLOWLIST.filter((entry) => !both.some(([key]) => (entry.endsWith('*') ? key.startsWith(entry.slice(0, -1)) : key === entry)));
    expect(stale, 'remove these from VOICE_ALLOWLIST: they no longer break a rule').toEqual([]);
  });
});

describe('the rule itself (UX-DR153)', () => {
  it('fails on known-bad strings', () => {
    expect(voiceViolations('x.a', 'Great job!')).toContain('exclamation');
    expect(voiceViolations('x.a', 'Renouvellement terminé !')).toContain('exclamation');
    expect(voiceViolations('x.a', 'Streak lost')).toContain('loss');
    expect(voiceViolations('x.a', 'You have 0 weeks')).toContain('loss');
    expect(voiceViolations('x.a', 'Série perdue')).toContain('loss');
    expect(voiceViolations('x.a', 'Unlock your first badge')).toContain('game');
    expect(voiceViolations('x.a', 'Level up')).toContain('game');
    expect(voiceViolations('x.a', 'Les badges ne débloquent rien')).toContain('game');
    expect(voiceViolations('x.a', 'Your invoice is overdue')).toContain('billing');
    expect(voiceViolations('x.a', 'Facturation')).toContain('billing');
  });

  it('fails on a key that is half a sentence', () => {
    expect(voiceViolations('home.expiresInDaysPrefix', 'Expires in')).toContain('prefix-suffix');
    expect(voiceViolations('home.expiresInDaysSuffix_one', 'day')).toContain('prefix-suffix');
    expect(voiceViolations('home.expiresInDaysSuffix', 'days')).toContain('prefix-suffix');
  });

  it('passes known-good strings and keys', () => {
    expect(voiceViolations('home.streak', '12 weeks in a row.')).toEqual([]);
    expect(voiceViolations('common.gymSuspended', 'GymOS is temporarily unavailable for this gym. Please check back later.')).toEqual([]);
    expect(voiceViolations('checkin.offline', "You're offline. Check-in still works.")).toEqual([]);
    expect(voiceViolations('home.expiresInDays_one', 'Expires in {{count}} day')).toEqual([]);
    expect(voiceViolations('common.refresh', 'Actualiser')).toEqual([]);
  });

  it('the allowlist is exactly the story list and each entry still offends today', () => {
    expect(VOICE_ALLOWLIST).toEqual([
      'home.recentActivityEmpty',
      'renew.success.title',
      'plan.billingLabel',
      'home.expiresInDaysPrefix',
      'home.expiresInDaysSuffix_*',
      'home.gracePeriodDaysSuffix_*',
      'engage.badges.grantsNothing',
    ]);
  });
});
