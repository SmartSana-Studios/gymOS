import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 32.9 AC 2 to 6: source-reading pins (the mobile suite has no component renderer) for Button, SegmentedControl, Input, SwitchRow, FocusRing and
// FormFrame, the design check section, the strings and the written decision.

const SRC = fileURLToPath(new URL('../..', import.meta.url));
const ROOT = join(SRC, '../../..');
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

const COMPONENTS = ['Button', 'SegmentedControl', 'Input', 'SwitchRow', 'FocusRing', 'FormFrame'] as const;
const source = (name: (typeof COMPONENTS)[number]) => read(`components/ui/${name}.tsx`);

/** Source with comments removed, so a pin on code is not fooled by prose about it. */
function code(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name)) out.push(path);
  }
  return out;
}

describe('Button (AC 2)', () => {
  const button = code(source('Button'));

  it('has no opacity-based disabled styling, no hex or rgba literal and no radius of its own', () => {
    for (const line of button.split('\n')) {
      expect(line, line).not.toMatch(/disabled.*opacity|opacity.*disabled/i);
    }
    // Story 38.3: an opacity on a line of its own, a few lines from a disabled branch, is the same defect (the line check above cannot see it).
    expect(button).not.toMatch(/disabled[^;]{0,200}\bopacity\b|\bopacity\b[^;]{0,200}disabled/i);
    expect(button).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(button).not.toMatch(/rgba?\(/);
    expect(button).not.toMatch(/borderRadius:\s*\d/);
    expect(button).not.toMatch(/borderRadius:\s*\w*\.?(pill|full)/);
    expect(button).toContain('borderRadius: spec.radius');
  });

  it('draws every look from the spec and nothing else, with no shadow and no haptic', () => {
    expect(button).toContain("from '@/lib/ui/buttonSpec'");
    expect(button).toContain('buttonSpec({ variant, size, state');
    expect(button).not.toMatch(/shadow|elevation/i);
    expect(button).not.toMatch(/expo-haptics|Haptics\./);
  });

  it('keeps its props: label, variant, loading, disabled, accentColor, every Pressable prop but style', () => {
    expect(button).toContain("extends Omit<PressableProps, 'style' | 'children'>");
    for (const prop of ['label: string;', 'variant?: ButtonVariant;', 'loading?: boolean;', 'accentColor?: string;']) expect(button).toContain(prop);
    expect(button).toContain("variant = 'primary'");
    expect(button).toContain('accentColor === undefined ? gymAccent : resolveAccent(accentColor, scheme)');
  });

  it('takes the hit area from hitSlopFor and the press feedback from the native driver or an instant swap', () => {
    expect(button).toContain("hitSlopFor(variant === 'tertiary' ? TERTIARY_NOMINAL_WIDTH : TOUCH_MIN.android, spec.minHeight, Platform.OS)");
    expect(button).toContain('useNativeDriver: true');
    expect(button).toContain('if (reduceMotion) press.setValue(1)');
    expect(button).toContain('pressFeedback(reduceMotion)');
  });

  it('wraps a long label (no line limit), keeps the label in place while loading and draws the ring', () => {
    expect(button).not.toContain('numberOfLines');
    expect(button).toContain('spec.spinner && styles.hidden');
    expect(button).toContain('<FocusRing visible={spec.ring} radius={spec.radius} />');
    expect(button).toContain("accessibilityRole={rest.accessibilityRole ?? 'button'}");
  });
});

describe('SegmentedControl (AC 4)', () => {
  const control = code(source('SegmentedControl'));

  it('keeps its props and the 32.5 hit-area pins, and never limits the lines of a label', () => {
    expect(control).toContain('options: SegmentedControlOption<T>[];');
    expect(control).toContain('value: T;');
    expect(control).toContain('onChange: (value: T) => void;');
    expect(control).toContain('minHeight: segmentMinHeight(Platform.OS)');
    expect(control).not.toContain('numberOfLines');
  });

  it('is a pill track with an accent outline thumb, not an accent fill, and slides on the native driver', () => {
    expect(control).toContain('spec.thumbBorder');
    expect(control).not.toMatch(/backgroundColor:\s*accent/);
    expect(control).toContain('useNativeDriver: true');
    expect(control).toContain('spec.slideMs');
    expect(control).toContain('if (!laidOut.current || reduceMotion)');
  });

  it('stacks into radio rows above a font scale of 1.3 and exposes the role, selected state and "1 of 3"', () => {
    expect(control).toContain('segmentedLayout(fontScale)');
    expect(control).toContain("layout === 'stack'");
    expect(control).toContain('accessibilityRole={segmentRole(layout)}');
    expect(control).toContain("t('controls.positionOf', position)");
    expect(control).toContain('accessibilityState={{ selected');
  });

  it('uses start offsets and the focus ring', () => {
    expect(control).toContain('start: SEGMENT_INSET');
    expect(control).toContain('useFocusRing()');
  });
});

describe('Input (AC 3)', () => {
  const input = code(source('Input'));

  it('has a visible label above, the keyboard follows the theme and the error is linked and drawn with an icon and words', () => {
    expect(input).toContain('keyboardAppearance={scheme}');
    expect(input).toContain('accessibilityLabel={label}');
    expect(input).toContain('accessibilityHint={showError ? error : helper}');
    expect(input).toContain('accessibilityLiveRegion="polite"');
    expect(input).toContain('<Icon name={spec.errorIcon}');
    expect(input.indexOf('<Text variant="label"')).toBeGreaterThan(0);
    expect(input.indexOf('<Text variant="label"')).toBeLessThan(input.indexOf('<TextInput\n'));
    expect(input).toContain('<FocusRing visible={spec.ring} radius={spec.radius} />');
  });

  it('takes every colour from the spec: no literal, no per-keystroke validation', () => {
    expect(input).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(input).not.toMatch(/rgba?\(/);
    expect(input).not.toMatch(/validate|fieldValidation/);
  });
});

describe('SwitchRow (AC 4)', () => {
  const row = code(source('SwitchRow'));

  it('is one switch for assistive technology, the row is the target, the native control is hidden and its size is native', () => {
    expect(row).toContain('accessibilityRole="switch"');
    expect(row).toContain('accessibilityState={{ checked: value, disabled }}');
    expect(row).toContain('onPress={() => onValueChange(!value)}');
    expect(row).toContain('importantForAccessibility="no-hide-descendants"');
    expect(row).toContain('<Switch ');
    expect(row).not.toMatch(/transform|scale/);
    expect(row).toContain('minHeight: spec.minRowHeight');
  });
});

describe('FocusRing and FormFrame (AC 3, AC 5)', () => {
  it('the ring is text-primary from the theme, never the accent, drawn with start and end insets', () => {
    const ring = code(source('FocusRing'));
    expect(ring).toContain('ringColor(theme.colors)');
    expect(ring).not.toMatch(/useAccent|accent/i);
    expect(ring).toContain('start: inset, end: inset');
  });

  it('the form frame keeps taps working, avoids the keyboard with no new native module, pins the action and caps the column at 480', () => {
    const frame = code(source('FormFrame'));
    expect(frame).toContain('keyboardShouldPersistTaps="handled"');
    // Story 37.5: the avoiding view also takes the optional offset (an absent one is 0, pinned in formFrameSpec.test.ts); the rest of the line is unchanged, so this is a retarget to an equal-or-stricter pin.
    expect(frame).toContain('<KeyboardAvoidingView style={styles.frame} behavior="padding" keyboardVerticalOffset={frameKeyboardOffset(keyboardVerticalOffset)}>');
    expect(frame).toContain('automaticallyAdjustKeyboardInsets={scrollAdjustsKeyboardInsets(Platform.OS, keyboardVerticalOffset)}');
    expect(frame).toContain("maxWidth: spacingTokens['content-max-width']");
    expect(frame).toContain("alignSelf: 'center'");
    const imports = [...frame.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    // Epic 36 review: the bottom-inset rule is the pure formFrameSpec (one more import, retargeted here; nothing else may be imported).
    expect(imports.sort()).toEqual(['@/constants/tokens', '@/hooks/use-theme', '@/lib/ui/formFrameSpec', 'react', 'react-native', 'react-native-safe-area-context'].sort());
    expect(read('../package.json')).toContain('"react-native-safe-area-context"');
  });
});

describe('the new files follow the revamp rules', () => {
  const files = [...COMPONENTS.map((c) => `components/ui/${c}.tsx`), ...['buttonSpec', 'inputSpec', 'switchSpec', 'segmentedSpec', 'focusRingSpec'].map((s) => `lib/ui/${s}.ts`), 'lib/fieldValidation.ts'];

  it('use start and end, never left or right', () => {
    for (const file of files) {
      expect(code(read(file)), file).not.toMatch(/\b(left|right|marginLeft|marginRight|paddingLeft|paddingRight|borderLeftWidth|borderRightWidth)\b\s*:/);
      expect(code(read(file)), file).not.toMatch(/textAlign:\s*'(left|right)'/);
    }
  });

  it('hold no hex or rgba literal (the colours live in tokens.ts)', () => {
    for (const file of files) {
      expect(code(read(file)), file).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(code(read(file)), file).not.toMatch(/rgba?\(/);
    }
  });

  it('the pure modules import no react-native (a11y.ts excepted, for fontScaleBand)', () => {
    for (const file of files.filter((f) => f.endsWith('.ts'))) {
      const imports = [...read(file).matchAll(/from '([^']+)'/g)].map((m) => m[1]);
      expect(imports.filter((i) => i === 'react-native' || i.startsWith('react-native-')), file).toEqual([]);
    }
  });

  it('no screen adopts Input yet and FormFrame only Renew and Pay for session (Story 36.11), and SwitchRow only the leaderboard (Story 35.7); only the design check page and the library itself import them', () => {
    // Story 35.7: the leaderboard's visibility row is the first screen to use SwitchRow; each later screen story adds its file here.
    const allowed = new Set(['dev/DesignCheck.tsx', 'components/ui/Input.tsx', 'components/ui/SwitchRow.tsx', 'components/ui/FormFrame.tsx']);
    // Story 36.2: Profile's Anonymous and notification switches are the next SwitchRow adopters and its edit-in-place name field is the first Input adopter.
    // Story 36.6: the Progress photo viewer's "Share with coach" row is the next.
    const switchRowAdopters = new Set(['app/leaderboard.tsx', 'app/progress/photo/[id].tsx', 'components/profile/ProfileTrainingRows.tsx', 'components/profile/ProfileNotifications.tsx']);
    // Story 36.3: the Log entry sheet's seven fields are the second Input adopter.
    // Story 37.2: the country picker's search field is the third Input adopter.
    const inputAdopters = new Set(['components/profile/ProfileEditSection.tsx', 'components/LogEntrySheet.tsx', 'components/ui/CountryPickerModal.tsx', 'app/onboarding/profile.tsx', 'app/onboarding/body-profile.tsx']);
    // Story 36.11: Renew and Pay for session are the first FormFrame adopters (scroll, keyboard avoidance and the pinned primary action).
    const formFrameAdopters = new Set(['app/renew.tsx', 'app/pay-session.tsx', 'app/onboarding/phone.tsx', 'app/onboarding/otp.tsx', 'app/onboarding/profile.tsx', 'app/onboarding/goal.tsx', 'app/onboarding/experience.tsx', 'app/onboarding/plan.tsx', 'app/onboarding/body-profile.tsx', 'components/ladder/StepScreen.tsx']);
    // The Ladder look: `ladder/StepScreen` is the frame of the sign-up steps and body profile, over `FormFrame`.
    // Story 37.8: the body-profile step (MA-27) is the ninth FormFrame adopter (Save pinned with Skip under it) and, with its two fields, the fifth Input adopter.
    // Story 37.7: the plan step (MA-08) is the eighth FormFrame adopter (Confirm and start pinned, the plan scrolls).
    // Story 37.6: the goal and experience steps (MA-06 and MA-07) are the sixth and seventh FormFrame adopters (Continue pinned, the options scroll).
    // Story 37.1: Phone (MA-02) is the third FormFrame adopter (Continue pinned above the keyboard).
    // Story 37.5: the profile step (MA-05) is the fifth FormFrame adopter (Continue pinned) and the fourth Input adopter (the name field).
    // Story 37.3: the code screen (MA-03) is the fourth (no pinned action: the frame gives it the scroll, the tap persistence and the bottom inset once).
    for (const path of sourceFiles(SRC)) {
      const rel = path.slice(SRC.length);
      if (allowed.has(rel)) continue;
      const forbidden = [...(formFrameAdopters.has(rel) ? [] : ['FormFrame']), ...(inputAdopters.has(rel) ? [] : ['Input']), ...(switchRowAdopters.has(rel) ? [] : ['SwitchRow'])];
      expect(readFileSync(path, 'utf8'), rel).not.toMatch(new RegExp(`from '@/components/ui/(${forbidden.join('|')})'`));
    }
  });
});

describe('design check page, "Actions and fields" (AC 6)', () => {
  const page = read('dev/DesignCheck.tsx');

  it('shows the buttons, inputs, switch rows, segmented control, validation demo, gym colours and the form frame sample', () => {
    expect(page).toContain('Actions and fields');
    expect(page).toContain('<ButtonRows');
    expect(page).toContain('<ValidationDemo />');
    expect(page).toContain('<SwitchRow');
    expect(page).toContain('<SegmentedControl');
    expect(page).toContain('<FormFrame');
    expect(page).toContain('ACCENT_FIXTURES.map');
    expect(page).toContain('disabledReason');
    expect(page).toContain('<ActionsSection onOpenForm');
    expect(page).toMatch(/error="Use 12 characters or fewer\."/);
  });

  it('drives the validation demo through the pure machine, not its own rule', () => {
    expect(page).toContain("from '@/lib/fieldValidation'");
    expect(page).toContain('submitForm(form, FORM_RULES, FORM_ORDER)');
    expect(page).toContain('announce(result.announce)');
  });
});

describe('strings and decision (AC 4, AC 6)', () => {
  it('has the spoken position in English and French', () => {
    expect(JSON.parse(read('locales/en.json')).controls.positionOf).toBe('{{index}} of {{count}}');
    expect(JSON.parse(read('locales/fr.json')).controls.positionOf).toBe('{{index}} sur {{count}}');
  });

  it('records what React Native 0.88 exposes for the Android input error', () => {
    const decisions = readFileSync(join(ROOT, 'docs/decisions.md'), 'utf8');
    expect(decisions).toContain('Story 32.9');
    expect(decisions).toContain('TextInput.setError');
    expect(decisions).toContain('accessibilityHint');
  });
});
