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

  it('MA-01: the label line is a header with each word tagged with its own language, the rows are a labelled radio group with a position, and each row is spoken in its language', () => {
    expect(language).toContain('accessibilityRole="header"');
    expect(language).toContain('accessibilityLanguage={word.code}');
    expect(language).toContain('accessibilityRole="radiogroup" accessibilityLabel={LANGUAGE_LABEL}');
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
      'src/lib/onboarding-context.tsx',
      'src/lib/languageSync.ts',
      'src/lib/supabase.ts',
      'src/hooks/use-session.tsx',
      'src/app/onboarding/otp.tsx',
      'src/app/onboarding/lockout.tsx',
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
    expect(allowlist.files.length).toBeLessThanOrEqual(4);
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
    expect(countryRow).toContain("import { listRowSpec } from '@/lib/ui/structureSpec';");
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
