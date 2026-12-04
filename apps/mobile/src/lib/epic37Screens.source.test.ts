import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Epic 37 (NFR-030, DoD-S6): the mobile Vitest has no renderer, so the onboarding and gate screens are pinned on the source, in the style of `epic36Screens.source.test.ts`. Each
// story of the epic adds its files to EPIC_37_FILES, so the list stays exact; a file that is renamed or removed fails the first test. Story 37.1 is Language (MA-01) and
// Phone (MA-02): the frozen onboarding flows are pinned as text, the shared parts it built or extended are pinned as additive, and the scans below keep the files free of hex
// literals, physical sides, sentences and Material icons.

function path(rel: string): string {
  return fileURLToPath(new URL(`../${rel}`, import.meta.url));
}

function source(rel: string): string {
  return readFileSync(path(rel), 'utf8');
}

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

/** Quoted strings and JSX text with two or more words, i.e. a sentence in either language. Import paths, style values and identifiers have none. */
export function literalSentences(code: string): string[] {
  const body = stripComments(code);
  const quoted = [...body.matchAll(/(['"`])((?:(?!\1)[^\n\\])*)\1/g)].map((m) => m[2]).filter((text) => /[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]{2,}/.test(text) && !text.includes('${'));
  const jsxText = [...body.matchAll(/>\s*([^<>{}\n]*[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]{2,}[^<>{}\n]*)\s*</g)].map((m) => m[1]);
  return [...quoted, ...jsxText];
}

/** A physical side: a `marginLeft` or `paddingRight` style, a `left:` or `right:` offset, a `'left'` or `'right'` value (a `textAlign`). The safe-area `edges` list is exempt. */
export function physicalSides(code: string): string[] {
  const body = stripComments(code).replace(/\bedges=\{\[[^\]]*\]\}/g, '');
  return [
    ...body.matchAll(/\b(?:margin|padding|border)(?:Left|Right)\w*\b/g),
    ...body.matchAll(/\b(?:left|right)\s*:/g),
    ...body.matchAll(/['"`](?:left|right)['"`]/g),
  ].map((m) => m[0]);
}

export function hexLiterals(code: string): string[] {
  return [...stripComments(code).matchAll(/#[0-9A-Fa-f]{3,8}\b|\brgba?\(/g)].map((m) => m[0]);
}

export function materialIconsImports(code: string): string[] {
  return [...stripComments(code).matchAll(/MaterialIcons/g)].map((m) => m[0]);
}

const FORBIDDEN_IMPORT = /from\s+['"](@\/services\/[^'"]*|@\/lib\/supabase|expo-router[^'"]*|@\/lib\/offline-sync-context|@\/hooks\/use-(?!theme['"]|gym-accent-color['"])[^'"]*)['"]/;
const FORBIDDEN_CALL = /\bfetch\s*\(|\bsupabase\b|\bAlert\b|\buseFocusEffect\b|\buseRouter\b|\buseLocalSearchParams\b/;

/** The reasons a presentation file is not prop-only: a service, supabase, router, offline-context or data-hook import (the theme and accent hooks are allowed), or a fetch,
 * supabase, Alert, focus-effect or router-hook use. */
export function propOnlyViolations(code: string): string[] {
  const body = stripComments(code);
  const found: string[] = [];
  if (FORBIDDEN_IMPORT.test(body)) found.push('forbidden import');
  if (FORBIDDEN_CALL.test(body)) found.push('forbidden call');
  return found;
}

/** The Epic 37 screen files, by story. */
const EPIC_37_FILES = [
  // Story 37.1: Language and Phone (the screens keep the onboarding flows as the same text and compose; the option row is a shared prop-only part over a pure spec; the rules are pure).
  'app/onboarding/language.tsx',
  'app/onboarding/phone.tsx',
  'components/ui/OptionRow.tsx',
  'components/ui/PhoneInput.tsx',
  'lib/languageRows.ts',
  'lib/phoneExample.ts',
  'lib/phoneEntry.ts',
  'lib/ui/optionRowSpec.ts',
  // Story 37.2: the country picker (the sheet of MA-02; the shared bottom sheet, the shared input, a memoised prop-only row, and the search moved into a pure file).
  'components/ui/CountryPickerModal.tsx',
  'components/ui/CountryRow.tsx',
  'lib/countrySearch.ts',
  // Story 37.3: the code screen (MA-03; the screen keeps the verification as the same text, the boxes are a prop-only part, the rules are pure).
  'app/onboarding/otp.tsx',
  'components/ui/OtpInput.tsx',
  'lib/otpView.ts',
  // Story 37.4: the lockout screen (MA-04; the screen keeps the lockout logic as the same text, the rules are pure and in the same file as the code screen's).
  'app/onboarding/lockout.tsx',
  // Story 37.5: the profile step (MA-05; the screen keeps the write as the same text) and the step indicator (a shared presentation piece over a pure rule).
  'app/onboarding/profile.tsx',
  'components/ui/ProgressSteps.tsx',
  'lib/stepProgress.ts',
  'lib/onboardingProfile.ts',
  // Story 37.6: the goal and experience steps (MA-06 and MA-07; the screens keep the selection, the context and the pushes as the same text, the lists and rules are pure).
  'app/onboarding/goal.tsx',
  'app/onboarding/experience.tsx',
  'lib/onboardingOptions.ts',
  // Story 37.7: the plan step (MA-08; the screen keeps the load and the confirm as the same text, the summary and the skeleton are prop-only, the rules are pure, the log out is shared).
  'app/onboarding/plan.tsx',
  'components/plan/OnboardingPlanSkeleton.tsx',
  'components/plan/OnboardingPlanSummary.tsx',
  'lib/logOut.ts',
  'lib/onboardingPlanView.ts',
  // Story 37.8: the branded wait and the pure rules of the body-profile step (MA-27). The screen itself is scanned in its own block: it alone may mount the gym accent provider (with from=profile).
  'components/BrandedWait.tsx',
  'lib/onboardingBodyProfile.ts',
  // Story 37.9: the identity block of the two gates (MA-31 and MA-32; the one read of the gym's name and logo, a prop-only block and the pure decision). The gates themselves were restyled in Story 37.10 (listed below).
  'components/GateIdentity.tsx',
  'hooks/use-gate-branding.ts',
  'lib/gateIdentity.ts',
  // Story 37.10: the two gates restyled (MA-31 and MA-32; the logic stays the same text, Log out is the shared one) and the pure steps of the awaiting-registration diagram.
  'app/awaiting-registration.tsx',
  'app/suspended.tsx',
  'lib/awaitingSteps.ts',
] as const;

describe('the Epic 37 screen files', () => {
  it.each(EPIC_37_FILES)('%s exists', (file) => {
    expect(existsSync(path(file))).toBe(true);
  });

  it.each(EPIC_37_FILES)('%s has no literal sentence', (file) => {
    expect(literalSentences(source(file))).toEqual([]);
  });

  it.each(EPIC_37_FILES)('%s imports no MaterialIcons, holds no hex literal and no physical side', (file) => {
    expect(materialIconsImports(source(file))).toEqual([]);
    expect(hexLiterals(source(file))).toEqual([]);
    expect(physicalSides(source(file))).toEqual([]);
  });

  it.each(EPIC_37_FILES)('%s uses none of the old building blocks (ThemedText, ThemedView, Card, IconChip, the gym accent provider)', (file) => {
    expect(stripComments(source(file))).not.toMatch(/ThemedText|ThemedView|<Card\b|IconChip|GymAccentColorProvider|useGymAccentColor/);
  });
});

describe('the scanners can see what they look for (positive controls)', () => {
  it('a sentence', () => {
    expect(literalSentences(`const a = 'Enter your number';`)).toHaveLength(1);
    expect(literalSentences(`<Text>Language and phone</Text>`)).toHaveLength(1);
    expect(literalSentences(`import { x } from '@/components/ui/Text'; const c = "Français"; // a comment here`)).toEqual([]);
  });

  it('a physical side, a hex literal and a MaterialIcons import', () => {
    expect(physicalSides(`const s = { left: 8 };`)).toHaveLength(1);
    expect(physicalSides(`const s = { paddingStart: 8 }; // left`)).toEqual([]);
    expect(hexLiterals(`const c = '#F87171';`)).toHaveLength(1);
    expect(hexLiterals(`const c = 'transparent'; // #FFF`)).toEqual([]);
    expect(materialIconsImports(`import { MaterialIcons } from '@expo/vector-icons';`)).toHaveLength(1);
  });

  it('a service, supabase, router or offline-context import, and a fetch, Alert or router-hook call', () => {
    expect(propOnlyViolations(`import { getMyWeeklyGoal } from '@/services/weeklyGoal';`)).toEqual(['forbidden import']);
    expect(propOnlyViolations(`import { supabase } from '@/lib/supabase';`)).toEqual(['forbidden import', 'forbidden call']);
    expect(propOnlyViolations(`import { useRouter } from "expo-router";`)).toEqual(['forbidden import', 'forbidden call']);
    expect(propOnlyViolations(`import { useOfflineSync } from '@/lib/offline-sync-context';`)).toEqual(['forbidden import']);
    expect(propOnlyViolations(`import { useSession } from '@/hooks/use-session';`)).toEqual(['forbidden import']);
    expect(propOnlyViolations(`const r = await fetch(url);`)).toEqual(['forbidden call']);
    // The theme and accent hooks are not data hooks, and a comment naming a service is not an import.
    expect(propOnlyViolations(`import { useTheme } from '@/hooks/use-theme'; import { useAccent } from '@/hooks/use-gym-accent-color'; // see @/services/engagement`)).toEqual([]);
  });
});

describe('Language and phone (Story 37.1)', () => {
  const language = stripComments(source('app/onboarding/language.tsx'));
  const phone = stripComments(source('app/onboarding/phone.tsx'));
  const row = stripComments(source('components/ui/OptionRow.tsx'));
  const input = stripComments(source('components/ui/PhoneInput.tsx'));
  const layout = stripComments(source('app/onboarding/_layout.tsx'));
  const cwd = fileURLToPath(new URL('../..', import.meta.url));
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { onboarding: Node; phoneInput: Node };
  const fr = JSON.parse(source('locales/fr.json')) as { onboarding: Node; phoneInput: Node };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it('MA-01 keeps its three calls in today\'s order, as the same text, and no navigation but the push to the phone step', () => {
    expect(language).toMatch(/setLanguage\(language\);\s*void i18n\.changeLanguage\(language\);\s*router\.push\('\/onboarding\/phone'\);/);
    expect(language.match(/router\.push\(/g)).toHaveLength(1);
    expect(language.match(/i18n\.changeLanguage\(/g)).toHaveLength(1);
    expect(language).toContain('useState<MobileLocale>(() => detectDeviceLocale())');
    expect(language).toContain("from '@/lib/onboarding-context'");
  });

  it('MA-01 has two fixed rows from the one list, no flag, no old headings, no Continue and no back control', () => {
    expect(language).toContain('LANGUAGE_ROWS.map((row) => (');
    expect(language).toContain('label={row.name}');
    expect(language).not.toMatch(/headingEn|headingFr|language\.english|language\.french|🇬🇧|🇫🇷|\p{Regional_Indicator}/u);
    expect(language).not.toMatch(/BackControl|<Button\b|common\.continue|common\.back/);
  });

  it('MA-01: the label line is a header with each word tagged with its own language, the rows are a radio group, each spoken with a position, and each row is spoken in its language', () => {
    expect(language).toContain('accessibilityRole="header"');
    expect(language).toContain('accessibilityLanguage={word.code}');
    // Epic 37 review: a label on a non-accessible group View is never spoken on iOS or Android, so the group carries its role only; each row is spoken with its own name and position.
    expect(language).toContain('<View accessibilityRole="radiogroup">');
    expect(language).not.toMatch(/radiogroup"[^>]*accessibilityLabel/);
    expect(language).toContain("t('onboarding.language.rowLabel', { name: row.name, position: languageRowPosition(row.code), count: LANGUAGE_ROWS.length })");
    expect(language).toContain('accessibilityLanguage={row.code}');
    expect(language).toContain('titleHeadline');
    expect(language).toContain('selected={selected === row.code}');
  });

  it('MA-01 has one stable handler for the memoised rows and the safe area is applied once (SafeAreaView, no frame, no extra inset)', () => {
    expect(language).toMatch(/const selectLanguage = useCallback\(/);
    expect(language).toContain('onSelect={selectLanguage}');
    expect(language.match(/<SafeAreaView/g)).toHaveLength(1);
    expect(language).not.toMatch(/useSafeAreaInsets|FormFrame/);
  });

  it('the option row is prop-only, memoised, a radio with the checked state, and draws its line in a slot that never changes size', () => {
    expect(propOnlyViolations(row)).toEqual([]);
    expect(row).toContain('export const OptionRow = memo(OptionRowBase);');
    expect(row).toContain('accessibilityRole="radio"');
    expect(row).toContain('accessibilityState={{ checked: selected }}');
    expect(row).toContain('accessibilityLanguage={accessibilityLanguage}');
    expect(row).toContain('height: spec.underlineSlot');
    expect(row).toContain('<FocusRing visible={focus.focused} radius={0} inside />');
    expect(row).toContain('size="md"');
    expect(row).not.toMatch(/opacity|Animated|useWindowDimensions/);
  });

  it('MA-02 keeps the onboarding flow as the same text: schema, existence check before the OTP send, setPhone and push after, finally', () => {
    const flow = phone.slice(phone.indexOf('async function handleContinue()'), phone.indexOf('const errorMessage'));
    expect(flow.indexOf('phoneEntrySchema.safeParse({ phone })')).toBeGreaterThan(-1);
    expect(flow.indexOf("supabase.rpc('phone_has_membership', {")).toBeGreaterThan(flow.indexOf('phoneEntrySchema.safeParse({ phone })'));
    expect(flow.indexOf("supabase.auth.signInWithOtp({ phone: parsed.data.phone })")).toBeGreaterThan(flow.indexOf("supabase.rpc('phone_has_membership'"));
    expect(flow).toContain('p_phone: parsed.data.phone,');
    expect(flow).toMatch(/setPhone\(parsed\.data\.phone\);\s*router\.push\('\/onboarding\/otp'\);/);
    expect(flow.indexOf('setPhone(parsed.data.phone)')).toBeGreaterThan(flow.indexOf('signInWithOtp'));
    expect(flow).toMatch(/\} finally \{\s*setSubmitting\(false\);\s*\}/);
    expect(flow).toContain('setSubmitting(true);');
    expect(flow).toContain("setError('notRegistered');");
    expect(flow.match(/setError\(sendFailureKind\(isConnectedRef\.current\)\);/g)).toHaveLength(3);
    expect(phone).toContain('if (!hasMembership) {');
    expect(phone.match(/router\.push\(/g)).toHaveLength(1);
    expect(phone.match(/signInWithOtp\(/g)).toHaveLength(1);
  });

  it('MA-02: Continue is disabled only while the field is empty; a tap on an invalid number shows the error, announces it again and moves focus to the field', () => {
    expect(phone).toContain('disabled={fieldEmpty}');
    expect(phone).not.toMatch(/disabled=\{!phone\}/);
    expect(phone).toMatch(/if \(!parsed\.success\) \{\s*setError\('invalid'\);\s*setErrorAttempt\(\(attempt\) => attempt \+ 1\);\s*numberRef\.current\?\.focus\(\);\s*return;\s*\}/);
    expect(phone).toContain('key={`${error}-${errorAttempt}`}');
    expect(phone).toContain('loading={submitting}');
  });

  it('MA-02 validates on blur after an edit and clears on a valid edit, through the pure rules, never per keystroke', () => {
    expect(phone).toContain('if (showInvalidOnBlur(edited, fieldEmpty, phone)) setError(\'invalid\');');
    expect(phone).toContain('setError((current) => errorAfterEdit(current, next));');
    expect(phone).toContain('onNumberBlur={handleNumberBlur}');
    expect(phone).toContain('onEmptyChange={setFieldEmpty}');
    // No effect or handler validates on a value change: the only setError('invalid') calls are the blur rule and the Continue tap.
    expect(phone.match(/setError\('invalid'\)/g)).toHaveLength(2);
  });

  it('MA-02 speaks its error through LiveAlert (a raw live region is ignored on iOS), the field hint carries it, and the failed send is warning, never red', () => {
    expect(phone).toContain('<LiveAlert');
    expect(phone).not.toContain('accessibilityLiveRegion');
    expect(phone).toContain('accessibilityHint={errorMessage ? `${errorMessage} ${subtitle}` : subtitle}');
    expect(phone).toContain("name=\"warning-circle\"");
    expect(phone).toContain("colors.status.warning.text : colors.status.danger.text");
    expect(phone).toContain('invalid={phoneFieldInvalid(error)}');
    expect(hexLiterals(source('app/onboarding/phone.tsx'))).toEqual([]);
    expect(source('app/onboarding/phone.tsx')).not.toContain('#F87171');
  });

  it('MA-02 reads the connectivity flag at the moment the send fails (a ref kept current), not at render', () => {
    expect(phone).toContain('const isConnectedRef = useRef(isConnected);');
    expect(phone).toMatch(/useEffect\(\(\) => \{\s*isConnectedRef\.current = isConnected;\s*\}, \[isConnected\]\);/);
  });

  it('MA-02 sits in the shared form frame with Continue pinned, the back control at the start, a headline title with the header role, and the inset applied once', () => {
    expect(phone).toContain('<FormFrame action={<Button label={t(\'common.continue\')}');
    expect(phone).toContain('<BackControl kind="back" onPress={() => router.back()} />');
    expect(phone).toContain('<Text variant="headline" accessibilityRole="header">');
    expect(phone).toContain("edges={['top', 'left', 'right']}");
    expect(phone).toContain("accessibilityLabel={t('onboarding.phone.title')}");
    expect(phone).toContain('autoFocus');
    expect(phone).toContain('telephoneAutofill');
    expect(phone).not.toMatch(/ScrollView|useSafeAreaInsets|ActivityIndicator/);
    // The frame owns the scroll, its tap persistence and the bottom inset.
    const frame = stripComments(source('components/ui/FormFrame.tsx'));
    expect(frame).toContain('keyboardShouldPersistTaps="handled"');
  });

  it('PhoneInput only gained optional props; onChange still emits a valid E.164 string or null; the Sub-Saharan list and the held country stay', () => {
    const props = input.slice(input.indexOf('export interface PhoneInputProps'), input.indexOf('export function PhoneInput('));
    for (const name of ['showExample', 'exampleFallback', 'onEmptyChange', 'onNumberBlur', 'invalid', 'telephoneAutofill', 'ref']) {
      expect(props, name).toMatch(new RegExp(`\\b${name}\\?:`));
    }
    for (const name of ['value', 'onChange']) expect(props, name).toMatch(new RegExp(`\\b${name}: `));
    expect(input).toContain('const next = parsed?.isValid() ? parsed.number : null;');
    expect(input).toContain('onChange(next);');
    expect(input).toContain('isTargetCountry(code) && Boolean(COUNTRY_NAMES[code])');
    expect(input).toContain('const heldCountry');
  });

  it('PhoneInput takes the shared field look from inputSpec, is never disabled by opacity alone, stacks the country button above 130% font scale and has the autofill hints off by default', () => {
    expect(input).toContain("import { inputSpec } from '@/lib/ui/inputSpec';");
    expect(input).toContain("import { phoneRowStacks } from '@/lib/largeFontLayout';");
    expect(input).toContain('const stacked = phoneRowStacks(fontScale);');
    expect(input).toContain('disabled: Boolean(disabled)');
    expect(input).not.toMatch(/opacity/);
    expect(input).toContain("telephoneAutofill = false");
    expect(input).toContain("textContentType={telephoneAutofill ? 'telephoneNumber' : undefined}");
    expect(input).toContain("autoComplete={telephoneAutofill ? 'tel' : undefined}");
    expect(input).toContain('onEmptyChange?.(digits === \'\');');
    expect(input).toContain('accessibilityLabel={accessibilityLabel}');
    expect(input).toContain('accessibilityHint={fieldHint}');
    expect(input).toContain("const fieldHint = [accessibilityHint, exampleLine].filter(Boolean).join(' ') || undefined;");
    expect(input).toContain('<FocusRing visible={numberSpec.ring}');
  });

  it('the other callers of PhoneInput and the language and onboarding logic are byte-identical to HEAD', () => {
    const files = [
      'src/app/renew.tsx',
      'src/app/pay-session.tsx',
      'src/components/payment/PaymentPayerPhone.tsx',
      'src/lib/i18n.ts',
      'src/lib/languageSync.ts',
      'src/lib/supabase.ts',
      'src/hooks/use-session.tsx',
    ];
    const result = spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd });
    expect(result.status).toBe(0);
  });

  it('the sequencing guard is the same text, and the Stack is a fade under Reduce Motion (the Epic 32 closure item)', () => {
    expect(layout).toContain("if (pathname.startsWith('/onboarding/phone') && language === null) {");
    expect(layout).toContain("router.replace('/onboarding/language');");
    expect(layout).toContain("if ((pathname.startsWith('/onboarding/otp') || pathname.startsWith('/onboarding/lockout')) && phone === null) {");
    expect(layout).toContain("router.replace(language === null ? '/onboarding/language' : '/onboarding/phone');");
    expect(layout).toContain("pathname.startsWith('/onboarding/experience') && goal === null");
    expect(layout).toContain("pathname.startsWith('/onboarding/plan') && experienceLevel === null");
    expect(layout).toContain('}, [pathname, language, phone, otpVerified, goal, experienceLevel, router]);');
    expect(layout).toContain('const reduceMotion = useReduceMotion();');
    expect(layout).toContain("<Stack screenOptions={{ headerShown: false, animation: reduceMotion ? 'fade' : 'default' }}>");
    expect(layout).toContain('<Stack.Screen name="lockout" options={{ gestureEnabled: false }} />');
    expect(layout).not.toContain('GymAccentColorProvider');
  });

  it('phone.tsx left the hex allowlist and the allowlist only shrank', () => {
    const allowlist = JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] };
    expect(allowlist.files).not.toContain('src/app/onboarding/phone.tsx');
    expect(allowlist.files.length).toBeLessThanOrEqual(3);
  });

  it('the new copy is in both languages with the same placeholders, the old language keys are gone, and the example line is one message', () => {
    const languageKeys = (tree: { onboarding: Node }) => tree.onboarding.language as Node;
    expect(languageKeys(en)).toEqual({ rowLabel: '{{name}}, {{position}} of {{count}}' });
    expect(Object.keys(languageKeys(fr))).toEqual(['rowLabel']);
    expect(holes(languageKeys(fr).rowLabel as string)).toEqual(holes(languageKeys(en).rowLabel as string));
    expect(holes(en.phoneInput.example as string)).toEqual(['example']);
    expect(holes(fr.phoneInput.example as string)).toEqual(['example']);
    const phoneKeys = (tree: { onboarding: Node }) => Object.keys(tree.onboarding.phone as Node).sort();
    expect(phoneKeys(fr)).toEqual(phoneKeys(en));
    for (const key of ['helper', 'errorOffline']) {
      expect(typeof (en.onboarding.phone as Node)[key]).toBe('string');
      expect(typeof (fr.onboarding.phone as Node)[key]).toBe('string');
    }
    // The generic helper is no longer a Cameroon example.
    expect((en.onboarding.phone as Node).helper).not.toMatch(/\+237/);
    expect((fr.onboarding.phone as Node).helper).not.toMatch(/\+237/);
  });

  it('no session-expired redirect or string exists in the app (UX-DR99 is unverified; nothing is built), checked again on 2026-12-02', () => {
    const result = spawnSync('grep', ['-rqiE', 'session[ -]?expired|sessionExpired', 'src', '--include=*.ts', '--include=*.tsx', '--include=*.json', '--exclude=*.test.ts', '--exclude=*.test.tsx'], { cwd });
    // grep -q: status 1 is no match anywhere (0 is a match, 2 is an error).
    expect(result.status).toBe(1);
  });
});

describe('Country picker (Story 37.2)', () => {
  const picker = stripComments(source('components/ui/CountryPickerModal.tsx'));
  const countryRow = stripComments(source('components/ui/CountryRow.tsx'));
  const search = stripComments(source('lib/countrySearch.ts'));
  const sheet = stripComments(source('components/ui/BottomSheet.tsx'));
  const input = stripComments(source('components/ui/PhoneInput.tsx'));
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { phoneInput: Node };
  const fr = JSON.parse(source('locales/fr.json')) as { phoneInput: Node };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it('the picker is the shared full-height BottomSheet with the title, the opener to return focus to, the keyboard rule and a list body; no Modal, ScrollView or TextInput of its own', () => {
    expect(picker).toContain("import { BottomSheet } from '@/components/ui/BottomSheet';");
    expect(picker).toContain("title={t('phoneInput.selectCountry')} returnFocusRef={returnFocusRef} fullHeight avoidKeyboard listBody>");
    expect(picker).toContain('onClose={handleClose}');
    expect(picker).not.toMatch(/<Modal\b|\bpresentationStyle\b|<ScrollView\b|<TextInput\b|<SafeAreaView\b/);
    expect(picker).toContain("import { Input } from '@/components/ui/Input';");
    expect(picker).toContain("label={t('phoneInput.searchCountry')}");
  });

  it('the search field does not take focus when the sheet opens (the title does), and does not auto-correct', () => {
    expect(picker).not.toMatch(/autoFocus/);
    expect(picker).toContain('autoCorrect={false}');
    expect(picker).toContain('autoCapitalize="none"');
  });

  it('the list is one virtualised FlatList: a stable renderItem and keyExtractor, taps handled while the keyboard is up, no closure built per row', () => {
    expect(picker).toContain('<FlatList');
    expect(picker).toContain('keyboardShouldPersistTaps="handled"');
    expect(picker).toContain('keyboardDismissMode="on-drag"');
    expect(picker).toContain('renderItem={renderItem}');
    expect(picker).toContain('keyExtractor={keyExtractor}');
    expect(picker).toMatch(/const renderItem = useCallback\(\s*\(\{ item \}: \{ item: PickerCountry \}\) => \(/);
    expect(picker).toContain('[selectedCode, stacked, handleSelect],');
    expect(picker).toMatch(/^const keyExtractor = \(item: PickerCountry\) => item\.code;$/m);
    expect(picker).not.toMatch(/renderItem=\{\(/);
    expect(picker).not.toMatch(/onSelect=\{\(/);
    expect(picker).not.toContain('getItemLayout');
  });

  it('selecting and every way of closing clear the query, then call the same callbacks; the countries are the caller\'s, never re-sorted or re-filtered but by the query', () => {
    expect(picker).toMatch(/const handleClose = useCallback\(\(\) => \{\s*setQuery\(''\);\s*onClose\(\);\s*\}, \[onClose\]\);/);
    expect(picker).toMatch(/\(code: string\) => \{\s*setQuery\(''\);\s*onSelect\(code\);\s*\}/);
    expect(picker).toContain('useMemo(() => filterCountries(countries, query), [countries, query])');
    expect(picker).not.toMatch(/\.sort\(|localeCompare/);
    expect(picker).toContain("from '@/lib/countrySearch'");
    expect(picker).not.toMatch(/foldForSearch|normalize\('NFD'\)/);
    expect(picker).toContain('export interface PickerCountry {\n  code: string;\n  name: string;\n  callingCode: string;\n}');
  });

  it('an empty result is the one announced line through LiveAlert, never a raw live region', () => {
    expect(picker).toContain("<LiveAlert message={t('phoneInput.noCountryMatches')}");
    expect(picker).toContain("{t('phoneInput.noCountryMatches')}");
    expect(picker).not.toMatch(/accessibilityLiveRegion|liveRegionProps/);
    expect(picker).toContain("import { countryRowStacks } from '@/lib/largeFontLayout';");
    expect(picker).toContain('const stacked = countryRowStacks(fontScale);');
  });

  it('the row is memoised and prop-only, on the list-row spec, with one spoken label, the selected state, a silent flag, the name at body-strong and the dial code at body-small', () => {
    expect(countryRow).toContain('export const CountryRow = memo(CountryRowBase);');
    expect(countryRow).toContain("import { listRowOnRaisedSpec } from '@/lib/ui/structureSpec';");
    expect(countryRow).toContain("accessibilityLabel={t('phoneInput.countryRow', { name, code: callingCode })}");
    expect(countryRow).toContain('accessibilityState={accessibilityState}');
    expect(countryRow).toContain('const accessibilityState = useMemo(() => ({ selected }), [selected]);');
    expect(countryRow).toContain('accessibilityElementsHidden importantForAccessibility="no-hide-descendants"');
    expect(countryRow).toContain('allowFontScaling={false}');
    expect(countryRow).toContain('<Text variant="body-strong">{name}</Text>');
    expect(countryRow.match(/variant="body-small" themeColor="textSecondary"/g)).toHaveLength(2);
    expect(countryRow).toContain('<Icon name="check" size="md" color="text-primary" />');
    expect(countryRow).toContain('const handlePress = useCallback(() => onSelect(code), [onSelect, code]);');
    expect(countryRow).toContain('onPress={handlePress}');
    expect(countryRow).toContain('<FocusRing visible={focus.focused} radius={0} inside />');
    expect(countryRow).not.toMatch(/opacity|Animated/);
    expect(propOnlyViolations(source('components/ui/CountryRow.tsx'))).toEqual([]);
    expect(propOnlyViolations(source('components/ui/CountryPickerModal.tsx'))).toEqual([]);
  });

  it('the dial code drops under the name when stacked, and the check slot is always reserved', () => {
    expect(countryRow).toMatch(/\{stacked \? \(\s*<Text variant="body-small" themeColor="textSecondary">\s*\{dial\}\s*<\/Text>\s*\) : null\}/);
    expect(countryRow).toMatch(/\{stacked \? null : \(\s*<Text variant="body-small" themeColor="textSecondary" style=\{styles\.code\}>/);
    expect(countryRow).toContain('<View style={styles.checkSlot}>{selected ?');
    expect(countryRow).toContain('const CHECK_SLOT = 24;');
    expect(countryRow).toContain('const FLAG_SIZE = 24;');
  });

  it('the search and the flag moved out unchanged: the same expressions, in a pure file', () => {
    expect(search).toContain(".normalize('NFD')");
    expect(search).toContain(".replace(/[\\u0300-\\u036f]/g, '')");
    expect(search).toContain('.replace(/[\\u2018\\u2019]/g, "\'")');
    expect(search).toContain('.toLowerCase()');
    expect(search).toContain('const normalized = foldForSearch(query.trim());');
    expect(search).toContain('foldForSearch(country.name).includes(normalized) || country.callingCode.includes(normalized)');
    expect(search).toContain('String.fromCodePoint(127397 + char.charCodeAt(0))');
    expect(search).not.toMatch(/react-native/);
  });

  it('the flag emoji are drawn in one place only, the country row', () => {
    const walk = (dir: string, out: string[] = []): string[] => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
      }
      return out;
    };
    const root = fileURLToPath(new URL('../', import.meta.url));
    const users = walk(root)
      .filter((file) => /flagEmoji\(/.test(stripComments(readFileSync(file, 'utf8'))))
      .map((file) => file.slice(root.length));
    expect(users.sort()).toEqual(['components/ui/CountryRow.tsx', 'lib/countrySearch.ts']);
  });

  it('BottomSheet only gained the optional listBody prop: without it the body is the same ScrollView', () => {
    expect(sheet).toContain('listBody?: boolean;');
    expect(sheet).toContain('footer, listBody = false, testID }: BottomSheetProps)');
    expect(sheet).toContain('<ScrollView style={fullHeight ? styles.bodyFull : styles.body} bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={contentStyle}>');
    expect(sheet).toContain('{listBody ? (\n            <View style={[styles.bodyFull, contentStyle]}>{children}</View>');
  });

  it('PhoneInput gave the picker its opener and a dismissed keyboard, and kept the selection and the emitted value as the same text', () => {
    expect(input).toContain('const countryButtonRef = useRef<HostInstance>(null);');
    expect(input).toContain('ref={countryButtonRef}');
    expect(input).toContain('returnFocusRef={countryButtonRef}');
    expect(input).toMatch(/function handleOpenPicker\(\) \{\s*Keyboard\.dismiss\(\);\s*setPickerVisible\(true\);\s*\}/);
    expect(input).toContain('onPress={handleOpenPicker}');
    expect(input).toMatch(/function handleSelectCountry\(code: string\) \{\s*const nextCountry = code as CountryCode;\s*setFieldState\(\{ country: nextCountry, nationalNumber \}\);\s*setPickerVisible\(false\);\s*emit\(nextCountry, nationalNumber\);\s*\}/);
    expect(input).toContain('onClose={() => setPickerVisible(false)}');
    expect(input).toContain('countries={options}');
    expect(input).toContain('selectedCode={country}');
    expect(input).toContain('const next = parsed?.isValid() ? parsed.number : null;');
  });

  it('the new copy is in both languages with the same placeholders, and the old "No country found" key is gone', () => {
    expect(holes(en.phoneInput.countryRow as string)).toEqual(['code', 'name']);
    expect(holes(fr.phoneInput.countryRow as string)).toEqual(['code', 'name']);
    for (const key of ['searchCountry', 'noCountryMatches', 'selectCountry']) {
      expect(typeof en.phoneInput[key]).toBe('string');
      expect(typeof fr.phoneInput[key]).toBe('string');
    }
    expect(en.phoneInput.noCountryFound).toBeUndefined();
    expect(fr.phoneInput.noCountryFound).toBeUndefined();
    expect(en.phoneInput.noCountryMatches).toBe('No country matches');
    expect(Object.keys(fr.phoneInput).sort()).toEqual(Object.keys(en.phoneInput).sort());
  });
});

describe('Verification code (Story 37.3)', () => {
  const screen = stripComments(source('app/onboarding/otp.tsx'));
  const boxes = stripComments(source('components/ui/OtpInput.tsx'));
  const view = stripComments(source('lib/otpView.ts'));
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { onboarding: { otp: Node } };
  const fr = JSON.parse(source('locales/fr.json')) as { onboarding: { otp: Node } };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
  const between = (from: string, to: string) => screen.slice(screen.indexOf(from), screen.indexOf(to));

  it('the constants and the countdown effect are the same text', () => {
    expect(screen).toContain('const CODE_LENGTH = 6;');
    expect(screen).toContain('const INITIAL_COUNTDOWN_SECONDS = 60;');
    expect(screen).toMatch(
      /useEffect\(\(\) => \{\s*if \(countdown <= 0\) return;\s*const timer = setInterval\(\(\) => setCountdown\(\(c\) => Math\.max\(0, c - 1\)\), 1000\);\s*return \(\) => clearInterval\(timer\);\s*\}, \[countdown\]\);/,
    );
  });

  it('verifyCode takes the code as an argument and keeps its calls in order: verifyOtp, the display_name lookup, setOtpVerified, the account state read, then the held step goal or profile', () => {
    const flow = between('async function verifyCode(codeToVerify: string) {', 'function handleCodeChange');
    expect(flow).toMatch(/if \(!phone\) return;\s*setVerifying\(true\);\s*setError\(null\);/);
    expect(flow).toMatch(/supabase\.auth\.verifyOtp\(\{\s*phone,\s*token: codeToVerify,\s*type: 'sms',\s*\}\)/);
    expect(flow).toContain('if (verifyError || !data.session) {');
    expect(flow).toMatch(/\.from\('users'\)\s*\.select\('display_name'\)\s*\.eq\('id', data\.session\.user\.id\)\s*\.single\(\);/);
    expect(flow.indexOf('verifyOtp')).toBeLessThan(flow.indexOf(".from('users')"));
    expect(flow).toMatch(/setOtpVerified\(true\);\s*await withTimeout\(refresh\(\), ACCOUNT_READ_TIMEOUT_MS\);\s*setHeldStep\(userRow\?\.display_name \? '\/onboarding\/goal' : '\/onboarding\/profile'\);/);
    expect(flow.indexOf('setOtpVerified(true)')).toBeGreaterThan(flow.indexOf(".from('users')"));
    expect(flow).toMatch(/\} finally \{\s*setVerifying\(false\);\s*\}/);
    expect(screen.match(/supabase\.auth\.verifyOtp\(/g)).toHaveLength(1);
    expect(screen.match(/router\.replace\(/g)).toHaveLength(2);
  });

  it('a wrong code clears the code and gives the wrong-code feedback; a user-lookup failure keeps the code; a thrown error clears it with no shake', () => {
    const flow = between('async function verifyCode(codeToVerify: string) {', 'function handleCodeChange');
    expect(flow).toMatch(/if \(verifyError \|\| !data\.session\) \{\s*showError\('incorrect'\);\s*setCode\(''\);\s*playWrongCodeFeedback\(\);\s*return;\s*\}/);
    expect(flow).toMatch(/if \(userError\) \{\s*showError\(otpFailureKind\(isConnectedRef\.current\)\);\s*return;\s*\}/);
    expect(flow).toMatch(/\} catch \{\s*showError\(otpFailureKind\(isConnectedRef\.current\)\);\s*setCode\(''\);\s*\}/);
    expect(flow).not.toContain('playShake');
  });

  it('handleCodeChange is the same text: strip non-digits, slice to six, set, auto-submit on the sixth when not verifying', () => {
    expect(screen).toMatch(
      /function handleCodeChange\(next: string\) \{\s*const digits = next\.replace\(\/\[\^0-9\]\/g, ''\)\.slice\(0, CODE_LENGTH\);\s*setCode\(digits\);\s*if \(digits\.length === CODE_LENGTH && !verifying\) \{\s*void verifyCode\(digits\);\s*\}\s*\}/,
    );
  });

  it('handleResend keeps its guard, its calls in order, the lockout replace and the restart as the same text', () => {
    const flow = between('async function handleResend() {', 'const errorMessage');
    expect(flow).toMatch(/if \(countdown > 0 \|\| !phone \|\| resending\) return;\s*setResending\(true\);/);
    expect(flow).toContain("supabase.rpc('record_otp_resend', { p_phone: phone })");
    expect(flow).toContain('const result = Array.isArray(resendResult) ? resendResult[0] : resendResult;');
    expect(flow).toMatch(/if \(rpcError \|\| !result\) \{\s*showError\(otpFailureKind\(isConnectedRef\.current\)\);\s*return;\s*\}/);
    expect(flow).toMatch(/if \(!result\.allowed\) \{\s*router\.replace\(\{ pathname: '\/onboarding\/lockout', params: \{ lockedUntil: result\.locked_until \?\? '' \} \}\);\s*return;\s*\}/);
    expect(flow.indexOf('record_otp_resend')).toBeLessThan(flow.indexOf('signInWithOtp'));
    expect(flow).toMatch(/supabase\.auth\.signInWithOtp\(\{ phone \}\);\s*if \(otpError\) \{\s*showError\(otpFailureKind\(isConnectedRef\.current\)\);\s*return;\s*\}\s*setCountdown\(INITIAL_COUNTDOWN_SECONDS\);\s*setCode\(''\);/);
    expect(flow).toMatch(/\} finally \{\s*setResending\(false\);\s*\}/);
    expect(screen.match(/signInWithOtp\(/g)).toHaveLength(1);
  });

  it('the shake keeps its four timings; the haptic is the Warning notification, called once, behind the pure feedback choice', () => {
    expect(screen).toMatch(
      /Animated\.timing\(shake, \{ toValue: 8, duration: 50, useNativeDriver: true \}\),\s*Animated\.timing\(shake, \{ toValue: -8, duration: 50, useNativeDriver: true \}\),\s*Animated\.timing\(shake, \{ toValue: 8, duration: 50, useNativeDriver: true \}\),\s*Animated\.timing\(shake, \{ toValue: 0, duration: 50, useNativeDriver: true \}\),/,
    );
    expect(screen).toContain('const feedback = wrongCodeFeedback(reduceMotion);');
    expect(screen).toContain('if (feedback.shake) playShake();');
    expect(screen).toContain('if (feedback.haptic) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});');
    expect(screen.match(/playShake\(\);/g)).toHaveLength(1);
    expect(screen.match(/Haptics\./g)).toHaveLength(2);
    expect(screen).toContain('const reduceMotion = useReduceMotion();');
    expect(view).toContain('return reduceMotion ? FEEDBACK.reduced : FEEDBACK.full;');
  });

  it('there is exactly one TextInput, hidden, number-pad, capped by length and not editable while verifying; no second field and no per-box input', () => {
    expect(boxes.match(/<TextInput\b/g)).toHaveLength(1);
    expect(boxes).toContain('keyboardType="number-pad"');
    expect(boxes).toContain('maxLength={length}');
    expect(boxes).toContain('editable={editable}');
    expect(boxes).toContain('hiddenInput: { position: \'absolute\', opacity: 0, height: 1, width: 1 }');
    expect(screen).toContain('editable={!verifying}');
    expect(screen).toContain('autoFocus');
    expect(screen).not.toMatch(/<TextInput\b/);
  });

  it('the input is the one field assistive technology sees (named, with its error as the hint); the boxes and their row are hidden from it', () => {
    expect(boxes).toContain('accessibilityLabel={accessibilityLabel}');
    expect(boxes).toContain('accessibilityHint={accessibilityHint}');
    expect(boxes).toContain('<Pressable onPress={() => inputRef.current?.focus()} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">');
    expect(screen).toContain("accessibilityLabel={t('onboarding.otp.codeLabel', { count: CODE_LENGTH })}");
    expect(screen).toContain('accessibilityHint={errorMessage ?? undefined}');
    // One target, not six: no Pressable per box.
    expect(boxes.match(/<Pressable\b/g)).toHaveLength(1);
  });

  it('the one-time-code hints are on (an [ASSUMPTION] the owner checks on a device) and are the only autofill props', () => {
    expect(boxes).toContain('textContentType="oneTimeCode"');
    expect(boxes).toContain('autoComplete="sms-otp"');
  });

  it('the boxes are always left to right, on the shared input look, never disabled by opacity, with the digit in the numeral style and the ring on the next box', () => {
    expect(boxes).toContain("direction: 'ltr'");
    expect(boxes).toContain("import { inputSpec } from '@/lib/ui/inputSpec';");
    expect(boxes).toContain('inputSpec(OTP_BOX_INPUT_FLAGS[state], theme.colors, accent)');
    expect(boxes).toContain('<Text variant="stat-numeral"');
    expect(boxes).toContain('const metrics = otpBoxMetrics(windowWidth, length);');
    expect(boxes).toContain('<FocusRing visible={focus.focused && i === active} radius={radiusTokens.control} />');
    expect(boxes).toContain('otpBoxState(i, value.length, { disabled: !editable, invalid })');
    expect(boxes).not.toMatch(/opacity: (?!0\b)|GymAccentColorProvider|useGymAccentColor\b/);
    expect(propOnlyViolations(source('components/ui/OtpInput.tsx'))).toEqual([]);
  });

  it('the screen sits in the shared frame with no pinned action, the back control at the start, a headline title with the header role, and the inset applied once', () => {
    expect(screen).toContain('<FormFrame>');
    expect(screen).toContain('<BackControl kind="back" onPress={() => router.back()} />');
    expect(screen).toContain('<Text variant="headline" accessibilityRole="header">');
    expect(screen).toContain("edges={['top', 'left', 'right']}");
    expect(screen).not.toMatch(/ScrollView|useSafeAreaInsets|ThemedText|ThemedView|Pressable/);
    expect(screen).not.toMatch(/GymAccentColorProvider|useGymAccentColor/);
  });

  it('the masked line is spoken as the last four digits, and the status line is at least 24 high, never a fixed height', () => {
    expect(screen).toContain("accessibilityLabel={t('onboarding.otp.subtitleSentToSpoken', { lastDigits: phoneLastDigits(phone) })}");
    expect(screen).toContain('statusLine: { minHeight: 24, justifyContent: \'center\' }');
    expect(screen).not.toMatch(/\bheight: 24\b/);
  });

  it('every failure speaks through LiveAlert (never a raw live region), the wrong code is the only danger line, and the same words are announced again on a second failure', () => {
    expect(screen).toContain('<LiveAlert key={`${error}-${errorAttempt}`} message={errorMessage} style={styles.errorLine}>');
    expect(screen).not.toContain('accessibilityLiveRegion');
    expect(screen).toContain('<Icon name="warning-circle"');
    expect(screen).toContain("errorTone === 'warning' ? colors.status.warning.text : colors.status.danger.text");
    expect(screen).toMatch(/function showError\(kind: OtpErrorKind\) \{\s*setError\(kind\);\s*setErrorAttempt\(\(attempt\) => attempt \+ 1\);\s*\}/);
    expect(screen).toContain('const boxesInvalid = error === \'incorrect\' && code.length === 0;');
    // No raw message string is ever set as the error any more.
    expect(screen).not.toMatch(/setError\(t\(/);
  });

  it('the connectivity flag is read at the moment a call fails (a ref kept current), for all four failure points', () => {
    expect(screen).toContain('const isConnectedRef = useRef(isConnected);');
    expect(screen).toMatch(/useEffect\(\(\) => \{\s*isConnectedRef\.current = isConnected;\s*\}, \[isConnected\]\);/);
    expect(screen.match(/showError\(otpFailureKind\(isConnectedRef\.current\)\);/g)).toHaveLength(4);
  });

  it('the resend row is a tertiary button disabled while counting with a spinner while sending, and a countdown line that is not a live region', () => {
    expect(screen).toContain('<Button variant="tertiary" label={t(\'onboarding.otp.resendLink\')} disabled={countdown > 0 || verifying} loading={resending} onPress={handleResend} />');
    expect(screen).toContain('{resendLineVisible(countdown) ? (');
    expect(screen).toContain("t('onboarding.otp.resendIn', { countdown: resendCountdownText(countdown) })");
    expect(screen).toContain("t('onboarding.otp.resendIn', { countdown: spokenCountdown(t, countdown) })");
    expect(screen).toContain('flexWrap: \'wrap\'');
    expect(screen).not.toMatch(/formatCountdown|padStart/);
  });

  it('otp.tsx left the hex allowlist, the old red is gone, and the allowlist only shrank', () => {
    const allowlist = JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] };
    expect(allowlist.files).not.toContain('src/app/onboarding/otp.tsx');
    expect(allowlist.files.length).toBeLessThanOrEqual(3);
    expect(source('app/onboarding/otp.tsx')).not.toContain('#F87171');
    expect(hexLiterals(source('app/onboarding/otp.tsx'))).toEqual([]);
  });

  it('the sequencing guard, the lockout screen, the onboarding context and the other onboarding logic are byte-identical to HEAD (the layout keeps its phone === null redirect for the code step)', () => {
    const files = ['src/app/onboarding/_layout.tsx', 'src/app/onboarding/phone.tsx', 'src/lib/supabase.ts', 'src/hooks/use-session.tsx', 'src/lib/i18n.ts'];
    const cwd = fileURLToPath(new URL('../..', import.meta.url));
    expect(spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd }).status).toBe(0);
    expect(stripComments(source('app/onboarding/_layout.tsx'))).toContain("if ((pathname.startsWith('/onboarding/otp') || pathname.startsWith('/onboarding/lockout')) && phone === null) {");
  });

  it('the new copy is in both languages with the same placeholders, the old countdown key is gone and the wrong-code sentence is the epic\'s', () => {
    const keys = (tree: { onboarding: { otp: Node } }) => Object.keys(tree.onboarding.otp).sort();
    expect(keys(fr)).toEqual(keys(en));
    for (const key of ['subtitleSentToSpoken', 'codeLabel', 'resendIn', 'errorOffline', 'errorIncorrect', 'errorNetwork', 'subtitleSentTo', 'title', 'resendLink']) {
      expect(typeof en.onboarding.otp[key], key).toBe('string');
      expect(holes(fr.onboarding.otp[key] as string), key).toEqual(holes(en.onboarding.otp[key] as string));
    }
    expect(en.onboarding.otp.resendCountdown).toBeUndefined();
    expect(fr.onboarding.otp.resendCountdown).toBeUndefined();
    expect(en.onboarding.otp.errorIncorrect).toBe("That code isn't right. Try again.");
    expect(en.onboarding.otp.errorOffline).toBe((JSON.parse(source('locales/en.json')) as { onboarding: { phone: Node } }).onboarding.phone.errorOffline);
    expect(holes(en.onboarding.otp.codeLabel as string)).toEqual(['count']);
  });
});

describe('Lockout (Story 37.4)', () => {
  const screen = stripComments(source('app/onboarding/lockout.tsx'));
  const view = stripComments(source('lib/otpView.ts'));
  const layout = stripComments(source('app/onboarding/_layout.tsx'));
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { onboarding: { lockout: Node } };
  const fr = JSON.parse(source('locales/fr.json')) as { onboarding: { lockout: Node } };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
  const cwd = fileURLToPath(new URL('../..', import.meta.url));

  it('the hint storage is the same text: the key, the best-effort persist and read', () => {
    expect(screen).toContain("const LOCKOUT_STORAGE_KEY = 'gymos.onboarding.lockout';");
    expect(screen).toContain('await AsyncStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify({ phone, lockedUntil }));');
    expect(screen).toContain('await AsyncStorage.removeItem(LOCKOUT_STORAGE_KEY);');
    expect(screen).toContain('const raw = await AsyncStorage.getItem(LOCKOUT_STORAGE_KEY);');
    expect(screen).toContain('return raw ? JSON.parse(raw) : null;');
  });

  it('Android back is swallowed, with its cleanup, and the iOS swipe stays off in the layout', () => {
    expect(screen).toMatch(/useEffect\(\(\) => \{\s*const subscription = BackHandler\.addEventListener\('hardwareBackPress', \(\) => true\);\s*return \(\) => subscription\.remove\(\);\s*\}, \[\]\);/);
    expect(layout).toContain('<Stack.Screen name="lockout" options={{ gestureEnabled: false }} />');
  });

  it('the phone is the context phone or the hint, the hint fills a missing lockedUntil, and the server result wins on resync (set and persist, or clear)', () => {
    expect(screen).toContain('const resolvedPhone = contextPhone ?? hintPhone;');
    expect(screen).toContain('setLockedUntil((current) => current ?? new Date(hint.lockedUntil));');
    expect(screen).toContain("supabase.rpc('check_otp_resend_allowed', { p_phone: resolvedPhone })");
    expect(screen).toContain('const result = Array.isArray(data) ? data[0] : data;');
    expect(screen).toMatch(/if \(result\?\.locked_until\) \{\s*setLockedUntil\(new Date\(result\.locked_until\)\);\s*void persistLockoutHint\(resolvedPhone, result\.locked_until\);\s*\} else \{\s*setLockedUntil\(null\);\s*void persistLockoutHint\(resolvedPhone, null\);\s*\}/);
    expect(screen.match(/supabase\.rpc\(/g)).toHaveLength(1);
  });

  it('the countdown is derived from the wall-clock lockedUntil on every tick, once a second, and cleared', () => {
    expect(screen).toMatch(/const tick = \(\) => \{\s*const seconds = Math\.ceil\(\(lockedUntil\.getTime\(\) - Date\.now\(\)\) \/ 1000\);\s*setRemainingSeconds\(Math\.max\(0, seconds\)\);\s*\};\s*tick\(\);\s*const timer = setInterval\(tick, 1000\);\s*return \(\) => clearInterval\(timer\);/);
  });

  it('expiry, the cleared hint and Try again are the same text; the resync dead end gets no new affordance', () => {
    expect(screen).toContain('const expired = remainingSeconds <= 0 && lockedUntil !== null;');
    expect(screen).toMatch(/if \(expired && resolvedPhone\) \{\s*void persistLockoutHint\(resolvedPhone, null\);\s*\}/);
    expect(screen).toContain("<Button label={t('onboarding.lockout.tryAgain')} disabled={!expired} onPress={() => router.replace('/onboarding/phone')} />");
    expect(screen.match(/router\.(replace|push)\(/g)).toHaveLength(1);
    expect(screen.match(/<Button\b/g)).toHaveLength(1);
    expect(screen).toContain('{!expired && (');
    expect(screen).not.toMatch(/setTimeout|retry|Retry/);
  });

  it('the countdown text is the pure function and nothing is formatted in the screen', () => {
    expect(screen).not.toContain('function formatCountdown');
    expect(screen).toContain('{lockoutCountdownText(remainingSeconds)}');
    expect(view).toContain("const m = Math.floor(clamped / 60).toString().padStart(2, '0');");
    expect(view).toContain("const s = (clamped % 60).toString().padStart(2, '0');");
  });

  it('the numeral is alone in hero-numeral (no old prefix), carries the static spoken label and is never a live region', () => {
    expect(screen).toMatch(/<Text\s+variant="hero-numeral"\s+accessible\s+accessibilityRole="timer"\s+accessibilityLabel=\{lockoutSpokenCountdown\(t, remainingSeconds\)\}/);
    expect(screen).not.toMatch(/accessibilityLiveRegion|liveRegionProps|<LiveAlert\b/);
    expect(screen).not.toContain("t('onboarding.lockout.countdown'");
    expect(view).toContain('return spokenCountdown(t, totalSeconds);');
  });

  it('the lockout is announced twice through announce, by the pure rule, with a ref so the start is spoken once', () => {
    expect(screen).toContain("import { announce } from '@/lib/a11y';");
    expect(screen).toContain('const startAnnounced = useRef(false);');
    expect(screen).toContain('lockoutAnnouncement(startAnnounced.current, remainingSeconds, lockedUntil !== null)');
    expect(screen).toContain("announce(t('onboarding.lockout.announceStart', { countdown: lockoutSpokenCountdown(t, remainingSeconds) }));");
    expect(screen).toContain("announce(t('onboarding.lockout.announceExpired'));");
    expect(screen.match(/\bannounce\(/g)).toHaveLength(2);
  });

  it('the block: a 48 lock-simple glyph, the title as a heading header, the sentence at body, the shared primary button; no emoji, no back control, no frame', () => {
    expect(screen).toContain('<Icon name="lock-simple" size="xl" />');
    expect(screen).toContain('<Text variant="heading" accessibilityRole="header"');
    expect(screen).toContain('<Text variant="body" themeColor="textSecondary"');
    expect(screen).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(screen).not.toMatch(/BackControl|FormFrame|ThemedText|ThemedView|MaterialIcons/);
  });

  it('the block is centred with its centre at 40% of the free height: a minimum region of 80%, the insets applied once, a scroll for a tall block', () => {
    expect(screen).toContain('minHeight: lockoutRegionHeight(windowHeight, insets.top, insets.bottom)');
    expect(screen).toContain('const { height: windowHeight } = useWindowDimensions();');
    expect(screen.match(/<SafeAreaView/g)).toHaveLength(1);
    expect(screen).not.toMatch(/edges=/);
    expect(screen).toContain('<ScrollView contentContainerStyle={styles.scrollContent}>');
    expect(screen).toMatch(/region: \{[^}]*justifyContent: 'center'/);
    expect(screen).toMatch(/block: \{\s*alignItems: 'center'/);
    // The insets are read only to compute the height, never as padding.
    expect(screen).not.toMatch(/padding\w*: insets|insets\.\w+ \+|paddingBottom|paddingTop:/);
    expect(view).toContain('export const LOCKOUT_REGION_SHARE = 0.8;');
  });

  it('the lockout stays on the platform accent and the other onboarding logic is byte-identical to HEAD', () => {
    expect(screen).not.toMatch(/GymAccentColorProvider|useGymAccentColor/);
    const files = ['src/app/onboarding/_layout.tsx', 'src/app/onboarding/otp.tsx', 'src/app/onboarding/phone.tsx', 'src/lib/supabase.ts', 'src/hooks/use-session.tsx', 'src/lib/i18n.ts'];
    expect(spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd }).status).toBe(0);
  });

  it('lockout.tsx is not on the hex allowlist and holds no hex literal', () => {
    const allowlist = JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] };
    expect(allowlist.files).not.toContain('src/app/onboarding/lockout.tsx');
    expect(hexLiterals(source('app/onboarding/lockout.tsx'))).toEqual([]);
  });

  it('the new copy is in both languages with the same placeholders and the old prefix key is gone', () => {
    const keys = (tree: { onboarding: { lockout: Node } }) => Object.keys(tree.onboarding.lockout).sort();
    expect(keys(fr)).toEqual(keys(en));
    expect(keys(en)).toEqual(['announceExpired', 'announceStart', 'explanation', 'title', 'tryAgain']);
    for (const key of keys(en)) {
      expect(holes(fr.onboarding.lockout[key] as string), key).toEqual(holes(en.onboarding.lockout[key] as string));
    }
    expect(holes(en.onboarding.lockout.announceStart as string)).toEqual(['countdown']);
    expect(en.onboarding.lockout.countdown).toBeUndefined();
    expect(fr.onboarding.lockout.countdown).toBeUndefined();
    // The sentence of the epic is unchanged.
    expect(en.onboarding.lockout.explanation).toBe('Wait 5 minutes, then try again. Contact your gym if you need help sooner.');
  });
});

describe('Profile step and step progress (Story 37.5)', () => {
  const screen = stripComments(source('app/onboarding/profile.tsx'));
  const progress = stripComments(source('components/ui/ProgressSteps.tsx'));
  const frame = stripComments(source('components/ui/FormFrame.tsx'));
  const field = stripComments(source('components/ui/Input.tsx'));
  const logEntry = stripComments(source('components/LogEntrySheet.tsx'));
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { onboarding: Node };
  const fr = JSON.parse(source('locales/fr.json')) as { onboarding: Node };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
  const cwd = fileURLToPath(new URL('../..', import.meta.url));
  const STEP_SCREENS = ['profile', 'goal', 'experience', 'plan'] as const;

  it('the step constants and the picker flow are the same text, and the platform split in photo-upload is not touched', () => {
    expect(screen).toContain('const TOTAL_STEPS = 4;');
    expect(screen).toContain('const CURRENT_STEP = 1;');
    expect(screen).toContain('openPhotoPicker(handlePickPhoto, t);');
    expect(screen).toContain('const result = await pickPhoto(source);');
    expect(screen).toContain("if ('error' in result) {");
    expect(screen).toContain("if (result.error === 'permission_denied') {");
    expect(screen).toContain("} else if (result.error === 'too_large') {");
    expect(screen).toContain("if ('canceled' in result) return;");
    expect(screen).toContain('setPhotoUri(result.uri);');
  });

  it('handleContinue keeps its calls in today\'s order: the length check, getSession, uploadPhoto, the schema check, the users update, then the replace to goal', () => {
    const order = [
      'const trimmedName = name.trim();',
      'if (trimmedName.length > NAME_MAX_LENGTH) {',
      'setSubmitting(true);',
      'const { data: sessionData } = await supabase.auth.getSession();',
      'const userId = sessionData.session?.user.id;',
      'photoUrl = await uploadPhoto(userId, photoUri);',
      'const parsed = profileSetupSchema.safeParse({ displayName: trimmedName, photoUrl });',
      'const { error: updateError } = await supabase',
      "router.replace('/onboarding/goal');",
      'setSubmitting(false);',
    ];
    const positions = order.map((text) => screen.indexOf(text));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(screen).toContain("if (photoUri) {");
    expect(screen).toContain(".from('users')");
    expect(screen).toContain(".update({ display_name: parsed.data.displayName, photo_url: parsed.data.photoUrl ?? null })");
    expect(screen).toContain(".eq('id', userId);");
    expect(screen).toContain('} catch {');
    expect(screen).toContain('} finally {');
  });

  it('the write goes to users and never to members, and the only navigation is the replace to goal and the back control', () => {
    expect(screen).not.toMatch(/from\('members'\)/);
    expect([...screen.matchAll(/router\.(\w+)\(/g)].map((m) => m[1]).sort()).toEqual(['back', 'replace']);
    expect(screen).toContain('const canContinue = name.trim().length > 0 && !submitting;');
  });

  it('every failure goes through one function that bumps a counter, so the same words are announced again; none sets a message string', () => {
    expect(screen).toContain('setErrorAttempt((attempt) => attempt + 1);');
    expect([...screen.matchAll(/fail\('(\w+)'\)/g)].map((m) => m[1]).sort()).toEqual(['photoPermissionDenied', 'photoTooLarge', 'photoUploadFailed', 'photoUploadFailed', 'saveFailed', 'saveFailed', 'saveFailed', 'saveFailed']);
    expect(screen).not.toMatch(/setError\(t\(/);
    expect(screen).toContain('<LiveAlert key={errorKey}');
  });

  it('the name field is the shared Input with its visible label, the name autofill hints and capitalised words, validated by the shared rule on change and blur', () => {
    expect(screen).toContain("label={t('onboarding.profile.nameLabel')}");
    expect(screen).toContain('autoCapitalize="words"');
    expect(screen).toContain('autoComplete="name"');
    expect(screen).toContain('textContentType="name"');
    expect(screen).toContain('onChangeText={(text) => setNameField((field) => changeField(field, text, nameRule))}');
    expect(screen).toContain('onBlur={() => setNameField((field) => blurField(field, nameRule))}');
    expect(screen).toContain('error={nameField.error}');
    expect(screen).not.toMatch(/<TextInput\b/);
  });

  it('a Continue tap over the limit does not submit, shows the error, focuses the field and says the words again when they were already showing', () => {
    expect(screen).toContain('const result = submitForm({ [PROFILE_NAME_FIELD]: nameField }, nameRules, [PROFILE_NAME_FIELD]);');
    expect(screen).toContain('if (result.announce !== null && nameField.error === result.announce) announce(result.announce);');
    expect(screen).toContain('nameRef.current?.focus();');
    const check = screen.slice(screen.indexOf('if (trimmedName.length > NAME_MAX_LENGTH) {'), screen.indexOf('setSubmitting(true);'));
    expect(check).toContain('return;');
  });

  it('the avatar is the shared 96-pt Avatar over the typed name and the photo, the circle is hidden from assistive technology, and the photo buttons are shared tertiary buttons', () => {
    expect(screen).toContain('<Avatar name={name} photoUri={photoUri} size={PROFILE_AVATAR_SIZE} />');
    expect(screen).toContain('<Pressable accessible={false} importantForAccessibility="no" onPress={handleOpenPhotoPicker}>');
    expect(screen).toContain('<Button label={t(actions.pickKey)} variant="tertiary" onPress={handleOpenPhotoPicker} />');
    expect(screen).toContain("<Button label={t('onboarding.profile.removePhoto')} variant=\"tertiary\" onPress={() => setPhotoUri(null)} />");
    expect(screen).toContain("flexWrap: 'wrap'");
    expect(screen).not.toMatch(/<Image\b|borderRadius|width: 80/);
  });

  it('a denied permission is the shared notice with Open settings above the name field; a failed photo or save is warning-toned, never red', () => {
    expect(screen).toContain('<PermissionNotice message={notice} />');
    expect(screen.indexOf('<PermissionNotice')).toBeLessThan(screen.indexOf('<Input'));
    expect(screen.indexOf('<Input')).toBeLessThan(screen.indexOf('color="status-warning-text"'));
    expect(screen).toContain('colors.status.warning.text');
    expect(screen).not.toMatch(/status\.danger|status-danger|F87171/);
  });

  it('the screen sits in the shared form frame with Continue pinned, the back control at the start, a headline title with the header role, the step progress, and the inset applied once', () => {
    expect(screen).toContain("<SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>");
    expect(screen).toContain('<BackControl kind="back" onPress={() => router.back()} />');
    expect(screen).toContain("<FormFrame action={<Button label={t('common.continue')} disabled={!canContinue} loading={submitting} onPress={handleContinue} />}>");
    expect(screen).toContain('<ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />');
    expect(screen).toMatch(/<Text variant="headline" accessibilityRole="header">\s*\{t\('onboarding\.profile\.title'\)\}/);
    expect(screen).not.toMatch(/ScrollView|KeyboardAvoidingView|useSafeAreaInsets/);
    expect(screen).not.toMatch(/accessibilityLiveRegion/);
  });

  it('step progress is one progressbar element with the value 1 to the total and the label, hides its segments, is memoised, takes the platform accent and has no animated value', () => {
    expect(progress).toContain('accessibilityRole="progressbar"');
    expect(progress).toContain('accessibilityLabel={label}');
    expect(progress).toContain('accessibilityValue={model.value}');
    expect(progress).toContain("t('onboarding.stepIndicator', { step: model.step, total: model.total })");
    expect(progress).toContain('export const ProgressSteps = memo(ProgressStepsBase);');
    expect(progress).toContain('{...HIDDEN}');
    expect(progress).toContain('accent.fill : theme.colors.borderStrong');
    expect(progress).toContain('useAccent()');
    expect(progress).toContain('<Text variant="body-small" themeColor="textSecondary">');
    expect(progress).not.toMatch(/useGymAccentColor|Animated|useSharedValue|onPress|Pressable|onLayout/);
  });

  it('the indicator is on the four step screens only, each with its own step and the one shared label (no per-screen line)', () => {
    const importers = [...readdirSyncRecursive(path('')).filter((file) => /\.tsx$/.test(file) && !file.includes('/dev/'))]
      .filter((file) => /components\/ui\/ProgressSteps['"]/.test(readFileSync(file, 'utf8')))
      .map((file) => file.slice(path('').length))
      .sort();
    expect(importers).toEqual(STEP_SCREENS.map((name) => `app/onboarding/${name}.tsx`).sort());
    for (const name of STEP_SCREENS) {
      const code = stripComments(source(`app/onboarding/${name}.tsx`));
      expect(code, name).toContain('<ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />');
      expect(code, name).not.toMatch(/stepIndicator/);
    }
    expect(stripComments(source('app/onboarding/goal.tsx'))).toContain('const CURRENT_STEP = 2;');
    expect(stripComments(source('app/onboarding/experience.tsx'))).toContain('const CURRENT_STEP = 3;');
    expect(stripComments(source('app/onboarding/plan.tsx'))).toContain('const CURRENT_STEP = 4;');
  });

  it('goal, experience and plan keep their logic as the same text (only the step line went)', () => {
    expect(stripComments(source('app/onboarding/goal.tsx'))).toContain("router.push('/onboarding/experience');");
    // Story 37.6 retarget: the tiles hand a value to one stable handler that sets the typed goal (was an inline onPress); the same setter, now behind a null check.
    expect(stripComments(source('app/onboarding/goal.tsx'))).toContain('if (next !== null) setGoal(next);');
    expect(stripComments(source('app/onboarding/experience.tsx'))).toContain("router.push('/onboarding/plan');");
    expect(stripComments(source('app/onboarding/experience.tsx'))).toContain('if (next !== null) setExperienceLevel(next);');
    expect(stripComments(source('app/onboarding/plan.tsx'))).toContain("router.push('/onboarding/body-profile');");
  });

  it('FormFrame only gained the optional keyboardVerticalOffset: absent it is today\'s frame, given it goes to the avoiding view and the scroll view does not adjust as well', () => {
    expect(frame).toContain('keyboardVerticalOffset?: number;');
    expect(frame).toContain('<KeyboardAvoidingView style={styles.frame} behavior="padding" keyboardVerticalOffset={frameKeyboardOffset(keyboardVerticalOffset)}>');
    expect(frame).toContain('automaticallyAdjustKeyboardInsets={scrollAdjustsKeyboardInsets(Platform.OS, keyboardVerticalOffset)}');
    expect(frame).toContain('keyboardShouldPersistTaps="handled"');
    for (const adopter of ['app/renew.tsx', 'app/pay-session.tsx', 'app/onboarding/phone.tsx', 'app/onboarding/otp.tsx', 'app/onboarding/profile.tsx']) {
      expect(source(adopter), adopter).not.toContain('keyboardVerticalOffset');
    }
  });

  it('Input speaks a new error through announce on iOS (the live region stays for Android), through the pure rule, and the Log entry sheet opts out', () => {
    expect(field).toContain('const spoken = fieldErrorAnnouncement(Platform.OS, announceError, error);');
    expect(field).toContain('if (spoken !== null) announce(spoken);');
    expect(field).toContain('announceError = true');
    expect(field).toContain('accessibilityLiveRegion="polite"');
    expect(logEntry.match(/announceError=\{false\}/g)).toHaveLength(2);
    expect(logEntry).toContain("announce(t('progress.logEntry.errorInvalidInput'));");
  });

  it('profile.tsx left the hex allowlist, the old red is gone, and the allowlist only shrank', () => {
    const allowlist = JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] };
    expect(allowlist.files).not.toContain('src/app/onboarding/profile.tsx');
    expect(allowlist.files.length).toBeLessThanOrEqual(2);
    expect(source('app/onboarding/profile.tsx')).not.toContain('#F87171');
    expect(hexLiterals(source('app/onboarding/profile.tsx'))).toEqual([]);
  });

  it('the photo picker, the sequencing guard, the onboarding context and the other onboarding screens\' logic are byte-identical to HEAD', () => {
    const files = [
      'src/lib/photo-upload.ts',
      'src/app/onboarding/_layout.tsx',
      'src/app/onboarding/language.tsx',
      'src/app/onboarding/phone.tsx',
      'src/app/onboarding/otp.tsx',
      'src/app/onboarding/lockout.tsx',
      'src/lib/supabase.ts',
      'src/hooks/use-session.tsx',
      'src/lib/i18n.ts',
    ];
    expect(spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd }).status).toBe(0);
    expect(stripComments(source('app/onboarding/profile.tsx'))).not.toMatch(/GymAccentColorProvider|useGymAccentColor/);
  });

  it('the one step key replaces the four, in both languages, with a step and a total, and the photo copy is the epic\'s', () => {
    for (const tree of [en, fr]) {
      expect(holes(tree.onboarding.stepIndicator as string)).toEqual(['step', 'total']);
      for (const name of STEP_SCREENS) expect((tree.onboarding[name] as Node).stepIndicator, name).toBeUndefined();
    }
    expect(en.onboarding.stepIndicator).toBe('Step {{step}} of {{total}}');
    const keys = (tree: { onboarding: Node }) => Object.keys(tree.onboarding.profile as Node).sort();
    expect(keys(fr)).toEqual(keys(en));
    expect((en.onboarding.profile as Node).addPhoto).toBe('Add photo');
    expect((en.onboarding.profile as Node).changePhoto).toBe('Change photo');
    expect(typeof (fr.onboarding.profile as Node).changePhoto).toBe('string');
    for (const key of keys(en)) expect(holes((fr.onboarding.profile as Node)[key] as string), key).toEqual(holes((en.onboarding.profile as Node)[key] as string));
  });
});

describe('Goal and experience steps (Story 37.6)', () => {
  const goal = stripComments(source('app/onboarding/goal.tsx'));
  const experience = stripComments(source('app/onboarding/experience.tsx'));
  const optionRow = stripComments(source('components/ui/OptionRow.tsx'));
  const spec = stripComments(source('lib/ui/optionRowSpec.ts'));
  const options = stripComments(source('lib/onboardingOptions.ts'));
  const icon = stripComments(source('components/ui/Icon.tsx'));
  const cwd = fileURLToPath(new URL('../..', import.meta.url));
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { onboarding: Node };
  const fr = JSON.parse(source('locales/fr.json')) as { onboarding: Node };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it('goal keeps its constants, its context, its push (never a replace) and Continue disabled until a goal is set, as the same text', () => {
    expect(goal).toContain('const TOTAL_STEPS = 4;');
    expect(goal).toContain('const CURRENT_STEP = 2;');
    expect(goal).toContain('const { goal, setGoal } = useOnboardingProgress();');
    expect(goal).toContain("router.push('/onboarding/experience');");
    expect(goal).toContain("<Button label={t('common.continue')} disabled={goal === null} onPress={handleContinue} />");
    expect(goal).not.toMatch(/router\.replace/);
    expect([...goal.matchAll(/router\.(\w+)\(/g)].map((m) => m[1]).sort()).toEqual(['back', 'push']);
  });

  it('experience keeps its constants, its context, its push (never a replace) and Continue disabled until a level is set, as the same text', () => {
    expect(experience).toContain('const TOTAL_STEPS = 4;');
    expect(experience).toContain('const CURRENT_STEP = 3;');
    expect(experience).toContain('const { experienceLevel, setExperienceLevel } = useOnboardingProgress();');
    expect(experience).toContain("router.push('/onboarding/plan');");
    expect(experience).toContain("<Button label={t('common.continue')} disabled={experienceLevel === null} onPress={handleContinue} />");
    expect(experience).not.toMatch(/router\.replace/);
    expect([...experience.matchAll(/router\.(\w+)\(/g)].map((m) => m[1]).sort()).toEqual(['back', 'push']);
  });

  it('neither screen writes anything: no Supabase, service, storage or fetch; and a tap never sets null (no deselect)', () => {
    for (const code of [goal, experience, options]) {
      expect(code).not.toMatch(/supabase|@\/services\/|AsyncStorage|SecureStore|\bfetch\s*\(|from\('/);
    }
    expect(goal).toMatch(/setGoal\(next\)/);
    expect(goal).not.toMatch(/setGoal\(null\)/);
    expect(experience).not.toMatch(/setExperienceLevel\(null\)/);
    expect(goal).toContain('const next = goalFromValue(value);');
    expect(experience).toContain('const next = experienceFromValue(value);');
    expect(goal).toContain('[setGoal],');
    expect(experience).toContain('[setExperienceLevel],');
  });

  it('both screens are the Single-question step in the shared form frame with Continue pinned, the shared back control, the step progress, a headline title that is a header and takes focus, and the inset applied once', () => {
    for (const [name, code] of [['goal', goal], ['experience', experience]] as const) {
      expect(code, name).toContain("<SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>");
      expect(code, name).toContain('<BackControl kind="back" onPress={() => router.back()} />');
      expect(code, name).toContain('<FormFrame action={<Button');
      expect(code, name).toContain('<ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />');
      expect(code, name).toContain('<Text ref={titleRef} variant="headline" accessibilityRole="header">');
      expect(code, name).toContain('const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);');
      expect(code, name).toContain('return () => clearTimeout(timer);');
      expect(code, name).not.toMatch(/ScrollView|KeyboardAvoidingView|useSafeAreaInsets|accessibilityLiveRegion|opacity/);
      expect(code, name).not.toMatch(/stepIndicator/);
    }
  });

  it('the goal tiles are one radiogroup (role only, the visible question is the header above it) holding the four grid tiles in ONE wrapping parent, a position in each spoken label, and a full-width tile only above the stack threshold', () => {
    expect(goal).toContain('<View accessibilityRole="radiogroup" style={styles.grid}>');
    expect(goal).not.toMatch(/radiogroup"[^>]*accessibilityLabel/);
    expect(goal).toContain("grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacingTokens['3'] },");
    expect(goal).toContain('GOAL_OPTIONS.map((option, index) => (');
    expect(goal).toContain('variant="grid"');
    expect(goal).toContain('glyph={option.glyph}');
    expect(goal).toContain('fullWidth={fullWidth}');
    expect(goal).toContain('const fullWidth = goalGridColumns(fontScale) === 1;');
    expect(goal).toContain("t('onboarding.optionLabel', { name: t(option.labelKey), position: index + 1, count: GOAL_OPTIONS.length })");
    expect(goal).not.toMatch(/\.slice\(|chunk|columns ===/);
    expect([...goal.matchAll(/<OptionRow\b/g)]).toHaveLength(1);
  });

  it('the experience rungs are one radiogroup (role only); each rung says its description, its position and its line extent', () => {
    expect(experience).toContain('<View accessibilityRole="radiogroup">');
    expect(experience).not.toMatch(/radiogroup"[^>]*accessibilityLabel/);
    expect(experience).toContain('variant="ladder"');
    expect(experience).toContain('description={t(option.descriptionKey)}');
    expect(experience).toContain('glyphPoints={option.glyphPoints}');
    expect(experience).toContain('line={ladderLine(index, EXPERIENCE_OPTIONS.length)}');
    expect(experience).toContain("t('onboarding.optionLabelDescribed', {");
    expect(experience).toContain('position: index + 1,');
    expect([...experience.matchAll(/<OptionRow\b/g)]).toHaveLength(1);
  });

  it('the experience helper is its own sentence, and the goal helper stays the goal sentence', () => {
    expect(en.onboarding.experience).toMatchObject({ subtitle: 'This helps your coach pick the right starting load' });
    expect(en.onboarding.goal).toMatchObject({ subtitle: 'Your coach will use this to personalise your sessions.' });
    expect((en.onboarding.experience as Node).subtitle).not.toBe((en.onboarding.goal as Node).subtitle);
    expect((fr.onboarding.experience as Node).subtitle).not.toBe((fr.onboarding.goal as Node).subtitle);
  });

  it('the grid variant: a radio with the checked state, the border and the padding trade a point so nothing moves, the Fill glyph and the check at the end-top corner, all from the spec', () => {
    expect(optionRow).toContain('function GridVariant(');
    expect(optionRow).toContain('const spec = useMemo(() => optionGridSpec(selected, theme.colors, accent), [selected, theme.colors, accent]);');
    expect(optionRow).toContain('borderWidth: spec.borderWidth,');
    expect(optionRow).toContain('padding: spec.padding,');
    expect(optionRow).toContain('minHeight: spec.minHeight,');
    expect(optionRow).toContain('weight={spec.glyphWeight}');
    expect(optionRow).toContain('size={OPTION_GRID_GLYPH_SIZE}');
    expect(optionRow).toContain("tileCheck: { position: 'absolute', top: OPTION_GRID_CHECK_INSET, end: OPTION_GRID_CHECK_INSET },");
    expect(spec).toContain('padding: OPTION_GRID_PADDING + OPTION_GRID_SELECTED_BORDER - borderWidth,');
    expect(spec).toContain('export const OPTION_GRID_MIN_HEIGHT = 112;');
    expect(spec).toContain('export const OPTION_GRID_RADIUS = radiusTokens.lg;');
  });

  it('the ladder variant: a radio with the checked state, a node column with a 2-point border-strong line through the middle, the glyph on a quiet ground, the description at body-small in text-secondary, the check and the underline of the row', () => {
    expect(optionRow).toContain('function LadderVariant(');
    expect(optionRow).toContain('const spec = useMemo(() => optionLadderSpec(selected, theme.colors, accent), [selected, theme.colors, accent]);');
    expect(optionRow).toContain('start: spec.lineStart,');
    expect(optionRow).toContain("top: line?.startsAtMiddle ? '50%' : 0,");
    expect(optionRow).toContain("bottom: line?.endsAtMiddle ? '50%' : -spec.lineBleed,");
    expect(optionRow).toContain('<Icon name={glyph} points={glyphPoints} />');
    expect(optionRow).toContain('<Text variant="body-small" themeColor="textSecondary">');
    expect(optionRow).toContain('<View style={[styles.slot, { height: row.underlineSlot }]}>');
    expect(spec).toContain('export const OPTION_LADDER_LINE_WIDTH = 2;');
    expect(spec).toContain('lineColor: colors.borderStrong,');
  });

  it('every variant is one radio with the checked state; the three variants are chosen in one dispatcher, memoised; the row variant keeps its text and nothing animates', () => {
    expect([...optionRow.matchAll(/accessibilityRole="radio"/g)]).toHaveLength(3);
    expect([...optionRow.matchAll(/accessibilityState=\{\{ checked: selected \}\}/g)]).toHaveLength(3);
    expect(optionRow).toContain("if (props.variant === 'grid') return <GridVariant {...props} />;");
    expect(optionRow).toContain("if (props.variant === 'ladder') return <LadderVariant {...props} />;");
    expect(optionRow).toContain('return <RowVariant {...props} />;');
    expect(optionRow).toContain('export const OptionRow = memo(OptionRowBase);');
    expect(optionRow).toContain('<FocusRing visible={focus.focused} radius={0} inside />');
    expect(optionRow).not.toMatch(/opacity|Animated|useWindowDimensions|useGymAccentColor|onLayout/);
    expect(propOnlyViolations(optionRow)).toEqual([]);
  });

  it('Icon only gained an optional points override of its named size; the five sizes and the defaults are as before', () => {
    expect(icon).toContain('points?: number;');
    expect(icon).toContain('const points = pointsOverride ?? ICON_SIZES[size];');
    expect(icon).toContain("size = 'md', weight = 'regular', color = 'text-primary', tint, points: pointsOverride");
  });

  it('the lists live once in lib/onboardingOptions.ts; the screens hold no value, glyph or label key of their own, and import no react-native', () => {
    for (const value of ['lose_weight', 'build_muscle', 'improve_fitness', 'general_wellness', 'beginner', 'intermediate', 'advanced']) {
      expect(goal, value).not.toContain(value);
      expect(experience, value).not.toContain(value);
      expect(options, value).toContain(`'${value}'`);
    }
    expect(goal).not.toMatch(/'scales'|'barbell'|'chart-line'|'star'/);
    expect(options).not.toMatch(/from 'react-native'/);
  });

  it('the screens, the guard, the context and the other onboarding screens\' logic are byte-identical to HEAD where the story does not edit them', () => {
    const files = [
      'src/app/onboarding/_layout.tsx',
      'src/app/onboarding/profile.tsx',
      'src/app/onboarding/language.tsx',
      'src/app/onboarding/phone.tsx',
      'src/app/onboarding/otp.tsx',
      'src/app/onboarding/lockout.tsx',
      'src/components/ui/FormFrame.tsx',
      'src/components/ui/ProgressSteps.tsx',
      'src/components/ui/LiveAlert.tsx',
      'src/lib/supabase.ts',
      'src/lib/i18n.ts',
    ];
    expect(spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd }).status).toBe(0);
  });

  it('the new copy has key parity and the same placeholders in both languages, the goal labels are the epic\'s sentence case, and the two option-label keys carry a name, a position and a count', () => {
    expect(en.onboarding.goal).toMatchObject({ optionLoseWeight: 'Lose weight', optionBuildMuscle: 'Build muscle', optionImproveFitness: 'Improve fitness', optionGeneralWellness: 'General wellness' });
    for (const group of ['goal', 'experience'] as const) {
      expect(Object.keys(fr.onboarding[group] as Node).sort()).toEqual(Object.keys(en.onboarding[group] as Node).sort());
      for (const key of Object.keys(en.onboarding[group] as Node)) expect(holes((fr.onboarding[group] as Node)[key] as string), key).toEqual(holes((en.onboarding[group] as Node)[key] as string));
    }
    expect(holes(en.onboarding.optionLabel as string)).toEqual(['count', 'name', 'position']);
    expect(holes(fr.onboarding.optionLabel as string)).toEqual(['count', 'name', 'position']);
    expect(holes(en.onboarding.optionLabelDescribed as string)).toEqual(['count', 'description', 'name', 'position']);
    expect(holes(fr.onboarding.optionLabelDescribed as string)).toEqual(['count', 'description', 'name', 'position']);
  });
});

/** Every file under a directory, as an absolute path (the source tests above read by relative path; this one needs the list). */
function readdirSyncRecursive(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    return statSync(full).isDirectory() ? readdirSyncRecursive(full) : [full];
  });
}

describe('Plan step (Story 37.7)', () => {
  const plan = stripComments(source('app/onboarding/plan.tsx'));
  const summary = stripComments(source('components/plan/OnboardingPlanSummary.tsx'));
  const skeleton = stripComments(source('components/plan/OnboardingPlanSkeleton.tsx'));
  const view = stripComments(source('lib/onboardingPlanView.ts'));
  const logOut = stripComments(source('lib/logOut.ts'));
  const context = stripComments(source('lib/onboarding-context.tsx'));
  const profileHook = stripComments(source('hooks/use-profile.ts'));
  const cwd = fileURLToPath(new URL('../..', import.meta.url));

  it('keeps its constants, the Confirm disabled condition and the push to body-profile (never a replace) as the same text', () => {
    expect(plan).toContain('const TOTAL_STEPS = 4;');
    expect(plan).toContain('const CURRENT_STEP = 4;');
    expect(plan).toContain("router.push('/onboarding/body-profile');");
    expect(plan).toContain("<Button label={t('onboarding.plan.confirmButton')} disabled={!plan || !goal || !experienceLevel || loading} loading={submitting} onPress={handleConfirm} />");
    expect(plan).toContain('if (!plan || !goal || !experienceLevel) return;');
    expect(plan).not.toMatch(/router\.replace\('\/onboarding\/body-profile'\)/);
  });

  it('writes users.preferred_language first and members.onboarding_completed_at last, each with its zero-row guard, and never calls refreshSession', () => {
    const users = plan.indexOf(".from('users')");
    const members = plan.indexOf(".update({ goal, experience_level: experienceLevel, onboarding_completed_at: new Date().toISOString() })");
    expect(users).toBeGreaterThan(-1);
    expect(members).toBeGreaterThan(users);
    expect([...plan.matchAll(/\.update\(/g)]).toHaveLength(2);
    expect(plan).toContain(".update({ preferred_language: language ?? i18n.language })");
    expect(plan).toContain('if (userResult.error || userResult.data.length === 0) {');
    expect(plan).toContain('if (memberResult.error || memberResult.data.length === 0) {');
    // The first failure returns before the second write is reached.
    expect(plan.slice(users, members)).toMatch(/setSubmitError\(true\);\s*return;/);
    expect(plan).not.toMatch(/refreshSession/);
    expect(plan.indexOf("router.push('/onboarding/body-profile');")).toBeGreaterThan(members);
  });

  it('reads the plan as before: the caller\'s own non-deactivated member, then the active subscription with its plan, PGRST116 as the no-plan state, the narrowing guard', () => {
    for (const needle of [
      ".from('members')",
      ".eq('user_id', userId)",
      ".is('deactivated_at', null)",
      ".order('created_at', { ascending: false })",
      ".order('id', { ascending: false })",
      ".from('subscriptions')",
      ".select('start_date, expiry_date, plans(name, plan_type, price, currency, billing_interval, duration_days)')",
      ".eq('member_id', memberRow.id)",
      ".eq('status', 'active')",
      "if (subscriptionError?.code === 'PGRST116') {",
      'setNoPlanAssigned(true);',
      'if (subscriptionError || !isSubscriptionRow(subscriptionData) || !subscriptionData.plans) {',
      'function isSubscriptionRow(value: unknown): value is SubscriptionRowFromDb {',
    ]) {
      expect(plan, needle).toContain(needle);
    }
    expect([...plan.matchAll(/\.single\(\)/g)]).toHaveLength(2);
  });

  it('the only navigation calls are back, the push to body-profile and the replace to the language step after a signed-out Log out', () => {
    expect([...plan.matchAll(/router\.(\w+)\(([^)]*)\)/g)].map((m) => `${m[1]} ${m[2]}`).sort()).toEqual(["back ", "push '/onboarding/body-profile'", "replace '/onboarding/language'"]);
  });

  it('is the Single-question step with a summary in the shared form frame with Confirm pinned, the shared back control, the step progress, a headline title that is a header and takes focus, and the inset applied once', () => {
    expect(plan).toContain("<SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>");
    expect(plan).toContain('<BackControl kind="back" onPress={() => router.back()} />');
    expect(plan).toContain('<FormFrame');
    expect(plan).toContain('<ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />');
    expect(plan).toContain('<Text ref={titleRef} variant="headline" accessibilityRole="header">');
    expect(plan).toContain('const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);');
    expect(plan).toContain('return () => clearTimeout(timer);');
    expect(plan).not.toMatch(/ScrollView|KeyboardAvoidingView|useSafeAreaInsets|ActivityIndicator|Card\b|Pressable/);
    expect(plan).not.toMatch(/stepIndicator/);
  });

  it('has four faces chosen by the shared rule: the skeleton (no spinner), the error face in the warning tone through LiveAlert with a retry that keeps the face up, the neutral no-plan banner and the content', () => {
    expect(plan).toContain("state === 'skeleton' ? <OnboardingPlanSkeleton /> : null");
    expect(plan).toContain('screenStateOf({ loading, hasLoadedOnce: plan !== null || noPlanAssigned, hasData: plan !== null, error: loadError, offline: !isConnected, retrying })');
    expect(plan).toContain("<LiveAlert message={[t('plan.errorLoadTitle'), errorBody]} role=\"alert\">");
    expect(plan).toContain('<ErrorFace title={t(\'plan.errorLoadTitle\')} body={errorBody} onRetry={() => void handleRetry()} retrying={retrying} />');
    expect(plan).toContain('<Banner tone="neutral" message={t(\'onboarding.plan.errorNoPlanAssigned\')} />');
    expect(plan).toContain("<Button label={t('common.tryAgain')} variant=\"secondary\" onPress={() => void loadPlan()} />");
    expect(plan).toContain("<Button label={t('profile.logOut')} variant=\"tertiary\" onPress={handleLogOut} />");
    expect(plan).toContain('setRetrying(true);');
    expect(plan).toContain('await loadPlan();');
    expect(plan).not.toMatch(/tone="danger"|color: 'red'|network error/i);
  });

  it('a failed save is under the button in the warning tone with a glyph and words, announced, and tapping the button again is the retry', () => {
    expect(plan).toContain('{submitError ? (');
    expect(plan).toContain('<LiveAlert message={saveError} style={styles.errorLine}>');
    expect(plan).toContain('<Icon name="warning-circle" size="sm" color="status-warning-text" />');
    expect(plan).toContain('{ color: colors.status.warning.text }');
    expect(plan).toContain("const saveError = t('onboarding.plan.errorSaveFailed');");
    // The line is inside the pinned action, after the button.
    expect(plan.indexOf('{submitError ? (')).toBeGreaterThan(plan.indexOf('onPress={handleConfirm}'));
    expect(plan.indexOf('{submitError ? (')).toBeLessThan(plan.indexOf('<View style={styles.body}>'));
  });

  it('the content is the name and the price as the summary, the plain detail rows (the shared DetailRowList, no Card) bled out by one screen margin so the inset is applied once, and the note', () => {
    expect(plan).toContain("import { DetailRowList } from '@/components/DetailRowList';");
    expect(plan).toContain('<OnboardingPlanSummary name={view.name} price={view.price} period={view.period} spoken={view.spoken} />');
    expect(plan).toContain("rows: { marginHorizontal: -spacingTokens['screen-margin'] },");
    expect(plan).toContain('<View style={styles.rows}>');
    expect(plan).toContain('<DetailRowList rows={view.rows} />');
    expect(plan).toContain('<Text variant="body-small" themeColor="textSecondary">');
    expect(plan).toContain("t('onboarding.plan.note')");
    expect(plan).toContain('const view = useMemo(() => (plan ? onboardingPlanView(plan, i18n.language, t) : null), [plan, i18n.language, t]);');
  });

  it('holds no raw date or number call, no price join and no old colon-join key; the date, the money and the spoken amount are the shared formatters inside the pure view', () => {
    expect(plan).not.toMatch(/toLocale\w*String|Intl\.|formatDateOnly|\.price\b[^\n]*currency|\{plan\.price\}/);
    expect(plan).not.toMatch(/onboarding\.plan\.(activeFrom|expires|perMonth|perYear)['"`]/);
    expect(view).toContain("import { formatAmountDigits, formatFcfa, formatShortDate } from '@/lib/localeFormat';");
    expect(view).toContain("import { spokenAmountFcfa } from '@/lib/spoken';");
    expect(view).not.toMatch(/toLocale\w*String|Intl\./);
    expect(view).toContain('if (isCfa(currency)) return formatFcfa(price, language);');
    expect(view).toContain("annual ? 'onboarding.plan.perYear' : 'onboarding.plan.perMonth'");
    expect(propOnlyViolations(view)).toEqual([]);
  });

  it('the summary is the plan name at title as a header and the price at hero-numeral with its period at body in text-secondary, the two together ONE accessible element with the spoken amount; props only, memoised', () => {
    expect(summary).toContain('<Text variant="title" accessibilityRole="header">');
    expect(summary).toContain('<View accessible accessibilityLabel={spoken} style={styles.price}>');
    expect(summary).toContain('<Text variant="hero-numeral">{price}</Text>');
    expect(summary).toContain('<Text variant="body" themeColor="textSecondary">');
    expect(summary).toContain('export const OnboardingPlanSummary = memo(OnboardingPlanSummaryBase);');
    expect(summary).not.toMatch(/numberOfLines|adjustsFontSizeToFit|ellipsize/);
    expect(propOnlyViolations(summary)).toEqual([]);
  });

  it('the skeleton is one group shaped like the content (a name line, the price block, three rows), memoised, props only', () => {
    expect([...skeleton.matchAll(/<SkeletonGroup\b/g)]).toHaveLength(1);
    expect(skeleton).toContain('const ROWS = 3;');
    expect(skeleton).toContain('export const OnboardingPlanSkeleton = memo(OnboardingPlanSkeletonBase);');
    expect(skeleton).not.toMatch(/ActivityIndicator|Animated|useWindowDimensions/);
    expect(propOnlyViolations(skeleton)).toEqual([]);
  });

  it('the Log out is the profile tab\'s confirm and cache clears in the same order, then the same sign-out and its failure alert, and calls its callback only after a sign-out that succeeded', () => {
    expect(logOut).toContain("Alert.alert(t('profile.logOutConfirmTitle'), undefined, [");
    expect(logOut).toContain("style: 'destructive'");
    expect(logOut).toMatch(/clearCachedProgressPayload\(\);\s*void clearShown\(\);\s*void clearBadgesCache\(\);\s*void clearShieldNotices\(\);\s*clearCachedWorkoutPlan\(\);\s*const failed = \(\) => \{\s*options\?\.onFailed\?\.\(\);\s*Alert\.alert\(t\('profile\.errorSaveFailed'\)\);\s*\};\s*void supabase\.auth\s*\.signOut\(\)\s*\.then\(\(result\) => \{\s*if \(result\?\.error\) failed\(\);\s*else onSignedOut\?\.\(\);\s*\}\)\s*\.catch\(failed\);/);
    expect(logOut).toContain("{ text: t('common.cancel'), style: 'cancel' },");
    // The same sequence the profile tab's hook holds (Epic 37 review: its sign-out also treats a resolved error as a failure, pinned in the review block below).
    expect(profileHook).toMatch(/clearCachedProgressPayload\(\);\s*void clearShown\(\);\s*void clearBadgesCache\(\);\s*void clearShieldNotices\(\);\s*clearCachedWorkoutPlan\(\);\s*void supabase\.auth\.signOut\(\)/);
    expect(plan).toContain("import { confirmLogOut } from '@/lib/logOut';");
    expect(plan).toMatch(/function handleLogOut\(\) \{\s*confirmLogOut\(t, \(\) => \{\s*router\.replace\('\/onboarding\/language'\);\s*reset\(\);\s*\}\);\s*\}/);
  });

  it('the onboarding context only gained a stable reset that puts all five values back; its other text is the same', () => {
    expect(context).toContain('reset: () => void;');
    expect(context).toMatch(/const reset = useCallback\(\(\) => \{\s*setLanguage\(null\);\s*setPhone\(null\);\s*setOtpVerified\(false\);\s*setGoal\(null\);\s*setExperienceLevel\(null\);\s*\}, \[\]\);/);
    expect(context).toContain('[language, phone, otpVerified, goal, experienceLevel, reset],');
    for (const kept of [
      'const [language, setLanguage] = useState<MobileLocale | null>(null);',
      'const [phone, setPhone] = useState<string | null>(null);',
      'const [otpVerified, setOtpVerified] = useState(false);',
      'const [goal, setGoal] = useState<MemberGoalInput | null>(null);',
      'const [experienceLevel, setExperienceLevel] = useState<ExperienceLevelInput | null>(null);',
      'setLanguage: (language: MobileLocale) => void;',
      'setPhone: (phone: string) => void;',
      'setOtpVerified: (verified: boolean) => void;',
      'setGoal: (goal: MemberGoalInput) => void;',
      'setExperienceLevel: (experienceLevel: ExperienceLevelInput) => void;',
    ]) {
      expect(context, kept).toContain(kept);
    }
  });

  it('the guard, the other onboarding screens, the profile tab\'s hook, both gates and the shared parts the screen composes are byte-identical to HEAD', () => {
    const files = [
      'src/app/onboarding/_layout.tsx',
      'src/app/onboarding/profile.tsx',
      'src/app/onboarding/goal.tsx',
      'src/app/onboarding/experience.tsx',
      'src/app/onboarding/language.tsx',
      'src/app/onboarding/phone.tsx',
      'src/app/onboarding/otp.tsx',
      'src/app/onboarding/lockout.tsx',
      'src/hooks/use-profile.ts',
      'src/components/ui/FormFrame.tsx',
      'src/components/ui/ProgressSteps.tsx',
      'src/components/ui/LiveAlert.tsx',
      'src/components/ui/ListRow.tsx',
      'src/components/DetailRowList.tsx',
      'src/components/ui/ErrorFace.tsx',
      'src/components/ui/Banner.tsx',
      'src/components/ui/Button.tsx',
      'src/components/ui/Skeleton.tsx',
      'src/lib/screenState.ts',
      'src/lib/supabase.ts',
      'src/lib/i18n.ts',
    ];
    expect(spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd }).status).toBe(0);
  });

  it('the plan step is off the hex allowlist and the shared parts hold nothing of the old screen (no #F87171, no arrow glyph)', () => {
    expect(source('../eslint/hex-allowlist.json')).not.toContain('onboarding/plan.tsx');
    expect((JSON.parse(source('../eslint/hex-allowlist.json')) as { files: string[] }).files.length).toBeLessThanOrEqual(1);
    expect(source('app/onboarding/plan.tsx')).not.toMatch(/#F87171|←/);
  });
});

describe('Body profile and the end of onboarding (Story 37.8)', () => {
  const screen = stripComments(source('app/onboarding/body-profile.tsx'));
  const wait = stripComments(source('components/BrandedWait.tsx'));
  const rules = stripComments(source('lib/onboardingBodyProfile.ts'));
  const cwd = fileURLToPath(new URL('../..', import.meta.url));

  it('holds no sentence, hex literal, physical side or Material icon, and none of the old building blocks (it alone may hold the gym accent provider, once)', () => {
    const raw = source('app/onboarding/body-profile.tsx');
    expect(literalSentences(raw)).toEqual([]);
    expect(hexLiterals(raw)).toEqual([]);
    expect(physicalSides(raw)).toEqual([]);
    expect(materialIconsImports(raw)).toEqual([]);
    expect(screen).not.toMatch(/ThemedText|ThemedView|<Card\b|IconChip|useGymAccentColor|TextInput\b|ActivityIndicator|#F87171/);
    expect([...screen.matchAll(/GymAccentColorProvider/g)]).toHaveLength(3); // the import, the opening tag and the closing tag of the one wrapper
  });

  it('keeps the timeout constant, the timeout effect with its three dependencies, and goHome as the same text', () => {
    expect(screen).toContain('const REDIRECT_TIMEOUT_MS = 8000;');
    expect(screen).toContain('if (!redirecting || isOnboarded) return;');
    expect(screen).toContain('const timeout = setTimeout(() => setRedirectTimedOut(true), REDIRECT_TIMEOUT_MS);');
    expect(screen).toContain('return () => clearTimeout(timeout);');
    expect(screen).toContain('}, [redirecting, isOnboarded, redirectAttempt]);');
    expect(screen).toContain("const { isOnboarded } = useSession();");
    const goHome = screen.slice(screen.indexOf('async function goHome() {'), screen.indexOf('async function handleSave() {'));
    expect(goHome).toMatch(/if \(from === 'profile'\) \{\s*router\.back\(\);\s*return;\s*\}/);
    expect(goHome).toMatch(/setRedirectTimedOut\(false\);\s*setRedirecting\(true\);\s*setRedirectAttempt\(\(attempt\) => attempt \+ 1\);\s*try \{\s*await supabase\.auth\.refreshSession\(\);\s*\} catch \{\s*setRedirecting\(false\);\s*failSave\(\);\s*\}/);
    expect([...screen.matchAll(/refreshSession/g)]).toHaveLength(1);
  });

  it('never navigates across the guard boundary: the only navigation calls are two router.back()', () => {
    expect(screen).not.toMatch(/router\.replace|router\.push|router\.navigate|\(tabs\)/);
    expect([...screen.matchAll(/router\.(\w+)\(([^)]*)\)/g)].map((m) => `${m[1]} ${m[2]}`)).toEqual(['back ', 'back ']);
  });

  it('keeps the save path as the same text: session, the caller\'s own member, the schema over decimalForSchema, the members update with its zero-row guard, then goHome', () => {
    const save = screen.slice(screen.indexOf('async function handleSave() {'), screen.indexOf('const face = bodyProfileFace'));
    for (const needle of [
      'const { data: sessionData } = await supabase.auth.getSession();',
      'const userId = sessionData.session?.user.id;',
      'const current = await getCurrentMember(userId);',
      'heightCm: decimalForSchema(heightCm),',
      'startingWeightKg: decimalForSchema(startingWeightKg),',
      'const parsed = bodyProfileSchema.safeParse({',
      ".from('members')",
      'height_cm: parsed.data.heightCm ?? null,',
      'starting_weight_kg: parsed.data.startingWeightKg ?? null,',
      ".eq('id', current.memberId)",
      ".select('id');",
      'if (updateError || !data || data.length === 0) {',
      'await goHome();',
      'setSaving(false);',
    ]) {
      expect(save, needle).toContain(needle);
    }
    expect([...save.matchAll(/\.update\(/g)]).toHaveLength(1);
    expect(save.indexOf('getSession()')).toBeLessThan(save.indexOf('getCurrentMember('));
    expect(save.indexOf('getCurrentMember(')).toBeLessThan(save.indexOf('bodyProfileSchema.safeParse'));
    expect(save.indexOf('bodyProfileSchema.safeParse')).toBeLessThan(save.indexOf(".from('members')"));
    expect(save.indexOf(".from('members')")).toBeLessThan(save.indexOf('await goHome();'));
    // The zero-row guard fails the save before goHome is reached.
    expect(save.slice(save.indexOf('if (updateError'), save.indexOf('await goHome();'))).toMatch(/failSave\(\);\s*return;/);
    expect(screen).toContain("import { getCurrentMember } from '@/services/progress';");
    expect(screen).toContain("import { decimalForSchema } from '@/lib/decimalInput';");
    expect(screen).not.toMatch(/(?<![\w.])Number\s*\(|parseFloat|parseInt/);
  });

  it('the fields are two shared inputs, decimal-pad, each named by its visible label, in the shared form frame with the save pinned and Skip under it', () => {
    expect([...screen.matchAll(/<Input\b/g)]).toHaveLength(2);
    expect([...screen.matchAll(/keyboardType="decimal-pad"/g)]).toHaveLength(2);
    expect(screen).toContain("label={t('progress.bodyProfile.heightLabel')}");
    expect(screen).toContain("label={t('progress.bodyProfile.weightLabel')}");
    expect(screen).toContain('<FormFrame');
    expect(screen).toContain("<SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>");
    expect(screen).toContain("<Button label={t('progress.bodyProfile.save')} loading={saving} onPress={handleSavePress} />");
    expect(screen).toContain("<Button label={t('progress.bodyProfile.skip')} variant=\"tertiary\" disabled={saving} onPress={() => void goHome()} />");
    expect(screen.indexOf("t('progress.bodyProfile.save')")).toBeLessThan(screen.indexOf("t('progress.bodyProfile.skip')"));
    // Save stays enabled with both fields empty (both are optional): there is no disabled condition on it.
    expect(screen).not.toMatch(/label=\{t\('progress\.bodyProfile\.save'\)\}[^>]*disabled/);
    expect(screen).not.toMatch(/ScrollView|KeyboardAvoidingView|useSafeAreaInsets|Pressable/);
    expect(screen).toContain('<Text ref={titleRef} variant="headline" accessibilityRole="header">');
    expect(screen).toContain('const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);');
    expect(screen).not.toMatch(/ProgressSteps|stepProgress/);
  });

  it('validates by the shared timing (blur after an edit, Save), focuses the first invalid field, announces once, and an invalid field never reaches the network', () => {
    expect(screen).toContain('onChangeText={(text) => setField(HEIGHT_FIELD, (field) => changeField(field, text, rules[HEIGHT_FIELD]))}');
    expect(screen).toContain('onBlur={() => setField(HEIGHT_FIELD, (field) => blurField(field, rules[HEIGHT_FIELD]))}');
    expect(screen).toContain('onChangeText={(text) => setField(WEIGHT_FIELD, (field) => changeField(field, text, rules[WEIGHT_FIELD]))}');
    expect(screen).toContain('error={form[HEIGHT_FIELD].error}');
    expect(screen).toContain('error={form[WEIGHT_FIELD].error}');
    expect(screen).toContain('const result = submitForm(form, rules, BODY_FIELD_ORDER);');
    expect(screen).toContain('(result.focus === HEIGHT_FIELD ? heightRef : weightRef).current?.focus();');
    expect(screen).toContain('announce(result.announce);');
    const press = screen.slice(screen.indexOf('function handleSavePress() {'), screen.indexOf('async function goHome() {'));
    expect(press).toMatch(/if \(reportInvalid\(\)\) return;\s*void handleSave\(\);/);
    expect(press).not.toMatch(/supabase|getSession/);
    expect(rules).toContain("import { bodyProfileSchema } from '@gymos/types';");
    expect(rules).toContain('decimalForSchema(heightText)');
    expect(propOnlyViolations(rules)).toEqual([]);
  });

  it('a failed save is the warning-toned line above Save with a glyph and words, announced through LiveAlert, and no line is red', () => {
    expect(screen).toContain('<LiveAlert key={failAttempt} message={saveError} style={styles.errorLine}>');
    expect(screen).toContain('<Icon name="warning-circle" size="sm" color="status-warning-text" />');
    expect(screen).toContain('{ color: colors.status.warning.text }');
    expect(screen).toContain("const saveError = t('progress.bodyProfile.errorSaveFailed');");
    expect(screen.indexOf('{saveFailed ? (')).toBeLessThan(screen.indexOf("t('progress.bodyProfile.save')"));
    expect([...screen.matchAll(/failSave\(\)/g)].length).toBeGreaterThanOrEqual(6);
    expect(screen).not.toMatch(/setError\(/);
  });

  it('the Log entry sheet opens from a shared tertiary button, closes on saved and on close, takes the button as its focus return, and is not edited', () => {
    expect(screen).toContain("<Button ref={logButtonRef} label={t('progress.bodyProfile.logFirstEntry')} variant=\"tertiary\" onPress={() => setSheetVisible(true)} />");
    expect(screen).toContain('<LogEntrySheet visible={sheetVisible} onClose={() => setSheetVisible(false)} onSaved={() => setSheetVisible(false)} returnFocusRef={logButtonRef} />');
  });

  it('is in onboarding without a back control and without step progress, and from Profile with the back control and the gym accent, only then', () => {
    expect(screen).toContain("{from === 'profile' ? (");
    expect(screen).toContain('<BackControl kind="back" onPress={() => router.back()} />');
    expect(screen.indexOf("{from === 'profile' ? (")).toBeLessThan(screen.indexOf('<BackControl kind="back"'));
    expect([...screen.matchAll(/<BackControl\b/g)]).toHaveLength(1);
    expect(screen).toMatch(/if \(from === 'profile'\) \{\s*return \(\s*<GymAccentColorProvider>\s*<BodyProfileContent \/>\s*<\/GymAccentColorProvider>\s*\);\s*\}\s*return <BodyProfileContent \/>;/);
    // No other file of the epic mounts the provider.
    for (const file of EPIC_37_FILES) expect(stripComments(source(file)), file).not.toMatch(/GymAccentColorProvider|useGymAccentColor/);
  });

  it('the end of onboarding is the branded wait: the whole screen while redirecting, its timed-out sentence and the retry through the same goHome', () => {
    expect(screen).toContain('const face = bodyProfileFace(redirecting, redirectTimedOut);');
    expect(screen).toContain("if (face !== 'form') {");
    expect(screen).toContain("label={t('common.loading')}");
    expect(screen).toContain("timedOut={face === 'waitTimedOut'}");
    expect(screen).toContain("message={t('progress.bodyProfile.errorRedirectTimedOut')}");
    expect(screen).toContain("retryLabel={t('common.tryAgain')}");
    expect(screen).toContain('onRetry={() => void goHome()}');
    // Every hook runs before the wait returns, so the form's state survives a failed refresh.
    expect(screen.indexOf("if (face !== 'form') {")).toBeGreaterThan(screen.indexOf('const [redirectAttempt, setRedirectAttempt]'));
    expect(screen.indexOf("if (face !== 'form') {")).toBeGreaterThan(screen.indexOf('const rules = useMemo('));
  });

  it('the wait is the launch mark of Story 34.2 static on background-dark with no spinner and no text, one element for a screen reader, the timed-out tail in a dark theme scope with a live alert and the shared secondary button', () => {
    expect(wait).toContain("backgroundColor: colorTokens['background-dark']");
    expect(wait).toContain("source={require('@/assets/images/splash-icon.png')}");
    expect(wait).toContain('width: LAUNCH_MARK_WIDTH, height: LAUNCH_MARK_HEIGHT');
    expect(wait).toContain('accessible={!timedOut} accessibilityLabel={timedOut ? undefined : label}');
    expect(wait).toContain('<ThemeScope scheme="dark">');
    expect(wait).toContain('<LiveAlert message={message} style={styles.message}>');
    expect(wait).toContain('<Button label={retryLabel} variant="secondary" onPress={onRetry} />');
    expect(wait).toContain('<StatusBar style="light" />');
    expect(wait).toContain('export const BrandedWait = memo(BrandedWaitBase);');
    expect(wait).not.toMatch(/ActivityIndicator|Animated|Skeleton|setTimeout|useEffect|useState/);
    expect(propOnlyViolations(wait)).toEqual([]);
  });

  it('the guard, the other onboarding screens, the Log entry sheet, the launch overlay, the Profile row and the shared parts the screen composes are byte-identical to HEAD', () => {
    const files = [
      'src/app/onboarding/_layout.tsx',
      'src/app/onboarding/plan.tsx',
      'src/app/onboarding/profile.tsx',
      'src/app/onboarding/goal.tsx',
      'src/app/onboarding/experience.tsx',
      'src/app/onboarding/language.tsx',
      'src/app/onboarding/phone.tsx',
      'src/app/onboarding/otp.tsx',
      'src/app/onboarding/lockout.tsx',
      'src/components/LogEntrySheet.tsx',
      'src/components/LaunchOverlay.tsx',
      'src/lib/launchOverlay.ts',
      'src/lib/decimalInput.ts',
      'src/lib/fieldValidation.ts',
      'src/hooks/use-session.tsx',
      'src/services/progress.ts',
      'src/app/(tabs)/profile.tsx',
      'src/components/profile/ProfileTrainingRows.tsx',
      'src/components/ui/FormFrame.tsx',
      'src/components/ui/Input.tsx',
      'src/components/ui/Button.tsx',
      'src/components/ui/BackControl.tsx',
      'src/components/ui/LiveAlert.tsx',
      'src/lib/supabase.ts',
      'src/lib/i18n.ts',
    ];
    expect(spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd }).status).toBe(0);
  });

  it('the body-profile step is off the hex allowlist, which is now empty, and the screen holds nothing of the old one', () => {
    expect((JSON.parse(source('../eslint/hex-allowlist.json')) as { files: string[] }).files).toEqual([]);
    expect(source('app/onboarding/body-profile.tsx')).not.toMatch(/#F87171/);
  });

  it('keeps every locale key it reads in both languages with the same words as before', () => {
    const en = JSON.parse(source('locales/en.json')) as { progress: { bodyProfile: Record<string, string> }; common: Record<string, string> };
    const fr = JSON.parse(source('locales/fr.json')) as { progress: { bodyProfile: Record<string, string> }; common: Record<string, string> };
    for (const key of ['title', 'subtitle', 'heightLabel', 'weightLabel', 'logFirstEntry', 'save', 'skip', 'errorSaveFailed', 'errorInvalidInput', 'errorRedirectTimedOut']) {
      expect(en.progress.bodyProfile[key], key).toBeTruthy();
      expect(fr.progress.bodyProfile[key], key).toBeTruthy();
    }
    expect(en.progress.bodyProfile.errorInvalidInput).toBe('Enter a valid value.');
    expect(en.progress.bodyProfile.errorSaveFailed).toBe("Couldn't save. Check your connection and try again.");
    expect(en.progress.bodyProfile.errorRedirectTimedOut).toBe('This is taking longer than expected. Check your connection and try again.');
    expect(en.common.loading && fr.common.loading && en.common.tryAgain && fr.common.tryAgain).toBeTruthy();
  });
});

describe('Gate identity (Story 37.9)', () => {
  const hook = stripComments(source('hooks/use-gate-branding.ts'));
  const block = stripComments(source('components/GateIdentity.tsx'));
  const rules = stripComments(source('lib/gateIdentity.ts'));
  const awaiting = stripComments(source('app/awaiting-registration.tsx'));
  const suspended = stripComments(source('app/suspended.tsx'));
  const cwd = fileURLToPath(new URL('../..', import.meta.url));

  it('the hook makes the one read, getGymBranding(gymId), and nothing else: no second gyms query, no supabase, no cache of its own', () => {
    expect(hook).toContain("import { getGymBranding, type GymBranding } from '@/services/milestones';");
    expect([...hook.matchAll(/getGymBranding\(/g)]).toHaveLength(1);
    expect(hook).toContain('getGymBranding(gymId)');
    expect(hook).toContain('const { gymId } = useSession();');
    expect(hook).not.toMatch(/supabase|\.from\(|\.rpc\(|fetch\(|AsyncStorage|new Map|createGymAccentCache|GymAccentColorProvider|useGymAccentColor|useGymBranding/);
    // The only imports are the foreground hook, the session, the pure decision and the one service.
    expect([...hook.matchAll(/from '(@\/[^']+)'/g)].map((m) => m[1]).sort()).toEqual(['@/hooks/use-on-foreground', '@/hooks/use-session', '@/lib/gateIdentity', '@/services/milestones']);
  });

  it('a result belongs to its gym id: a result for another gym or after unmount is never shown, and a retry runs only while nothing is shown', () => {
    expect(hook).toContain('read !== null && read.gymId === gymId ? read.branding : null');
    expect(hook).toContain('if (!gymId) return;');
    expect(hook).toContain('if (!cancelled) setRead({ gymId, branding });');
    expect(hook).toContain('cancelled = true;');
    expect(hook).toContain('if (!shownRef.current) setAttempt((count) => count + 1);');
    expect(hook).toContain('useOnForeground(retry);');
    expect(hook).toContain('}, [gymId, attempt]);');
  });

  it('the block is prop-only and memoised, draws the shared GymLogo at 40 and the name at body-strong, never ellipsised, and stacks above 130% font scale', () => {
    expect(block).toContain("import { GymLogo } from '@/components/ui/GymLogo';");
    expect(block).toContain('<GymLogo uri={logoUri} size={GATE_LOGO_SIZE} />');
    expect(block).toContain('<Text variant="body-strong"');
    expect(block).not.toMatch(/numberOfLines|truncate|ellipsize/);
    expect(block).toContain('gateIdentityStacks(fontScale)');
    expect(block).toContain('export const GateIdentity = memo(GateIdentityBase);');
    expect(block).toContain("paddingTop: spacingTokens['hero-top']");
    expect(block).toContain("minHeight: spacingTokens['hero-top'] + GATE_LOGO_SIZE");
    expect(propOnlyViolations(block)).toEqual([]);
    expect(block).not.toMatch(/ActivityIndicator|Skeleton|Animated|accessibilityLabel|Image\b|backgroundColor|useTheme/);
  });

  it('the pure file is pure: no React, no service, no network, and the 40-point logo and the shared stacking threshold', () => {
    expect(rules).not.toMatch(/from 'react|services|supabase|fetch\(/);
    expect(rules).toContain('export const GATE_LOGO_SIZE = 40;');
    expect(rules).toContain('return fontScale > FONT_SCALE_STACK;');
  });

  it('neither gate nor any new file mounts the gym accent: the platform accent only', () => {
    for (const code of [awaiting, suspended, hook, block, rules]) {
      expect(code).not.toMatch(/GymAccentColorProvider|useGymAccentColor|useGymBranding|useAccent\b/);
    }
  });

  it.each([
    ['awaiting-registration', awaiting],
    ['suspended', suspended],
  ])('the %s gate calls the hook and draws the identity block once, above its existing content, inside a scroll view under the one safe area', (_name, code) => {
    expect(code).toContain("import { useGateBranding } from '@/hooks/use-gate-branding';");
    expect([...code.matchAll(/useGateBranding\(\)/g)]).toHaveLength(1);
    expect([...code.matchAll(/<GateIdentity /g)]).toHaveLength(1);
    expect(code).toContain('<GateIdentity name={identity.name} logoUri={identity.logoUri} />');
    // Story 37.10 retarget: the content under the block is now the styled body (the old check compared against the first ThemedText).
    expect(code.indexOf('<GateIdentity ')).toBeLessThan(code.indexOf('<View style={styles.body}>'));
    expect(code.indexOf('<SafeAreaView')).toBeLessThan(code.indexOf('<ScrollView'));
    expect(code.indexOf('<ScrollView')).toBeLessThan(code.indexOf('<GateIdentity '));
    expect([...code.matchAll(/<SafeAreaView/g)]).toHaveLength(1);
    expect(code).not.toMatch(/\bsupabase\.from\(|getGymBranding/);
  });

  it('keeps Check again and its three notes as the same text (the Log out sequence moved to the shared confirmLogOut in Story 37.10, pinned there)', () => {
    for (const kept of [
      'const { refresh } = useSession();',
      'const [checking, setChecking] = useState(false);',
      "const [note, setNote] = useState<'stillAwaiting' | 'refreshFailed' | null>(null);",
      'setChecking(true);',
      'setNote(null);',
      'const stillAwaiting = await refresh();',
      "if (stillAwaiting === null) setNote('refreshFailed');",
      "else if (stillAwaiting) setNote('stillAwaiting');",
      'setChecking(false);',
    ]) {
      expect(awaiting, kept).toContain(kept);
    }
    expect(awaiting).toContain("t('awaitingRegistration.title')");
    expect(awaiting).toContain("t('awaitingRegistration.message')");
    expect(suspended).toContain("t('suspended.message')");
  });

  it('the gate precedence, the session hook, the service, the shared logo and the other parts are byte-identical to HEAD', () => {
    const layout = stripComments(source('app/_layout.tsx'));
    expect(layout).toContain('const showSuspended = !!session && isSuspended;');
    expect(layout).toContain('const showAwaiting = !!session && isAwaitingRegistration && !isSuspended;');
    expect(layout).toContain('<GymAccentColorProvider enabled={isFullyOnboarded}>');
    const files = [
      'src/app/_layout.tsx',
      'src/hooks/use-session.tsx',
      'src/services/milestones.ts',
      'src/hooks/use-gym-accent-color.tsx',
      'src/lib/gymAccentCache.ts',
      'src/components/ui/GymLogo.tsx',
      'src/lib/ui/structureSpec.ts',
      'src/components/ui/Timeline.tsx',
      'src/app/onboarding/_layout.tsx',
      'src/app/onboarding/plan.tsx',
      'src/app/onboarding/body-profile.tsx',
      'src/app/onboarding/profile.tsx',
      'src/app/onboarding/goal.tsx',
      'src/app/onboarding/experience.tsx',
      'src/app/onboarding/language.tsx',
      'src/app/onboarding/phone.tsx',
      'src/app/onboarding/otp.tsx',
      'src/app/onboarding/lockout.tsx',
      '../../supabase',
    ];
    expect(spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd }).status).toBe(0);
  });

  it('the gate words are the same in both languages and no key was added for the identity block', () => {
    const en = JSON.parse(source('locales/en.json')) as { suspended: Record<string, string>; awaitingRegistration: Record<string, string> };
    const fr = JSON.parse(source('locales/fr.json')) as { suspended: Record<string, string>; awaitingRegistration: Record<string, string> };
    expect(Object.keys(en.awaitingRegistration).sort()).toEqual(Object.keys(fr.awaitingRegistration).sort());
    expect(en.suspended.message).toBe('GymOS is temporarily unavailable for this gym. Please check back later.');
    expect(fr.suspended.message).toBeTruthy();
  });
});

describe('Gates (Story 37.10)', () => {
  const awaiting = stripComments(source('app/awaiting-registration.tsx'));
  const suspended = stripComments(source('app/suspended.tsx'));
  const steps = stripComments(source('lib/awaitingSteps.ts'));
  const logOut = stripComments(source('lib/logOut.ts'));
  const cwd = fileURLToPath(new URL('../..', import.meta.url));
  const en = JSON.parse(source('locales/en.json')) as { suspended: Record<string, string>; awaitingRegistration: Record<string, unknown> };
  const fr = JSON.parse(source('locales/fr.json')) as { suspended: Record<string, string>; awaitingRegistration: Record<string, unknown> };

  it.each([
    ['awaiting-registration', awaiting],
    ['suspended', suspended],
  ])('the %s gate is built from the shared parts only: no Pressable, no spinner, no Alert, no supabase, no emoji glyph, no animation, no router', (_name, code) => {
    expect(code).not.toMatch(/Pressable|ActivityIndicator|\bAlert\b|supabase|signOut|clearCached|clearShown|clearBadgesCache|clearShieldNotices|Animated|useFinitePulse|useRouter|expo-router|⏸/);
    expect(code).toContain("import { Button } from '@/components/ui/Button';");
    expect(code).toContain("import { Text } from '@/components/ui/Text';");
    expect(code).toContain("import { confirmLogOut } from '@/lib/logOut';");
    expect(code).toContain('<GateIdentity name={identity.name} logoUri={identity.logoUri} />');
  });

  it.each([
    ['awaiting-registration', awaiting],
    ['suspended', suspended],
  ])('the %s gate signs out through the shared confirmLogOut once, with the spinner callbacks, and holds no copy of the sequence', (_name, code) => {
    expect([...code.matchAll(/confirmLogOut\(/g)]).toHaveLength(1);
    expect(code).toContain('confirmLogOut(t, undefined, { onStart: () => setSigningOut(true), onFailed: () => setSigningOut(false) });');
    expect(code).toContain("<Button label={t('profile.logOut')}");
    expect(code).toContain('loading={signingOut}');
  });

  it.each([
    ['awaiting-registration', awaiting, 'awaitingRegistration.title'],
    ['suspended', suspended, 'suspended.message'],
  ])('the %s gate title is a headline header that takes the screen reader focus once the navigation has settled', (_name, code, key) => {
    expect(code).toContain('const FOCUS_DELAY_MS = 120;');
    expect(code).toContain('const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);');
    expect(code).toMatch(new RegExp(`<Text ref=\\{titleRef\\} variant="headline" accessibilityRole="header">\\s*\\{t\\('${key.replace('.', '\\.')}'\\)\\}`));
  });

  it('MA-32: the pause glyph at 48 in text-secondary, the statement, one secondary Log out and nothing else; no Check again, no refresh, no status colour', () => {
    expect(suspended).toContain('<Icon name="pause" size="xl" color="text-secondary" />');
    expect(suspended.indexOf('<GateIdentity ')).toBeLessThan(suspended.indexOf('<Icon name="pause"'));
    expect(suspended.indexOf('<Icon name="pause"')).toBeLessThan(suspended.indexOf("t('suspended.message')"));
    expect(suspended.indexOf("t('suspended.message')")).toBeLessThan(suspended.indexOf('<Button '));
    expect([...suspended.matchAll(/<Button\b/g)]).toHaveLength(1);
    expect(suspended).toContain('variant="secondary"');
    expect(suspended).not.toMatch(/checkAgain|refresh|useSession|status\.|status-(success|warning|danger|info|action)|backgroundColor: ['"]|accentColor|BackControl|headerShown/);
    expect(suspended).not.toMatch(/justifyContent: 'center'|alignItems: 'center'|textAlign/);
  });

  it('MA-31: the title, the neutral timeline, the message, the live alert note, a primary Check again with its own spinner named Checking, and a tertiary Log out', () => {
    const order = ['<GateIdentity ', "t('awaitingRegistration.title')", '<Timeline ', "t('awaitingRegistration.message')", '<LiveAlert ', "t('awaitingRegistration.checkAgain')", 'variant="tertiary"'].map((needle) => awaiting.indexOf(needle));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(awaiting).toContain('<Timeline steps={steps} runKey={TIMELINE_RUN_KEY} />');
    expect(awaiting).toContain('const steps = useMemo(() => awaitingSteps(t), [t]);');
    expect(awaiting).toContain("accessibilityLabel={checking ? t('awaitingRegistration.checking') : undefined}");
    expect(awaiting).toContain('loading={checking}');
    expect(awaiting).toContain("onPress={() => void handleCheckAgain()}");
    expect(awaiting).toMatch(/<LiveAlert message=\{noteText\} role="alert"/);
    expect([...awaiting.matchAll(/<Button\b/g)]).toHaveLength(2);
    expect(awaiting).not.toMatch(/variant="(secondary|destructive)"/);
    expect(awaiting).not.toMatch(/accentColor|useAccent|numberOfLines|textAlign|justifyContent: 'center'|status-(success|danger|info|action)|status\.(success|danger|info|action)/);
  });

  it('the note: neutral for still awaiting, warning with the warning glyph for the failed check; the three notes and refresh() are the same text', () => {
    expect(awaiting).toContain("name={note === 'refreshFailed' ? 'warning-circle' : 'info'}");
    expect(awaiting).toContain("color={note === 'refreshFailed' ? 'status-warning-text' : 'status-neutral-text'}");
    expect(awaiting).toContain("const noteTone = note === 'refreshFailed' ? colors.status.warning.text : colors.status.neutral.text;");
    expect(awaiting).toContain("const noteText = note ? t(`awaitingRegistration.${note}`) : null;");
  });

  it('the steps are pure, a neutral reached and current node and an outline next, a screen reader label per step, and no animation anywhere', () => {
    expect(steps).not.toMatch(/from 'react|services|supabase|fetch\(|useFinitePulse|active/);
    expect(steps).toContain("phoneVerified: 'neutral',");
    expect(steps).toContain("registration: 'neutral',");
    expect(steps).toContain("membership: 'pending',");
    expect(steps).toContain("t('awaitingRegistration.steps.youAreHere')");
  });

  it('the shared Log out gained one optional third argument: onStart before the clears, onFailed before the failure alert; the default path is the plan step\'s', () => {
    expect(logOut).toContain('export function confirmLogOut(t: LogOutT, onSignedOut?: () => void, options?: LogOutOptions): void {');
    expect(logOut).toMatch(/onPress: \(\) => \{\s*options\?\.onStart\?\.\(\);\s*clearCachedProgressPayload\(\);\s*void clearShown\(\);\s*void clearBadgesCache\(\);\s*void clearShieldNotices\(\);\s*clearCachedWorkoutPlan\(\);\s*const failed = \(\) => \{\s*options\?\.onFailed\?\.\(\);\s*Alert\.alert\(t\('profile\.errorSaveFailed'\)\);\s*\};\s*void supabase\.auth\s*\.signOut\(\)\s*\.then\(\(result\) => \{\s*if \(result\?\.error\) failed\(\);\s*else onSignedOut\?\.\(\);\s*\}\)\s*\.catch\(failed\);/);
    expect(logOut).toContain("Alert.alert(t('profile.logOutConfirmTitle'), undefined, [");
    expect(logOut).toContain("{ text: t('common.cancel'), style: 'cancel' },");
    expect([...logOut.matchAll(/signOut\(/g)]).toHaveLength(1);
  });

  it('the new copy is in both languages with the same keys, the suspended statement and the other gate keys are unchanged, and no billing word is on either gate', () => {
    expect(Object.keys(en.awaitingRegistration).sort()).toEqual(Object.keys(fr.awaitingRegistration).sort());
    for (const key of ['message', 'steps', 'states', 'stepLabel']) {
      expect(en.awaitingRegistration[key], key).toBeTruthy();
      expect(fr.awaitingRegistration[key], key).toBeTruthy();
    }
    expect(Object.keys(en.awaitingRegistration.steps as object).sort()).toEqual(['membership', 'phoneVerified', 'registration', 'youAreHere']);
    expect(Object.keys(en.awaitingRegistration.states as object).sort()).toEqual(['done', 'next']);
    expect(en.awaitingRegistration.message).toBe('Your gym is finishing your registration. See the front desk, then check again.');
    expect(en.awaitingRegistration.title).toBe('Registration not complete');
    expect(en.awaitingRegistration.checkAgain).toBe('Check again');
    expect(en.awaitingRegistration.stillAwaiting).toBe('Your registration is still not complete.');
    expect(en.awaitingRegistration.refreshFailed).toBe("Couldn't check right now. Please try again.");
    expect(en.suspended.message).toBe('GymOS is temporarily unavailable for this gym. Please check back later.');
    for (const catalog of [en, fr]) {
      const words = JSON.stringify([catalog.awaitingRegistration, catalog.suspended]);
      expect(words).not.toMatch(/\b(pay|payment|paiement|payer|fee|frais|bill|billing|invoice|facture|price|prix|subscription|abonnement\s+expir)/i);
    }
  });

  it('the frozen files are byte-identical to HEAD: the gate precedence, the session hook, the read of 37.9, the shared parts the gates compose, the timeline, the profile tab and supabase', () => {
    const layout = stripComments(source('app/_layout.tsx'));
    expect(layout).toContain('const showSuspended = !!session && isSuspended;');
    expect(layout).toContain('const showAwaiting = !!session && isAwaitingRegistration && !isSuspended;');
    const files = [
      'src/app/_layout.tsx',
      'src/hooks/use-session.tsx',
      'src/services/milestones.ts',
      'src/hooks/use-gate-branding.ts',
      'src/components/GateIdentity.tsx',
      'src/lib/gateIdentity.ts',
      'src/components/ui/GymLogo.tsx',
      'src/components/ui/Timeline.tsx',
      'src/lib/ui/timelineSpec.ts',
      'src/components/ui/Button.tsx',
      'src/components/ui/LiveAlert.tsx',
      'src/hooks/use-gym-accent-color.tsx',
      'src/lib/gymAccentCache.ts',
      'src/hooks/use-profile.ts',
      'src/app/onboarding/_layout.tsx',
      'src/app/onboarding/plan.tsx',
      'src/app/onboarding/body-profile.tsx',
      '../../supabase',
    ];
    expect(spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd }).status).toBe(0);
  });
});

describe('Epic 37 code review fixes', () => {
  const logOut = stripComments(source('lib/logOut.ts'));
  const profileHook = stripComments(source('hooks/use-profile.ts'));
  const countryRow = stripComments(source('components/ui/CountryRow.tsx'));
  const otp = stripComments(source('app/onboarding/otp.tsx'));
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { onboarding: { otp: Node } };
  const fr = JSON.parse(source('locales/fr.json')) as { onboarding: { otp: Node } };

  function sourceFilesUnder(dir: string): string[] {
    const out: string[] = [];
    for (const name of readdirSync(path(dir))) {
      const rel = `${dir}/${name}`;
      if (statSync(path(rel)).isDirectory()) out.push(...sourceFilesUnder(rel));
      else if (/\.tsx$/.test(name) && !/\.test\./.test(name)) out.push(rel);
    }
    return out;
  }

  it('a sign-out that RESOLVES with an error is a failure like a rejection, in the shared Log out and in the profile tab: the failure path runs, onSignedOut never does', () => {
    expect(logOut).toMatch(/\.then\(\(result\) => \{\s*if \(result\?\.error\) failed\(\);\s*else onSignedOut\?\.\(\);\s*\}\)\s*\.catch\(failed\);/);
    expect(logOut).not.toMatch(/\.then\(\(\) => onSignedOut/);
    expect(profileHook).toMatch(/void supabase\.auth\.signOut\(\)\.then\(\(result\) => \{ if \(result\?\.error\) Alert\.alert\(t\('profile\.errorSaveFailed'\)\); \}\)\.catch\(\(\) => Alert\.alert\(t\('profile\.errorSaveFailed'\)\)\);/);
  });

  it('no screen or part calls signOut itself but the profile hook and the shared Log out', () => {
    const callers = [...sourceFilesUnder('app'), ...sourceFilesUnder('components')].filter((rel) => /\.signOut\(/.test(stripComments(source(rel))));
    expect(callers).toEqual([]);
  });

  it('the country row sits inside the sheet: the on-raised list row spec, no ground of its own, no second side inset', () => {
    expect(countryRow).toContain("import { listRowOnRaisedSpec } from '@/lib/ui/structureSpec';");
    expect(countryRow).toContain('const spec = listRowOnRaisedSpec(colors);');
    expect(countryRow).not.toMatch(/listRowSpec|colors\.background|colors\.surfaceRaised/);
  });

  it('every TextInput in the app follows the app theme with keyboardAppearance (one attribute per element)', () => {
    const files = [...sourceFilesUnder('components'), ...sourceFilesUnder('app')];
    const inputs = files.filter((rel) => /<TextInput\b/.test(stripComments(source(rel))));
    expect(inputs).toEqual(expect.arrayContaining(['components/ui/Input.tsx', 'components/ui/PhoneInput.tsx', 'components/ui/OtpInput.tsx']));
    for (const rel of inputs) {
      const code = stripComments(source(rel));
      expect([...code.matchAll(/keyboardAppearance=\{scheme\}/g)].length, rel).toBe([...code.matchAll(/<TextInput\b/g)].length);
      expect(code, rel).toContain("import { useScheme } from '@/lib/theme-context';");
    }
  });

  it('the verification spinner has a name and the start of a verification is announced once, not per render; the verify logic is untouched', () => {
    expect(otp).toContain("<ActivityIndicator color={colors.textSecondary} accessibilityLabel={t('onboarding.otp.verifying')} />");
    expect(otp).toMatch(/useEffect\(\(\) => \{\s*if \(verifying\) announce\(t\('onboarding\.otp\.verifying'\)\);\s*\}, \[verifying, t\]\);/);
    expect(otp).toContain("import { announce } from '@/lib/a11y';");
    expect(en.onboarding.otp.verifying).toBe('Checking your code');
    expect(typeof fr.onboarding.otp.verifying).toBe('string');
    expect(fr.onboarding.otp.verifying).not.toBe(en.onboarding.otp.verifying);
  });

  it.each(['app/onboarding/language.tsx', 'app/onboarding/goal.tsx', 'app/onboarding/experience.tsx'])('%s: the radio group carries no label of its own (a label on a non-accessible container is never spoken)', (rel) => {
    const code = stripComments(source(rel));
    expect(code).toMatch(/<View accessibilityRole="radiogroup"/);
    expect(code).not.toMatch(/<View accessibilityRole="radiogroup"[^>]*accessibilityLabel/);
  });
});
