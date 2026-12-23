import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createInstance } from 'i18next';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { spokenAmountFcfa } from '@/lib/spoken';

import en from './en.json';
import fr from './fr.json';

// Story 38.4 (FR-255, UX-DR171, UX-DR172, DoD-S4): English and French are complete. Parity of the two files is not enough, so this file also proves that every
// placeholder and plural form is there, that no English string was pasted into French, that every key the app asks for exists (including the keys built at run
// time, through the table or the template that builds them), and that no screen or component holds a hard-coded sentence. It does NOT prove that any French
// string reads well: that is the native read and the owner's two French walks.

const SRC = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');
const REPO = fileURLToPath(new URL('../../../..', import.meta.url));

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(tree)) {
    const key = prefix ? `${prefix}.${name}` : name;
    if (typeof value === 'string') out[key] = value;
    else Object.assign(out, flatten(value, key));
  }
  return out;
}

const EN = flatten(en as unknown as Tree);
const FR = flatten(fr as unknown as Tree);
const KEYS = Object.keys(EN);

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The catalogues
// ---------------------------------------------------------------------------------------------------------------------------------------------

/** Present in both files and empty until the mascot artwork and copy exist (`engage.test.ts` pins them too). */
const RESERVED_EMPTY = [
  'engage.celebration.mascot.100',
  'engage.celebration.mascot.30',
  'engage.celebration.mascot.7',
  'engage.comeback.mascot',
  'engage.shield.mascot',
  'n08.mascot',
];

describe('the two catalogues hold the same keys', () => {
  it('no key is missing from French and none is extra', () => {
    expect(KEYS.filter((key) => !(key in FR))).toEqual([]);
    expect(Object.keys(FR).filter((key) => !(key in EN))).toEqual([]);
    expect(KEYS.length).toBeGreaterThan(800);
  });

  it('the repo parity script passes and still checks the other three locale folders', () => {
    const script = readFileSync(join(REPO, 'scripts/check-i18n-key-parity.mjs'), 'utf8');
    for (const folder of ['packages/types/src/locales', 'apps/dashboard/locales', 'apps/super-admin/locales', 'apps/mobile/src/locales']) expect(script).toContain(`"${folder}"`);
    expect(spawnSync('node', ['scripts/check-i18n-key-parity.mjs'], { cwd: REPO }).status).toBe(0);
  });

  it('only the reserved mascot keys are empty, in either language', () => {
    for (const flat of [EN, FR]) expect(Object.keys(flat).filter((key) => flat[key].trim() === '').sort()).toEqual(RESERVED_EMPTY);
  });
});

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;

/** The plural keys whose count is a money amount, so it can reach a million, where French selects its `many` form. Every other plural count in the app (days, weeks,
 * visits, sessions, exercises, entries, kilograms, notifications) stays far below a million, and for those `one` and `other` are all either language ever selects.
 * English never selects `many`; its form exists for key parity. */
const AMOUNT_PLURALS = ['spoken.amountFcfa'];

/** Keys that take `{{count}}` without plural forms, each because no word in the sentence agrees with the number. */
const COUNT_WITHOUT_PLURAL: Record<string, string> = {
  'onboarding.language.rowLabel': '"{{position}} of {{count}}": a position in a list, no noun follows',
  'onboarding.optionLabel': '"{{position}} of {{count}}": a position in a list, no noun follows',
  'onboarding.optionLabelDescribed': '"{{position}} of {{count}}": a position in a list, no noun follows',
  'controls.positionOf': '"{{index}} of {{count}}": a position in a list, no noun follows',
  'onboarding.otp.codeLabel': 'the code length is fixed and above one, so "digits" is always plural',
  'history.summary.checkinsAtLeast': '"{{count}}+" is said only when the loaded list is capped, so the count is above one',
};

function pluralProblems(en: Record<string, string>, fr: Record<string, string>, amounts: readonly string[]): string[] {
  const found: string[] = [];
  const bases = new Set([...Object.keys(en), ...Object.keys(fr)].filter((key) => PLURAL_SUFFIX.test(key)).map((key) => key.replace(PLURAL_SUFFIX, '')));
  for (const base of bases) {
    const needed = amounts.includes(base) ? ['one', 'many', 'other'] : ['one', 'other'];
    for (const [language, flat] of [['en', en], ['fr', fr]] as const) {
      for (const form of needed) if (typeof flat[`${base}_${form}`] !== 'string') found.push(`${language}: ${base}_${form} is missing`);
      for (const form of ['zero', 'two', 'few', 'many']) if (!needed.includes(form) && `${base}_${form}` in flat) found.push(`${language}: ${base}_${form} is a form the language does not need`);
      if (base in flat) found.push(`${language}: ${base} has both a bare and a plural form`);
    }
  }
  return found;
}

