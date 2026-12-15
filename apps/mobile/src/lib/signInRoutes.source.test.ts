import { matchDynamicName } from 'expo-router/build/matchers';
import { sortRoutesWithInitial } from 'expo-router/build/sortRoutes';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { decimalForSchema } from '@/lib/decimalInput';
import { savedBodyText } from '@/lib/onboardingBodyProfile';
import { signUpStepToOpen, type SignUpStep } from '@/lib/otpView';

// Body profile opens from Profile, and no sign-up step flashes after the code (spec-fix-body-profile-route-and-sign-in-flash, found in the phone check of 2026-12-04).
// The mobile Vitest has no renderer, so each row of the spec's matrix is pinned on the two pure rules and on the source that uses them.

const SRC = fileURLToPath(new URL('../', import.meta.url));

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

function source(rel: string): string {
  return stripComments(readFileSync(join(SRC, rel), 'utf8'));
}

function between(code: string, from: string, to: string): string {
  const start = code.indexOf(from);
  const end = code.indexOf(to, start + from.length);
  expect(start, from).toBeGreaterThanOrEqual(0);
  expect(end, to).toBeGreaterThan(start);
  return code.slice(start, end);
}

const otp = source('app/onboarding/otp.tsx');
const verify = between(otp, 'async function verifyCode(', 'function handleCodeChange');
const session = source('hooks/use-session.tsx');
const root = source('app/_layout.tsx');
const body = source('app/onboarding/body-profile.tsx');

const STEPS: readonly SignUpStep[] = ['/onboarding/goal', '/onboarding/profile'];
const NOTHING_READ = { isOnboarded: false, isSuspended: false, isAwaitingRegistration: false };

/** The routes the root layout registers behind one guard. */
function guarded(guard: string): string {
  return between(root, `<Stack.Protected guard={${guard}}>`, '</Stack.Protected>');
}

