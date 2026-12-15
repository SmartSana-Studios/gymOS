import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { resolveColors, type Scheme } from '@/lib/themeResolve';
import { optionGridSpec } from '@/lib/ui/optionRowSpec';

// The Ladder look of the lockout and the sign-up steps (spec-ladder-look-lockout-and-sign-up-steps). The mobile Vitest has no renderer, so the behaviour table of that spec is
// pinned on the source: one describe block for each row. The goal grid going to one column at a large font scale is also tested as a function in `onboardingOptions.test.ts`.

function source(rel: string): string {
  return readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const lockout = source('app/onboarding/lockout.tsx');
const pill = source('components/ladder/PillButton.tsx');
const frame = source('components/ladder/StepScreen.tsx');
const profile = source('app/onboarding/profile.tsx');
const goal = source('app/onboarding/goal.tsx');
const experience = source('app/onboarding/experience.tsx');
const plan = source('app/onboarding/plan.tsx');
const body = source('app/onboarding/body-profile.tsx');
const appHeader = source('components/ladder/AppHeader.tsx');
const progress = source('components/ui/ProgressSteps.tsx');
const optionRow = source('components/ui/OptionRow.tsx');

/** The opening tag of the first `<Name` element, up to its own closing bracket (brackets inside a prop's braces do not count). */
function openingTag(code: string, name: string): string {
  const start = code.search(new RegExp(`<${name}(?=\\s)`));
  expect(start, name).toBeGreaterThanOrEqual(0);
  let depth = 0;
  for (let i = start; i < code.length; i += 1) {
    if (code[i] === '{') depth += 1;
    else if (code[i] === '}') depth -= 1;
    else if (code[i] === '>' && depth === 0) return code.slice(start, i + 1);
  }
  throw new Error(`<${name} is not closed`);
}

/** What is between the braces of one prop of an opening tag, and nothing after it. */
function propValue(tag: string, name: string): string {
  const open = tag.indexOf(`${name}={`) + name.length + 1;
  expect(open, name).toBeGreaterThan(name.length);
  let depth = 0;
  for (let i = open; i < tag.length; i += 1) {
    if (tag[i] === '{') depth += 1;
    else if (tag[i] === '}') {
      depth -= 1;
      if (depth === 0) return tag.slice(open + 1, i);
    }
  }
  throw new Error(`${name} is not closed`);
}

/** From one marker up to the next occurrence of another. */
function between(code: string, from: string, to: string): string {
  const start = code.indexOf(from);
  const end = code.indexOf(to, start + from.length);
  expect(start, from).toBeGreaterThanOrEqual(0);
  expect(end, to).toBeGreaterThan(start);
  return code.slice(start, end);
}

const routerCalls = (code: string) => [...code.matchAll(/router\.(\w+)\(/g)].map((m) => m[1]).sort();

describe('locked: the countdown shows and Try again is disabled', () => {
  it('the numeral is drawn until expiry and the pill is disabled until then', () => {
    expect(lockout).toMatch(/\{!expired && \(\s*<Text variant="hero-numeral"[^>]*>\s*\{lockoutCountdownText\(remainingSeconds\)\}/);
    expect(lockout).toContain("<PillButton label={t('onboarding.lockout.tryAgain')} disabled={!expired}");
  });

  it('a disabled pill cannot be pressed and says so', () => {
    expect(pill).toContain('disabled={disabled || loading}');
    expect(pill).toContain('accessibilityState={{ disabled: disabled || loading, busy: loading }}');
    // The spoken label is the visible one unless a screen gives its own (Awaiting registration says "Checking" while it works).
    expect(pill).toContain('accessibilityLabel={accessibilityLabel ?? label}');
  });
});

describe('lock expired: the countdown goes and Try again leads to the phone step', () => {
  it('expiry is a lock with no time left, and the one way on is the phone step', () => {
    expect(lockout).toContain('const expired = remainingSeconds <= 0 && lockedUntil !== null;');
    expect(lockout).toContain("onPress={() => router.replace('/onboarding/phone')}");
    expect(lockout.match(/router\.(replace|push)\(/g)).toHaveLength(1);
    expect(lockout).not.toContain('onBack');
  });
});

describe('keyboard on a step: the button stays pinned above it', () => {
  it('the action goes to the shared keyboard-safe frame and the photo band gives up its height', () => {
    expect(frame).toContain('<FormFrame action={action}>');
    expect(frame).toContain('height: keyboardShown ? undefined : bandHeight');
    expect(frame).toMatch(/\{keyboardShown \? null : \(\s*<View style=\{styles\.photo\}>/);
  });

  it('every step hands its pill to the pinned area, body profile in both of its frames', () => {
    for (const screen of [profile, goal, experience, plan]) expect(propValue(openingTag(screen, 'StepScreen'), 'action')).toContain('<PillButton flush');
    expect(body).toContain('<FormFrame action={action}>');
    expect(propValue(openingTag(body, 'StepScreen'), 'action')).toBe('action');
    expect(between(body, 'const action = (', 'const fields = (')).toContain('<PillButton flush');
    expect(body.match(/<PillButton\b/g)).toHaveLength(1);
  });
});

describe('large font: the screens scroll, no word is cut and the goal tiles go one per row', () => {
  it('no step limits the lines of its words, and only the headline caps its scale', () => {
    for (const screen of [frame, lockout, profile, goal, experience, plan, body]) expect(screen).not.toContain('numberOfLines');
    expect(frame.match(/maxFontSizeMultiplier=/g)).toHaveLength(1);
    expect(lockout.match(/maxFontSizeMultiplier=/g)).toHaveLength(1);
  });

  it('the goal tiles take the whole width from the shared rule, and the experience glyph moves above its words', () => {
    expect(goal).toContain('const fullWidth = goalGridColumns(fontScale) === 1;');
    expect(goal).toContain('fullWidth={fullWidth}');
    expect(experience).toContain('const stacked = fontScale > FONT_SCALE_STACK;');
    expect(experience).toContain('stacked={stacked}');
  });
});

describe('plan states: loading, load error, no plan and save failed keep their actions and messages', () => {
  it('the three states under the title', () => {
    expect(plan).toContain("{state === 'skeleton' ? <OnboardingPlanSkeleton /> : null}");
    expect(plan).toContain("<ErrorFace title={t('plan.errorLoadTitle')} body={errorBody} onRetry={() => void handleRetry()} retrying={retrying} />");
    expect(plan).toContain("<Banner tone=\"neutral\" message={t('onboarding.plan.errorNoPlanAssigned')} />");
    expect(plan).toContain("<Button label={t('common.tryAgain')} variant=\"secondary\" onPress={() => void loadPlan()} />");
    expect(plan).toContain("<Button label={t('profile.logOut')} variant=\"tertiary\" onPress={handleLogOut} />");
  });

  it('Confirm keeps its disabled condition and a failed save is announced under it', () => {
    expect(plan).toContain('disabled={!plan || !goal || !experienceLevel || loading} loading={submitting} onPress={handleConfirm}');
    expect(plan).toContain("const saveError = t('onboarding.plan.errorSaveFailed');");
    expect(plan).toMatch(/\{submitError \? \(\s*<LiveAlert message=\{saveError\}/);
  });
});

describe('the title is a header that can take the screen reader focus', () => {
  it('both frames put the ref on their header Text', () => {
    const headline = openingTag(frame, 'Text');
    expect(headline).toContain('ref={titleRef}');
    expect(headline).toContain('accessibilityRole="header"');
    expect(appHeader).toContain('<Text ref={titleRef} variant="heading" accessibilityRole="header">');
  });

  it('goal, experience, plan and both body profile branches pass the ref and focus it once the navigation has settled', () => {
    for (const screen of [goal, experience, plan, body]) {
      expect(openingTag(screen, 'StepScreen')).toContain('titleRef={titleRef}');
      expect(screen).toContain('const timer = setTimeout(() => focusElement(titleRef), FOCUS_DELAY_MS);');
      expect(screen).toContain('return () => clearTimeout(timer);');
    }
    expect(openingTag(body, 'AppHeader')).toContain('titleRef={titleRef}');
  });
});

describe('the sign-up steps are dark, body profile from Profile follows the app', () => {
  const wrapper = between(body, 'export default function BodyProfileScreen', 'function BodyProfileContent');
  const render = body.slice(body.indexOf("{from === 'profile' ? ("));

  it('the step frame is drawn in the dark scope, and a screen reading its own colours asks for the dark ones', () => {
    expect(frame).toMatch(/export function StepScreen\(props: StepScreenProps\) \{\s*return \(\s*<ThemeScope scheme="dark">\s*<StepBody \{\.\.\.props\} \/>\s*<\/ThemeScope>\s*\);\s*\}/);
    expect(frame).toContain("return resolveTheme('dark', useHighContrast());");
    for (const screen of [profile, plan]) {
      expect(screen).toContain('const { colors } = useSignUpTheme();');
      expect(screen).not.toMatch(/\buseTheme\b/);
    }
  });

  it('only the sign-up return of body profile is wrapped in the dark scope; from Profile it has the gym accent and no scope', () => {
    expect(wrapper).toMatch(/if \(from === 'profile'\) \{\s*return \(\s*<GymAccentColorProvider>\s*<BodyProfileContent \/>\s*<\/GymAccentColorProvider>\s*\);\s*\}\s*return \(\s*<ThemeScope scheme="dark">\s*<BodyProfileContent \/>\s*<\/ThemeScope>\s*\);/);
    expect(body.match(/<ThemeScope\b/g)).toHaveLength(1);
  });

  it('from Profile it is drawn under the shared header bar with no photo; in sign-up in the step frame with no back control', () => {
    const fromProfile = between(render, "{from === 'profile' ? (", ') : (');
    expect(fromProfile).toContain('<AppHeader');
    expect(fromProfile).not.toMatch(/StepScreen|photo|PHOTOS|ThemeScope/);
    expect(openingTag(body, 'AppHeader')).toContain('onBack={() => router.back()}');
    expect(between(render, ') : (', '<LogEntrySheet')).toContain('<StepScreen photo={PHOTOS.back}');
    expect(openingTag(body, 'StepScreen')).not.toContain('onBack');
    expect(body.match(/onBack=/g)).toHaveLength(1);
  });

  it('the lockout is the sign-in frame with no back control, on the platform accent, as are the steps', () => {
    expect(lockout).toContain('<AuthScreen photo={PHOTOS.rack}>');
    expect(lockout).toContain('</AuthScreen>');
    for (const screen of [lockout, frame, profile, goal, experience, plan]) expect(screen).not.toMatch(/GymAccentColorProvider|useGymAccentColor/);
    expect(lockout).not.toMatch(/onBack|BackControl/);
  });
});

describe('the shared parts of the look', () => {
  it('the pill follows keyboard focus and draws the ring at its own radius', () => {
    expect(pill).toContain('const focus = useFocusRing({ disabled: disabled || loading });');
    expect(pill).toContain('onFocus={focus.onFocus}');
    expect(pill).toContain('onBlur={focus.onBlur}');
    expect(pill).toContain('<FocusRing visible={focus.focused} radius={radiusTokens.pill} />');
  });

  it.each<Scheme>(['dark', 'light'])('%s: an unselected choice card is the surface with a border-strong outline, raised while pressed', (scheme) => {
    const colors = resolveColors(scheme);
    const spec = optionGridSpec(false, colors, { fill: '#336699', muted: '#112233' });
    expect(spec.background).toBe(colors.surface);
    expect(spec.pressedBackground).toBe(colors.surfaceRaised);
    expect(spec.borderColor).toBe(colors.borderStrong);
    expect(spec.borderWidth).toBe(1);
  });

  it('the step frame names no physical side', () => {
    const styles = frame.replace(/\bedges=\{\[[^\]]*\]\}/g, '');
    expect(styles.match(/\b(?:margin|padding|border)(?:Left|Right)\w*\b|\b(?:left|right)\s*:|['"`](?:left|right)['"`]/g)).toBeNull();
  });

  it('the headline draws the space before French punctuation as a no-break space, written as an escape', () => {
    expect(frame).toContain('const SPACE_BEFORE_PUNCTUATION = / (?=[?!:;])/g;');
    expect(frame).toContain(String.raw`title.replace(SPACE_BEFORE_PUNCTUATION, '\u00a0')`);
    expect(frame).not.toContain(String.fromCharCode(160));
  });
});

// The checks below are the logic and accessibility halves of tests in `epic37Screens.source.test.ts` that now stop at an assertion about the old look.
describe('lockout: expiry, its one way on and its block', () => {
  it('expiry clears the hint, the countdown goes and the resync dead end gets no new affordance', () => {
    expect(lockout).toMatch(/if \(expired && resolvedPhone\) \{\s*void persistLockoutHint\(resolvedPhone, null\);\s*\}/);
    expect(lockout).toContain('{!expired && (');
    expect(lockout).toContain("<PillButton label={t('onboarding.lockout.tryAgain')} disabled={!expired} onPress={() => router.replace('/onboarding/phone')} />");
    expect(lockout.match(/<PillButton\b/g)).toHaveLength(1);
    expect(lockout).not.toMatch(/<Button\b|setTimeout|retry|Retry/);
  });

  it('the title is a header, the glyph and the sentence are there, with no emoji and no old building block', () => {
    expect(openingTag(lockout, 'Text')).toContain('accessibilityRole="header"');
    expect(lockout).toContain('<Icon name="lock-simple" size="xl" />');
    expect(lockout).toContain('<Text variant="body" themeColor="textSecondary"');
    expect(lockout).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(lockout).not.toMatch(/FormFrame|ThemedText|ThemedView|MaterialIcons/);
  });
});

describe('the four steps: progress, back, logic and what each may not hold', () => {
  it('step progress is one progressbar element with its value and label, hides its segments, is memoised and does not animate', () => {
    expect(progress).toContain('accessibilityRole="progressbar"');
    expect(progress).toContain('accessibilityLabel={label}');
    expect(progress).toContain('accessibilityValue={model.value}');
    expect(progress).toContain("t('onboarding.stepIndicator', { step: model.step, total: model.total })");
    expect(progress).toContain('export const ProgressSteps = memo(ProgressStepsBase);');
    expect(progress).toContain('{...HIDDEN}');
    expect(progress).toContain('useAccent()');
    expect(progress).not.toMatch(/useGymAccentColor|Animated|useSharedValue|onPress|Pressable|onLayout/);
  });

  it('each step has the progress and the back control, and holds no scroll, keyboard, inset or live region code of its own', () => {
    for (const screen of [profile, goal, experience, plan]) {
      const tag = openingTag(screen, 'StepScreen');
      expect(propValue(tag, 'progress')).toBe('<ProgressSteps totalSteps={TOTAL_STEPS} currentStep={CURRENT_STEP} />');
      // Fix pass 2026-12-15: profile and goal can be a member's first visible step after the gate, so their arrow is drawn only where there is a step behind it.
      const firstVisible = screen === profile || screen === goal;
      expect(propValue(tag, 'onBack')).toBe(firstVisible ? 'router.canGoBack() ? () => router.back() : undefined' : '() => router.back()');
      expect(screen).not.toMatch(/ScrollView|KeyboardAvoidingView|useSafeAreaInsets|accessibilityLiveRegion|stepIndicator/);
    }
    for (const screen of [goal, experience]) expect(screen).not.toContain('opacity');
    expect(plan).not.toMatch(/ActivityIndicator|Card\b|Pressable/);
    expect(profile).toContain('disabled={!canContinue} loading={submitting} onPress={handleContinue}');
  });

  it('goal and experience keep their constants, context, push and disabled Continue', () => {
    const steps = [
      { screen: goal, step: 2, context: 'const { goal, setGoal } = useOnboardingProgress();', value: 'goal', next: '/onboarding/experience' },
      { screen: experience, step: 3, context: 'const { experienceLevel, setExperienceLevel } = useOnboardingProgress();', value: 'experienceLevel', next: '/onboarding/plan' },
    ];
    for (const { screen, step, context, value, next } of steps) {
      expect(screen).toContain('const TOTAL_STEPS = 4;');
      expect(screen).toContain(`const CURRENT_STEP = ${step};`);
      expect(screen).toContain(context);
      expect(screen).toContain(`router.push('${next}');`);
      expect(screen).toContain(`<PillButton flush label={t('common.continue')} disabled={${value} === null} onPress={handleContinue} />`);
      expect(routerCalls(screen)).toEqual(screen === goal ? ['back', 'canGoBack', 'push'] : ['back', 'push']);
    }
  });

  it('the experience levels are one radiogroup (role only), each saying its description and position, drawn with the weight of the spec', () => {
    expect(experience).toContain('<View accessibilityRole="radiogroup" style={styles.cards}>');
    expect(experience).not.toMatch(/radiogroup"[^>]*accessibilityLabel/);
    expect(experience).toContain('variant="ladder"');
    expect(experience).toContain('description={t(option.descriptionKey)}');
    expect(experience).toContain('glyphPoints={option.glyphPoints}');
    expect(experience).toContain("t('onboarding.optionLabelDescribed', {");
    expect(experience).toContain('position: index + 1,');
    expect(experience.match(/<OptionRow\b/g)).toHaveLength(1);
    const card = between(optionRow, 'function LadderVariant(', 'function OptionRowBase(');
    expect(card).toContain('<Icon name={glyph} points={glyphPoints} weight={spec.glyphWeight} />');
    expect(card).toContain('stacked && styles.nodeStacked');
    expect(optionRow).toContain("nodeStacked: { alignItems: 'flex-start' },");
    // On the selected card's accent wash only `text-primary` is allowed (DESIGN.md option-row).
    expect(card).toContain("<Text variant=\"body-small\" themeColor={selected ? 'textPrimary' : 'textSecondary'}>");
    expect(card).toContain('spec.showsCheck');
  });

  it('plan keeps its constants, the Confirm guard and condition and the push to body profile', () => {
    expect(plan).toContain('const TOTAL_STEPS = 4;');
    expect(plan).toContain('const CURRENT_STEP = 4;');
    expect(plan).toContain('if (!plan || !goal || !experienceLevel) return;');
    expect(plan).toContain("<PillButton flush label={t('onboarding.plan.confirmButton')} disabled={!plan || !goal || !experienceLevel || loading} loading={submitting} onPress={handleConfirm} />");
    expect(plan).toContain("router.push('/onboarding/body-profile');");
    expect(plan).not.toMatch(/router\.replace\('\/onboarding\/body-profile'\)/);
  });
});

describe('body profile: its fields and pinned actions', () => {
  it('two named decimal inputs, Save never disabled with Skip under it, and no step progress', () => {
    expect(body.match(/<Input\b/g)).toHaveLength(2);
    expect(body.match(/keyboardType="decimal-pad"/g)).toHaveLength(2);
    expect(body).toContain("label={t('progress.bodyProfile.heightLabel')}");
    expect(body).toContain("label={t('progress.bodyProfile.weightLabel')}");
    expect(body).toContain("<PillButton flush label={t('progress.bodyProfile.save')} loading={saving || savedRead === 'reading'} onPress={handleSavePress} />");
    expect(body).toContain('<Button label={leaveLabel} variant="tertiary" disabled={saving} onPress={() => void goHome()} />');
    expect(body.indexOf("t('progress.bodyProfile.save')")).toBeLessThan(body.indexOf('label={leaveLabel}'));
    expect(body).not.toMatch(/ScrollView|KeyboardAvoidingView|useSafeAreaInsets|Pressable|ProgressSteps|stepProgress/);
  });
});