describe('every plural key has the forms each language selects', () => {
  it('one and other everywhere, many as well for an amount, and no bare form beside them', () => {
    expect(pluralProblems(EN, FR, AMOUNT_PLURALS)).toEqual([]);
    for (const base of AMOUNT_PLURALS) expect(`${base}_other` in EN, base).toBe(true);
  });

  it('French at exactly a million francs resolves from fr.json, not from the English fallback', async () => {
    expect(new Intl.PluralRules('fr').select(1_000_000)).toBe('many');
    const i18n = createInstance();
    // No fallback language: a form missing from French would print the key.
    await i18n.init({ lng: 'fr', fallbackLng: false, resources: { fr: { translation: fr } }, interpolation: { escapeValue: false } });
    for (const amount of [1, 25_000, 1_000_000, 2_000_000]) {
      expect(spokenAmountFcfa((key, options) => i18n.t(key, options), amount, 'fr'), String(amount)).toMatch(/francs? CFA$/);
    }
  });

  it('a key that takes {{count}} without plural forms is on the list with its reason', () => {
    const bare = KEYS.filter((key) => !PLURAL_SUFFIX.test(key) && (EN[key].includes('{{count}}') || FR[key].includes('{{count}}')));
    expect(bare.sort()).toEqual(Object.keys(COUNT_WITHOUT_PLURAL).sort());
  });

  it('the check can see a missing form (positive control)', () => {
    expect(pluralProblems({ a_one: 'x', a_other: 'y' }, { a_other: 'y' }, [])).toEqual(['fr: a_one is missing']);
    expect(pluralProblems({ a_one: 'x', a_other: 'y' }, { a_one: 'x', a_other: 'y' }, ['a'])).toHaveLength(2);
    expect(pluralProblems({ a: 'z', a_one: 'x', a_other: 'y' }, { a_one: 'x', a_other: 'y' }, [])).toEqual(['en: a has both a bare and a plural form']);
  });
});

function placeholders(value: string): string[] {
  return [...new Set([...value.matchAll(/\{\{-?\s*([\w.]+)[^}]*\}\}/g)].map((match) => match[1]))].sort();
}

describe('every placeholder is in both languages', () => {
  it('each {{name}} of an English value is in the French value of the same key, and French adds none', () => {
    const drift = KEYS.filter((key) => key in FR && placeholders(EN[key]).join() !== placeholders(FR[key]).join()).map((key) => `${key}: ${placeholders(EN[key])} | ${placeholders(FR[key] ?? '')}`);
    expect(drift).toEqual([]);
  });

  it('the reader sees a placeholder with spaces, a format or the unescaped mark (positive control)', () => {
    expect(placeholders('{{ a }} {{- b}} {{c, number}} {{a}}')).toEqual(['a', 'b', 'c']);
  });
});

const FORMAT_ONLY = 'placeholders and punctuation only: there is no word to translate';
const SAME_WORD = 'the French word is spelled like the English one';
const BRAND = 'a brand name';
const ENDONYM = 'a language named in its own words';

/** The keys whose French value is allowed to equal the English one, each with the reason. Anything else that matches is English pasted into `fr.json`. */
const SAME_AS_ENGLISH: Record<string, string> = {
  'classes.hero.when': FORMAT_ONLY,
  'common.ok': SAME_WORD,
  'phoneInput.countryRow': 'spoken "France plus 237": "plus" is the French word too',
  'profile.languageEn': ENDONYM,
  'profile.languageFr': ENDONYM,
  'profile.notifications.title': SAME_WORD,
  'profile.version': SAME_WORD,
  'notifications.title': SAME_WORD,
  'notifications.type.unknown': SAME_WORD,
  'notifications.row.labelRead': FORMAT_ONLY,
  'home.rewards.counter': FORMAT_ONLY,
  'classes.dayHeader': FORMAT_ONLY,
  'classes.strip.cell': FORMAT_ONLY,
  'classes.available.meta': FORMAT_ONLY,
  'classes.available.rowLabel': FORMAT_ONLY,
  'classes.available.rowLabelExpanded': FORMAT_ONLY,
  'history.payments.meta': FORMAT_ONLY,
  'history.payments.rowLabel': FORMAT_ONLY,
  'history.checkins.meta': FORMAT_ONLY,
  'payments.methods.mtnMomo': BRAND,
  'payments.methods.orangeMoney': BRAND,
  'payments.methods.mobileMoney': 'the French-speaking markets say "mobile money" themselves, as in "Mobile money (manuel)"',
  'progress.logEntry.noteLabel': SAME_WORD,
  'progress.logEntry.photoLabel': SAME_WORD,
  'progress.screen.measurementRowLabelNoChange': FORMAT_ONLY,
  'progress.screen.photosTitle': SAME_WORD,
  'progress.screen.chartPoint': FORMAT_ONLY,
  'progress.screen.photoLabel': SAME_WORD,
  'progress.entries.fieldNote': SAME_WORD,
  'awaitingRegistration.stepLabel': FORMAT_ONLY,
  'paymentTimeline.stepLabel': FORMAT_ONLY,
  'engage.profile.badges.row': SAME_WORD,
  'engage.badges.title': SAME_WORD,
  'engage.calendar.cell.hours_one': 'the unit symbol "h"',
  'engage.calendar.cell.hours_other': 'the unit symbol "h"',
  'spoken.minutes_one': SAME_WORD,
  'spoken.minutes_other': SAME_WORD,
  'spoken.countdown': FORMAT_ONLY,
  'spoken.amountFcfa_one': 'the currency words "franc CFA"',
  'spoken.amountFcfa_many': 'the currency words "francs CFA"',
  'spoken.amountFcfa_other': 'the currency words "francs CFA"',
};