describe('after a correct code', () => {
  it('finished member: the spinner stays, no sign-up step is opened, and the root guard takes them to Home', () => {
    for (const step of STEPS) expect(signUpStepToOpen(step, { ...NOTHING_READ, isOnboarded: true })).toBeNull();
    // The state is read before any step is held, and the only way to a step is the effect that asks the rule.
    expect(verify).toMatch(/await withTimeout\(refresh\(\), ACCOUNT_READ_TIMEOUT_MS\);\s*setHeldStep\(/);
    expect(otp).toContain('const ACCOUNT_READ_TIMEOUT_MS = 8000;');
    expect(verify).not.toMatch(/router\./);
    expect(otp).toMatch(
      /useEffect\(\(\) => \{\s*const step = signUpStepToOpen\(heldStep, \{ isOnboarded, isSuspended, isAwaitingRegistration \}\);\s*if \(step !== null\) router\.replace\(step\);\s*\}, \[heldStep, isOnboarded, isSuspended, isAwaitingRegistration, router\]\);/,
    );
    expect(otp).toContain('const { refresh, isOnboarded, isSuspended, isAwaitingRegistration } = useSession();');
    // The spinner covers the read and the held step, and the code cannot be typed again meanwhile.
    expect(otp).toContain('const verifying = checking || heldStep !== null;');
    expect(otp).toContain('{verifying ? (');
    expect(otp).toContain('editable={!verifying}');
    // Nor can another code be asked for: the accepted one must not cost an attempt or reach the lockout.
    expect(otp).toContain('disabled={countdown > 0 || verifying}');
    expect(guarded('isFullyOnboarded')).toContain('<Stack.Screen name="(tabs)" />');
  });

  it('unfinished member with a name: the goal step', () => {
    expect(signUpStepToOpen('/onboarding/goal', NOTHING_READ)).toBe('/onboarding/goal');
    expect(verify).toContain("setHeldStep(userRow?.display_name ? '/onboarding/goal' : '/onboarding/profile');");
  });

  it('new member: the profile step, and nothing before a step is held', () => {
    expect(signUpStepToOpen('/onboarding/profile', NOTHING_READ)).toBe('/onboarding/profile');
    expect(signUpStepToOpen(null, NOTHING_READ)).toBeNull();
  });

  it('fee unpaid or gym suspended: no sign-up step is opened, and the matching gate takes over', () => {
    for (const step of STEPS) {
      expect(signUpStepToOpen(step, { ...NOTHING_READ, isAwaitingRegistration: true })).toBeNull();
      expect(signUpStepToOpen(step, { ...NOTHING_READ, isSuspended: true })).toBeNull();
    }
    expect(guarded('showSuspended')).toContain('<Stack.Screen name="suspended" />');
    expect(guarded('showAwaiting')).toContain('<Stack.Screen name="awaiting-registration" />');
  });

  it('state read fails: nothing is committed, so the step opens as before, with no new message', () => {
    for (const step of STEPS) expect(signUpStepToOpen(step, NOTHING_READ)).toBe(step);
    // The session hook gives up before it sets anything, and `refresh` never throws.
    for (const failure of ['if (gymStatusError) {', 'if (memberError) {']) expect(between(session, failure, '}')).toContain('return null;');
    expect(between(session, 'const refresh = useCallback(', '}, []);')).toMatch(/catch \(err\) \{[\s\S]*return null;/);
    // The screen does not branch on the result of the read, so a failed one and one that ran out of time are alike.
    expect(verify).toMatch(/\n\s*await withTimeout\(refresh\(\), ACCOUNT_READ_TIMEOUT_MS\);/);
    expect(verify.match(/showError\(/g)).toHaveLength(3);
  });
});

describe('when a guard closes, each account state is taken to its own screen', () => {
  const groups = [...root.matchAll(/<Stack\.Protected guard=\{([^}]+)\}>([\s\S]*?)<\/Stack\.Protected>/g)].map((group) => ({
    guard: group[1],
    names: [...group[2].matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map((match) => match[1]),
  }));

  /** The first of the open names in the order the router itself sorts them, which is where it redirects from a closed route. */
  function firstOpen(state: { isFullyOnboarded: boolean; showSuspended: boolean; showAwaiting: boolean }, dev: boolean): string {
    const open = groups.flatMap((group) => {
      const isOpen = new Function('isFullyOnboarded', 'showSuspended', 'showAwaiting', '__DEV__', `return ${group.guard};`)(state.isFullyOnboarded, state.showSuspended, state.showAwaiting, dev) as boolean;
      return isOpen ? group.names : [];
    });
    const nodes = open.map((route) => {
      const dynamic = route.split('/').flatMap((part) => matchDynamicName(part) ?? []);
      return { route, dynamic: dynamic.length === 0 ? null : dynamic } as Parameters<ReturnType<typeof sortRoutesWithInitial>>[0];
    });
    return nodes.sort(sortRoutesWithInitial())[0].route;
  }

  const CLOSED = { isFullyOnboarded: false, showSuspended: false, showAwaiting: false };

  it.each([
    ['signed out or unfinished', CLOSED, 'onboarding'],
    ['awaiting registration', { ...CLOSED, showAwaiting: true }, 'awaiting-registration'],
    ['gym suspended', { ...CLOSED, showSuspended: true }, 'suspended'],
    ['onboarded', { ...CLOSED, isFullyOnboarded: true }, '(tabs)'],
  ])('%s: the first open route is theirs, in a development and in a release build', (_label, state, screen) => {
    for (const dev of [true, false]) expect(firstOpen(state, dev), `__DEV__ ${dev}`).toBe(screen);
  });
});

describe('every root route sits behind a guard', () => {
  /** The route names the root layout can see: a file, or a folder with its own layout, as one name. */
  function routes(dir = 'app', base = ''): string[] {
    return readdirSync(join(SRC, dir)).flatMap((name) => {
      const rel = base === '' ? name : `${base}/${name}`;
      if (statSync(join(SRC, dir, name)).isDirectory()) {
        return readdirSync(join(SRC, dir, name)).includes('_layout.tsx') ? [rel] : routes(`${dir}/${name}`, rel);
      }
      return name.endsWith('.tsx') && name !== '_layout.tsx' ? [rel.replace(/\.tsx$/, '')] : [];
    });
  }

  // A route the layout leaves unnamed is open to everyone, and the router may pick it when a guard closes (the awaiting member landed on the design check page, 2026-12-04).
  it('each route file or layout folder is declared inside some Stack.Protected group', () => {
    const declared = [...root.matchAll(/<Stack\.Protected guard=\{[^}]+\}>([\s\S]*?)<\/Stack\.Protected>/g)].flatMap((group) =>
      [...group[1].matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map((match) => match[1]),
    );
    expect(declared.sort()).toEqual(routes().sort());
  });
});

describe('body profile from Profile', () => {
  it('the row opens a route of the onboarded group, over Profile, and the fields start with the saved values', () => {
    expect(source('app/(tabs)/profile.tsx')).toContain("router.push({ pathname: '/body-profile', params: { from: 'profile' } })");
    expect(guarded('isFullyOnboarded')).toContain('<Stack.Screen name="body-profile" />');
    const route = source('app/body-profile.tsx');
    expect(route).toContain("import BodyProfileScreen from '@/app/onboarding/body-profile';");
    expect(route).toContain('return <BodyProfileScreen />;');
    // What the read returns is tested in readSavedBody.test.ts.
    expect(body).toContain("import { readSavedBody } from '@/lib/readSavedBody';");
    expect(body).toContain('[HEIGHT_FIELD]: savedBodyText(saved.height_cm, i18n.language),');
    expect(body).toContain('[WEIGHT_FIELD]: savedBodyText(saved.starting_weight_kg, i18n.language),');
    expect(body).toContain("onBack={() => router.back()}");
  });

  it('a bare link, without from=profile, goes to Profile and never draws the screen', () => {
    expect(source('app/body-profile.tsx')).toMatch(
      /const \{ from \} = useLocalSearchParams<\{ from\?: string \}>\(\);\s*if \(from !== 'profile'\) return <Redirect href="\/profile" \/>;\s*return <BodyProfileScreen \/>;/,
    );
  });

  it('what is not edited is saved as it was read, in both languages, and a cleared field is erased', () => {
    for (const language of ['en', 'fr']) {
      for (const value of [180, 72.5, 63.125, 0.5]) expect(decimalForSchema(savedBodyText(value, language)), `${language} ${value}`).toBe(value);
      expect(savedBodyText(null, language)).toBe('');
      expect(decimalForSchema('')).toBeNull();
    }
    expect(savedBodyText(72.5, 'fr')).toBe('72,5');
    expect(savedBodyText(72.5, 'en')).toBe('72.5');
  });

  it('saved values unread (read failed or still running): nothing can be typed or saved, and a failure is told with a retry', () => {
    expect(body).toContain("useState<SavedBodyRead>(from === 'profile' ? 'reading' : 'ready');");
    expect(body).toContain("const unread = savedRead !== 'ready';");
    expect(body.match(/disabled=\{unread\}/g)).toHaveLength(2);
    // The one Save, which is the only way to the write, is busy (so cannot be pressed) while reading and is not drawn after a failure.
    expect(body).toContain("{savedRead === 'failed' ? null : <PillButton flush label={t('progress.bodyProfile.save')} loading={saving || savedRead === 'reading'} onPress={handleSavePress} />}");
    expect(source('components/ladder/PillButton.tsx')).toContain('disabled={disabled || loading}');
    expect(body.match(/handleSavePress/g)).toHaveLength(2);
    // A rejected read is a failed one, and only a read that answered marks the fields ready, after they are filled.
    expect(body).toMatch(/withTimeout\(readSavedBody\(\), SAVED_READ_TIMEOUT_MS\)\s*\.catch\(\(\) => null\)/);
    expect(body).toContain('const SAVED_READ_TIMEOUT_MS = 8000;');
    expect(body).toMatch(/if \(!saved\) \{\s*setSavedRead\('failed'\);\s*return;\s*\}\s*setForm\(/);
    expect(body.match(/setSavedRead\('ready'\)/g)).toHaveLength(1);
    expect(body.indexOf("setSavedRead('ready')")).toBeGreaterThan(body.indexOf('setForm(\n'));
    expect(body).toContain("{savedRead === 'failed' ? (");
    expect(body).toContain('<LiveAlert key={readAttempt} message={readError} style={styles.errorLine}>');
    expect(body).toContain("<Button label={t('common.tryAgain')} variant=\"tertiary\" onPress={retryRead} />");
    expect(body).toMatch(/function retryRead\(\) \{\s*setSavedRead\('reading'\);\s*setReadAttempt\(\(attempt\) => attempt \+ 1\);\s*\}/);
    // Nothing else re-runs the read, which would overwrite typed text: the language comes from the module, not from the hook's object.
    expect(body).toContain('}, [from, readAttempt]);');
    expect(body).toContain("import { i18n } from '@/lib/i18n';");
    expect(body).toContain('const { t } = useTranslation();');
    for (const locale of ['en', 'fr']) {
      const copy = JSON.parse(readFileSync(join(SRC, `locales/${locale}.json`), 'utf8')) as { progress: { bodyProfile: { errorLoadFailed?: string } } };
      expect(copy.progress.bodyProfile.errorLoadFailed, locale).toBeTruthy();
    }
  });
});

describe('body profile wording', () => {
  it('from Profile nothing is skipped or first: Cancel, no skip sentence and "Log a progress entry"; sign-up keeps its words', () => {
    expect(body).toContain("const subtitle = from === 'profile' ? t('progress.bodyProfile.subtitleFromProfile') : t('progress.bodyProfile.subtitle');");
    expect(body).toContain("const leaveLabel = from === 'profile' ? t('common.cancel') : t('progress.bodyProfile.skip');");
    expect(body).toContain("const logEntryLabel = from === 'profile' ? t('profile.logProgressEntry') : t('progress.bodyProfile.logFirstEntry');");
    const words = (locale: string) =>
      JSON.parse(readFileSync(join(SRC, `locales/${locale}.json`), 'utf8')) as { common: { cancel: string }; profile: { logProgressEntry: string }; progress: { bodyProfile: Record<string, string> } };
    expect([words('en').common.cancel, words('en').profile.logProgressEntry, words('en').progress.bodyProfile.subtitleFromProfile]).toEqual(['Cancel', 'Log a progress entry', 'Optional — helps your coach personalise your plan.']);
    expect([words('fr').common.cancel, words('fr').profile.logProgressEntry, words('fr').progress.bodyProfile.subtitleFromProfile]).toEqual(['Annuler', 'Enregistrer une entrée de progression', 'Facultatif — aide votre coach à personnaliser votre plan.']);
  });
});

describe('the onboarding group is closed to a member whose sign-up is finished', () => {
  /** Every source file below src/, as a path from there. */
  function files(dir = ''): string[] {
    return readdirSync(join(SRC, dir)).flatMap((name) => {
      const rel = dir === '' ? name : `${dir}/${name}`;
      if (statSync(join(SRC, rel)).isDirectory()) return files(rel);
      return /\.tsx?$/.test(name) && !/\.(test|testsupport)\.tsx?$/.test(name) ? [rel] : [];
    });
  }

  it('no file outside app/onboarding names an /onboarding/* route, other than the sign-in start after a log out', () => {
    const all = files();
    expect(all).toContain('app/(tabs)/profile.tsx');
    const found = all
      .filter((rel) => !rel.startsWith('app/onboarding/'))
      // lib/otpView.ts names the two steps the code screen, inside onboarding, opens; lib/signedInEntry.ts (fix pass 2026-12-15) names the same two steps, and the group root and the
      // language and phone steps it moves a signed-in member away from, for the onboarding layout. Both are read only by app/onboarding.
      .filter((rel) => rel !== 'lib/otpView.ts' && rel !== 'lib/signedInEntry.ts')
      .flatMap((rel) => [...source(rel).matchAll(/['"`]\/onboarding\/[^'"`]*['"`]/g)].map((match) => `${rel} ${match[0]}`))
      .filter((line) => !line.endsWith("'/onboarding/language'"));
    expect(found).toEqual([]);
  });
});