const identical = KEYS.filter((key) => EN[key].trim() !== '' && EN[key].trim() === FR[key]?.trim());

describe('no English string sits in fr.json', () => {
  it('every French value equal to the English one is on the list with a reason', () => {
    expect(identical.filter((key) => !(key in SAME_AS_ENGLISH)).map((key) => `${key}: ${EN[key]}`)).toEqual([]);
  });

  it('the list holds no key that has since been translated or removed', () => {
    expect(Object.keys(SAME_AS_ENGLISH).filter((key) => !identical.includes(key))).toEqual([]);
  });

  it('an entry listed as format only really holds no word', () => {
    const worded = Object.keys(SAME_AS_ENGLISH).filter((key) => SAME_AS_ENGLISH[key] === FORMAT_ONLY && /\p{L}/u.test((EN[key] ?? '').replace(/\{\{[^}]*\}\}/g, '')));
    expect(worded).toEqual([]);
  });
});

describe('the voice allowlist (Story 32.10) is down to the owner-ruled key', () => {
  it('voiceRules.test.ts allows at most engage.badges.grantsNothing', () => {
    const source = readFileSync(join(SRC, 'lib/voiceRules.test.ts'), 'utf8');
    const block = /export const VOICE_ALLOWLIST: readonly string\[\] = \[([\s\S]*?)\n\];/.exec(source);
    expect(block).not.toBeNull();
    const entries = [...(block as RegExpExecArray)[1].replace(/\/\/.*$/gm, '').matchAll(/'([^']*)'/g)].map((match) => match[1]);
    expect(entries.filter((entry) => entry !== 'engage.badges.grantsNothing')).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// The source
// ---------------------------------------------------------------------------------------------------------------------------------------------

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

const SOURCE_FILES = walk(SRC)
  .map((path) => path.slice(SRC.length + 1).split('\\').join('/'))
  .filter((file) => /\.tsx?$/.test(file) && !/\.(test|testsupport)\.tsx?$|\.d\.ts$/.test(file))
  .sort();

function parse(source: string, file: string): ts.SourceFile {
  return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}

const TREES = new Map(SOURCE_FILES.map((file) => [file, parse(readFileSync(join(SRC, file), 'utf8'), file)] as const));

const NAMESPACES = new Set(Object.keys(en));
const DOTTED = /^[A-Za-z]\w*(\.\w+)+$/;
const isKeyShaped = (text: string) => DOTTED.test(text) && NAMESPACES.has(text.split('.')[0]);

/** A key resolves when the catalogue holds it, or holds its plural forms. */
const resolvesIn = (flat: Record<string, string>, key: string) => key in flat || (`${key}_one` in flat && `${key}_other` in flat);
const resolves = (key: string) => resolvesIn(EN, key) && resolvesIn(FR, key);

interface KeyUse {
  /** Keys written literally that do not resolve, with their line. */
  missing: string[];
  /** The first argument of a translate call (or an `i18nKey`) that is not a literal, as source text. */
  dynamic: string[];
  /** Template literals that build a key, without their backticks. */
  templates: string[];
  literals: number;
}

const KEY_HOLDER = /([Kk]ey|[Kk]eys|_KEYS?)$/;

function keyUse(tree: ts.SourceFile): KeyUse {
  const use: KeyUse = { missing: [], dynamic: [], templates: [], literals: 0 };
  const at = (node: ts.Node) => `line ${tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1}`;
  const require = (node: ts.Node, key: string) => {
    use.literals += 1;
    if (!resolves(key)) use.missing.push(`${at(node)}: ${key}`);
  };
  const template = (node: ts.Node) => {
    const text = node.getText(tree).slice(1, -1);
    if (!use.templates.includes(text)) use.templates.push(text);
  };
  const argument = (node: ts.Expression) => {
    if (ts.isStringLiteralLike(node)) require(node, node.text);
    else if (ts.isConditionalExpression(node)) {
      argument(node.whenTrue);
      argument(node.whenFalse);
    } else if (ts.isParenthesizedExpression(node)) argument(node.expression);
    else if (ts.isTemplateExpression(node)) template(node);
    else use.dynamic.push(node.getText(tree));
  };
  const visit = (node: ts.Node, inKeyHolder: boolean) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    let holder = inKeyHolder;
    if (ts.isCallExpression(node) && node.arguments.length > 0) {
      const callee = node.expression;
      const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : '';
      if (name === 't' || name === 'translate') argument(node.arguments[0]);
    }
    if (ts.isJsxAttribute(node) && node.name.getText(tree) === 'i18nKey' && node.initializer) {
      if (ts.isStringLiteral(node.initializer)) require(node, node.initializer.text);
      else if (ts.isJsxExpression(node.initializer) && node.initializer.expression) argument(node.initializer.expression);
    }
    // A `titleKey`-style property or attribute, or a table named `..._KEY` or `...Keys`: every dotted string in it is a key, whatever its first segment says.
    if ((ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node) || ts.isJsxAttribute(node)) && KEY_HOLDER.test(node.name.getText(tree))) holder = true;
    if (ts.isStringLiteralLike(node) && (isKeyShaped(node.text) || (holder && DOTTED.test(node.text)))) require(node, node.text);
    if (ts.isTemplateExpression(node) && NAMESPACES.has(node.head.text.split('.')[0]) && node.head.text.includes('.')) template(node);
    ts.forEachChild(node, (child) => visit(child, holder));
  };
  visit(tree, false);
  return use;
}

const USES = new Map(SOURCE_FILES.map((file) => [file, keyUse(TREES.get(file) as ts.SourceFile)] as const));

/** Dotted strings under a `..._KEY` name that are not catalogue keys, by file. */
const NOT_CATALOGUE_KEYS: readonly { file: string; text: string; reason: string }[] = [
  { file: 'app/onboarding/lockout.tsx', text: 'gymos.onboarding.lockout', reason: 'an AsyncStorage key' },
  { file: 'lib/themePreference.ts', text: 'gymos.themePreference', reason: 'an AsyncStorage key' },
  { file: 'services/sessionCharging.ts', text: 'gymos.sessionChargingContext.v1', reason: 'an AsyncStorage key' },
  { file: 'lib/analyticsIdentity.ts', text: 'gymos.analytics_account', reason: 'an AsyncStorage key' },
];

const missingKeys = [...USES].flatMap(([file, use]) => use.missing.map((problem) => ({ file, key: problem.replace(/^line \d+: /, ''), problem })));

const MILESTONE_SET = { file: 'lib/celebrationView.ts', text: 'export const MILESTONES = [7, 30, 100] as const;' };
const milestones = (build: (n: number) => string) => [7, 30, 100].map(build);

/** Every template that builds a key: the keys it can build, and the line of source that fixes the set of values. */
const TEMPLATES: { file: string; template: string; keys: string[]; values: { file: string; text: string } }[] = [
  {
    file: 'app/awaiting-registration.tsx',
    template: 'awaitingRegistration.${note}',
    keys: ['awaitingRegistration.stillAwaiting', 'awaitingRegistration.refreshFailed'],
    values: { file: 'app/awaiting-registration.tsx', text: "useState<'stillAwaiting' | 'refreshFailed' | null>(null)" },
  },
  {
    file: 'app/progress/index.tsx',
    template: 'progress.screen.${key}',
    keys: ['progress.screen.photoLabel', 'progress.screen.photoLabelFailed', 'progress.screen.photoLabelPrivate', 'progress.screen.photoLabelPrivateFailed'],
    values: { file: 'app/progress/index.tsx', text: "const key = photo.sharedWithCoach ? (failed ? 'photoLabelFailed' : 'photoLabel') : failed ? 'photoLabelPrivateFailed' : 'photoLabelPrivate';" },
  },
  {
    file: 'components/AppearanceControl.tsx',
    template: 'profile.appearance.${value}',
    keys: ['profile.appearance.system', 'profile.appearance.light', 'profile.appearance.dark'],
    values: { file: 'lib/themePreference.ts', text: "export const THEME_PREFERENCE_VALUES: readonly ThemePreference[] = ['system', 'light', 'dark'];" },
  },
  {
    file: 'components/home/HomeOccupancy.tsx',
    template: 'home.occupancy.${band}',
    keys: ['home.occupancy.low', 'home.occupancy.medium', 'home.occupancy.busy'],
    values: { file: 'services/occupancy.ts', text: "export type OccupancyBand = 'low' | 'medium' | 'busy';" },
  },
  { file: 'lib/calendarView.ts', template: 'engage.calendar.day.milestone${milestone}', keys: milestones((n) => `engage.calendar.day.milestone${n}`), values: MILESTONE_SET },
  { file: 'lib/calendarView.ts', template: 'engage.calendar.day.milestone${targetMilestone}', keys: milestones((n) => `engage.calendar.day.milestone${n}`), values: MILESTONE_SET },
  { file: 'lib/celebrationView.ts', template: 'engage.celebration.${milestone}.headline', keys: milestones((n) => `engage.celebration.${n}.headline`), values: MILESTONE_SET },
  { file: 'lib/celebrationView.ts', template: 'engage.celebration.${milestone}.sub', keys: milestones((n) => `engage.celebration.${n}.sub`), values: MILESTONE_SET },
  { file: 'lib/celebrationView.ts', template: 'engage.celebration.mascot.${milestone}', keys: milestones((n) => `engage.celebration.mascot.${n}`), values: MILESTONE_SET },
  { file: 'lib/shareImage.ts', template: 'engage.celebration.${n}.headline', keys: milestones((n) => `engage.celebration.${n}.headline`), values: MILESTONE_SET },
  { file: 'lib/shareImage.ts', template: 'engage.share.caption.${subject.milestone}', keys: milestones((n) => `engage.share.caption.${n}`), values: MILESTONE_SET },
];

type Table = readonly [file: string, declaration: string];

const share: Table = ['lib/shareFlow.ts', 'shareMessageKey'];
const retry: Table = ['lib/shareFlow.ts', 'shareRetryKey'];
const subscriptionStatus: Table = ['constants/subscription-status.ts', 'statusLabelKey'];
const paymentStatus: Table = ['constants/payment-status.ts', 'paymentStatusLabelKey'];
const paymentMethod: Table = ['constants/payment-status.ts', 'PAYMENT_METHOD_LABEL_KEY'];
const photoErrors: Table = ['lib/logEntryForm.ts', 'LOG_ENTRY_PHOTO_ERROR_KEYS'];
const awaitingTitles: Table = ['lib/awaitingSteps.ts', 'TITLE_KEY'];
const celebration: Table = ['lib/celebrationView.ts', 'celebrationKeys'];

/** Every translate call whose key is chosen at run time: the file, the argument as written, and the declaration that holds the keys it can be. */
const DYNAMIC: readonly (readonly [file: string, argument: string, table: Table])[] = [
  ['app/badges.tsx', 'messageKey', share],
  ['app/badges.tsx', 'retryKey', retry],
  ['app/celebration/[milestoneId].tsx', 'messageKey', share],
  ['app/celebration/[milestoneId].tsx', 'retryKey', retry],
  ['app/onboarding/experience.tsx', 'option.labelKey', ['lib/onboardingOptions.ts', 'EXPERIENCE_OPTIONS']],
  ['app/onboarding/experience.tsx', 'option.descriptionKey', ['lib/onboardingOptions.ts', 'EXPERIENCE_OPTIONS']],
  ['app/onboarding/goal.tsx', 'option.labelKey', ['lib/onboardingOptions.ts', 'GOAL_OPTIONS']],
  ['app/onboarding/otp.tsx', 'OTP_ERROR_KEYS[error]', ['lib/otpView.ts', 'OTP_ERROR_KEYS']],
  ['app/onboarding/phone.tsx', 'PHONE_ERROR_KEYS[error]', ['lib/phoneEntry.ts', 'PHONE_ERROR_KEYS']],
  ['app/onboarding/profile.tsx', 'PROFILE_ERROR_KEYS[error]', ['lib/onboardingProfile.ts', 'PROFILE_ERROR_KEYS']],
  ['app/onboarding/profile.tsx', 'actions.pickKey', ['lib/onboardingProfile.ts', 'ADD']],
  ['app/onboarding/profile.tsx', 'actions.pickKey', ['lib/onboardingProfile.ts', 'CHANGE']],
  ['app/pay-session.tsx', "SESSION_ERROR_KEY[result.code] ?? 'paySession.errors.initiateFailed'", ['app/pay-session.tsx', 'SESSION_ERROR_KEY']],
  ['app/pay-session.tsx', 'announcementKey', ['app/pay-session.tsx', 'announcementKey']],
  ['app/plan.tsx', 'statusLabelKey[plan.status]', subscriptionStatus],
  ['app/renew.tsx', 'announcementKey', ['app/renew.tsx', 'announcementKey']],
  ['components/DayStrip.tsx', 'cellLabelKey(cell)', ['components/DayStrip.tsx', 'cellLabelKey']],
  ['components/LogEntryPhotoField.tsx', 'LOG_ENTRY_PHOTO_ERROR_KEYS.permission_denied', photoErrors],
  ['components/LogEntryPhotoField.tsx', 'LOG_ENTRY_PHOTO_ERROR_KEYS[error]', photoErrors],
  ['components/ui/BackControl.tsx', 'spec.labelKey', ['lib/ui/structureSpec.ts', 'BACK_CONTROL']],
  ['hooks/use-checkin-scanner.ts', 'plan.speak.key', ['lib/checkinAnnouncements.ts', 'checkinAnnouncement']],
  ['lib/awaitingSteps.ts', 'TITLE_KEY.phoneVerified', awaitingTitles],
  ['lib/awaitingSteps.ts', 'TITLE_KEY.registration', awaitingTitles],
  ['lib/awaitingSteps.ts', 'TITLE_KEY.membership', awaitingTitles],
  ['lib/badgesView.ts', 'badgeNameKey(row.code)', ['lib/badgesView.ts', 'NAME_KEYS']],
  ['lib/celebrationView.ts', 'keys.unit', celebration],
  ['lib/celebrationView.ts', 'keys.headline', celebration],
  ['lib/celebrationView.ts', 'keys.sub', celebration],
  ['lib/celebrationView.ts', 'keys.mascot', celebration],
  ['lib/celebrationView.ts', 'keys.continueLabel', celebration],
  ['lib/celebrationView.ts', 'keys.shareLabel', celebration],
  ['lib/celebrationView.ts', 'keys.badgesLabel', celebration],
  ['lib/celebrationView.ts', 'keys.a11y', celebration],
  ['lib/historyView.ts', 'paymentStatusLabelKey[row.status]', paymentStatus],
  ['lib/homeHero.ts', 'statusLabelKey[badgeStatus]', subscriptionStatus],
  ['lib/homeHero.ts', 'captionKey', ['lib/homeHero.ts', 'captionKey']],
  ['lib/homeHero.ts', 'spokenKey', ['lib/homeHero.ts', 'spokenKey']],
  ['lib/notificationsView.ts', 'TYPE_NAME_KEYS[type]', ['lib/notificationsView.ts', 'TYPE_NAME_KEYS']],
  ['lib/notificationsView.ts', 'key', ['lib/notificationsView.ts', 'notificationRowLabel']],
  ['lib/paymentReceiptView.ts', 'paymentStatusLabelKey[receipt.status]', paymentStatus],
  ['lib/paymentMethodText.ts', 'PAYMENT_METHOD_LABEL_KEY[method]', paymentMethod],
  ['lib/paymentTimeline.ts', 'STEP_KEY[entry.id]', ['lib/paymentTimeline.ts', 'STEP_KEY']],
  ['lib/paymentTimeline.ts', 'timelineLineKey(entry.line, phone)', ['lib/paymentTimeline.ts', 'LINE_KEY']],
  ['lib/paymentTimeline.ts', 'timelineLineKey(entry.line, phone)', ['lib/paymentTimeline.ts', 'LINE_KEY_NO_PHONE']],
  ['lib/paymentTimeline.ts', 'WORD_KEY[stateWord(entry.id, entry.node)]', ['lib/paymentTimeline.ts', 'WORD_KEY']],
  ['lib/planDetailsView.ts', 'ACCESS_DESCRIPTION_KEY[plan.planType]', ['lib/planDetailsView.ts', 'ACCESS_DESCRIPTION_KEY']],
  ['lib/progressView.ts', 'field.labelKey', ['lib/progressView.ts', 'MEASUREMENT_FIELDS']],
  ['lib/weeklyRing.ts', 'caption.key', ['lib/weeklyRing.ts', 'captionFor']],
];

/** The dotted strings written inside the variable or function of this name (every declaration of it in the file). */
function tableKeys(tree: ts.SourceFile, name: string): string[] {
  const keys: string[] = [];
  const collect = (node: ts.Node) => {
    if (ts.isStringLiteralLike(node) && DOTTED.test(node.text)) keys.push(node.text);
    ts.forEachChild(node, collect);
  };
  const find = (node: ts.Node) => {
    if ((ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node)) && node.name?.getText(tree) === name) collect(node);
    else ts.forEachChild(node, find);
  };
  find(tree);
  return keys;
}

/** What is wrong with one listed table. It must hold at least one written key itself, also in a file that builds other keys by template: without that, a table
 * that was renamed or emptied would be checked as nothing and pass. */
function tableProblems(tree: ts.SourceFile, file: string, name: string): string[] {
  const keys = tableKeys(tree, name);
  if (keys.length === 0) return [`${file} ${name} holds no key`];
  return keys.filter((key) => !resolves(key)).map((key) => `${file} ${name}: ${key}`);
}

describe('every key the app asks for is in both catalogues', () => {
  const all = [...USES];

  it('no literal key, table value or titleKey-style property names a key that does not exist', () => {
    const listed = (file: string, key: string) => NOT_CATALOGUE_KEYS.some((entry) => entry.file === file && entry.text === key);
    expect(missingKeys.filter((hit) => !listed(hit.file, hit.key)).map((hit) => `${hit.file} ${hit.problem}`)).toEqual([]);
    expect(NOT_CATALOGUE_KEYS.filter((entry) => !missingKeys.some((hit) => hit.file === entry.file && hit.key === entry.text)).map((entry) => entry.text), 'stale entries').toEqual([]);
    // The scan sees the app: several hundred literal keys.
    expect(all.reduce((sum, [, use]) => sum + use.literals, 0)).toBeGreaterThan(700);
  });

  it('every run-time key is on the list with the table that builds it', () => {
    const unlisted = all.flatMap(([file, use]) => use.dynamic.filter((argument) => !DYNAMIC.some(([f, a]) => f === file && a === argument)).map((argument) => `${file}: t(${argument})`));
    expect(unlisted).toEqual([]);
  });

  it('every listed run-time key is still in its file, and its table holds keys that all resolve', () => {
    for (const [file, argument, [tableFile, name]] of DYNAMIC) {
      expect(USES.get(file)?.dynamic, `${file}: ${argument} is gone, drop its entry`).toContain(argument);
      expect(tableProblems(TREES.get(tableFile) as ts.SourceFile, tableFile, name)).toEqual([]);
    }
    // A table that is gone is reported, in a file with a TEMPLATES entry too.
    expect(TEMPLATES.some((entry) => entry.file === 'lib/celebrationView.ts')).toBe(true);
    expect(tableProblems(TREES.get('lib/celebrationView.ts') as ts.SourceFile, 'lib/celebrationView.ts', 'renamedKeys')).toEqual(['lib/celebrationView.ts renamedKeys holds no key']);
  });

  it('every template that builds a key is listed, and every key it can build resolves', () => {
    const found = all.flatMap(([file, use]) => use.templates.map((template) => `${file}: ${template}`)).sort();
    expect(found).toEqual(TEMPLATES.map((entry) => `${entry.file}: ${entry.template}`).sort());
    for (const entry of TEMPLATES) {
      expect(readFileSync(join(SRC, entry.values.file), 'utf8'), `${entry.template}: the set of values changed, update the keys`).toContain(entry.values.text);
      expect(entry.keys.filter((key) => !resolves(key)), entry.template).toEqual([]);
    }
  });

  it('the scan can see a bad key, a bad table, a Trans key and a run-time key (positive controls)', () => {
    const probe = keyUse(
      parse(
        [
          "const a = t('home.nope');",
          "const b = i18n.t(flag ? 'common.back' : 'common.gone');",
          "const c = { titleKey: 'hmoe.title' };",
          "const D_KEYS = { x: 'profle.title' };",
          'const e = <Trans i18nKey="profile.missing" />;',
          'const f = t(some.thing);',
          'const g = t(`home.status.${s}`);',
          "// t('home.commented')",
        ].join('\n'),
        'probe.tsx',
      ),
    );
    expect(probe.missing.map((problem) => problem.replace(/^line \d+: /, '')).filter((key, i, list) => list.indexOf(key) === i)).toEqual(['home.nope', 'common.gone', 'hmoe.title', 'profle.title', 'profile.missing']);
    expect(probe.dynamic).toEqual(['some.thing']);
    expect(probe.templates).toEqual(['home.status.${s}']);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Hard-coded text
// ---------------------------------------------------------------------------------------------------------------------------------------------

const wordCount = (text: string) => text.split(/\s+/).filter((token) => /\p{L}{2,}/u.test(token)).length;
const HAS_WORD = /\p{L}{2,}/u;
/** The props whose value a member reads or hears: one literal word is already a hard-coded string. */
const SPOKEN_PROP = /^(label|title|placeholder|message|body|accessibilityLabel|accessibilityHint)$/;

/** The first argument of a PostgREST `.select(` or `.or(` is query syntax (column lists, filters), not text. */
function isQuerySyntax(node: ts.Node): boolean {
  const call = node.parent;
  return (
    !!call &&
    ts.isCallExpression(call) &&
    call.arguments[0] === node &&
    ts.isPropertyAccessExpression(call.expression) &&
    (call.expression.name.text === 'select' || call.expression.name.text === 'or')
  );
}

/** Text written in a screen or component: the `weeklyRing.source.test.ts` rule (a quoted string or JSX text of two or more words), read with the parser so a template
 * with a value in it and text split over lines count too, plus any word of JSX text and any literal in a prop a member reads. */
function hardCodedText(tree: ts.SourceFile): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node) || isQuerySyntax(node)) return;
    if (ts.isJsxText(node)) {
      if (HAS_WORD.test(node.text)) found.push(node.text.trim());
    } else if (ts.isJsxAttribute(node) && SPOKEN_PROP.test(node.name.getText(tree)) && node.initializer && ts.isStringLiteral(node.initializer)) {
      if (HAS_WORD.test(node.initializer.text)) found.push(node.initializer.text);
      return;
    } else if (ts.isStringLiteralLike(node)) {
      if (wordCount(node.text) >= 2) found.push(node.text);
    } else if (ts.isTemplateExpression(node)) {
      const text = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(' ');
      if (wordCount(text) >= 2) found.push(node.getText(tree).slice(1, -1));
    }
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return found;
}

const DEVELOPER_LOG = 'a developer log; no member sees it';

/** Text that may stay in a screen or component, by file. Gym-authored text arrives from the server and is never written here. The developer design check page's text is
 * in `src/dev/`, outside the two folders scanned. */
const TEXT_ALLOWLIST: readonly { file: string; text: string; reason: string }[] = [
  { file: 'app/_layout.tsx', text: '[sentry] failed to initialize', reason: DEVELOPER_LOG },
  { file: 'app/_layout.tsx', text: 'Failed to load Barlow fonts, falling back to system font:', reason: DEVELOPER_LOG },
  { file: 'components/ui/BottomSheet.tsx', text: 'A BottomSheet asked to open while another sheet is open; sheets are one level only, so it was closed again.', reason: DEVELOPER_LOG },
  { file: 'components/ui/SwitchRow.tsx', text: 'SwitchRow label "${label}" repeats the on or off state; the platform already says it.', reason: 'a developer warning behind __DEV__' },
];

describe('no hard-coded text in a screen or component', () => {
  const screens = SOURCE_FILES.filter((file) => file.startsWith('app/') || file.startsWith('components/'));
  const found = screens.flatMap((file) => hardCodedText(TREES.get(file) as ts.SourceFile).map((text) => ({ file, text })));

  it('the scan reads every screen and component', () => {
    expect(screens.length).toBeGreaterThanOrEqual(200);
  });

  it('every word a member reads comes from the catalogue; the exceptions are listed with a reason', () => {
    const fresh = found.filter((hit) => !TEXT_ALLOWLIST.some((entry) => entry.file === hit.file && entry.text === hit.text)).map((hit) => `${hit.file}: ${hit.text}`);
    expect(fresh).toEqual([]);
  });

  it('no allowlist entry is stale', () => {
    expect(TEXT_ALLOWLIST.filter((entry) => !found.some((hit) => hit.file === entry.file && hit.text === entry.text)).map((entry) => `${entry.file}: ${entry.text}`)).toEqual([]);
  });

  it('the scan can see a sentence, a word and a worded template (positive controls)', () => {
    const see = (code: string) => hardCodedText(parse(code, 'probe.tsx'));
    expect(see("const a = 'Log out now';")).toHaveLength(1);
    expect(see('const a = <Text>\n  Edit\n  profile\n</Text>;')).toHaveLength(1);
    expect(see('const a = <Text>Save</Text>;')).toHaveLength(1);
    expect(see('const a = <Button label="Save" />;')).toHaveLength(1);
    expect(see('const a = `Hello ${name}, welcome back`;')).toHaveLength(1);
    expect(see("supabase.from('x').select('id, name').or(`a.lt.${b},and(c.eq.${d}, e.lt.${f})`);")).toEqual([]);
    expect(see("import { x } from '@/components/ui/Text'; const c = 'no-hide-descendants'; const d = `${a} · ${b}`; type T = 'two words'; // a comment here")).toEqual([]);
  });
});
