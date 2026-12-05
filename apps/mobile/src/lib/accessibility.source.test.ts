import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 32.8 AC 1, 2, 4, 5: source-reading pins (the mobile suite has no component renderer): the hooks, the root wiring, the haptic call sites, the banned
// packages, and the written decision.

const SRC = fileURLToPath(new URL('..', import.meta.url));
const APP = fileURLToPath(new URL('../..', import.meta.url));
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name)) out.push(path);
  }
  return out;
}

const rel = (path: string) => path.slice(SRC.length);

describe('reduce motion (AC 1)', () => {
  const hook = read('hooks/use-reduce-motion.ts');

  it('starts from the synchronous system read, confirms once and follows reduceMotionChanged', () => {
    expect(hook).toContain("from 'react-native-reanimated'");
    expect(hook).toContain('initial: readSystemReduceMotion()');
    expect(hook).toContain('AccessibilityInfo.isReduceMotionEnabled()');
    expect(hook).toContain("addEventListener('reduceMotionChanged'");
    expect(hook).toContain('useSyncExternalStore(store.subscribe, store.getSnapshot');
  });

  it('is one store, not one subscription per component (no effect in the hook)', () => {
    expect(hook).not.toMatch(/useEffect|useState/);
  });

  it('the root Stack fades when reduced and keeps the platform default otherwise, and the celebration fade stays', () => {
    const layout = read('app/_layout.tsx');
    expect(layout).toContain("animation: reduceMotion ? 'fade' : 'default'");
    expect(layout).toContain('const reduceMotion = useReduceMotion();');
    expect(layout).toContain('<Stack.Screen name="celebration/[milestoneId]" options={{ animation: \'fade\', gestureEnabled: false }} />');
    // The hook is called above the loading gate, so the order of hooks never changes.
    expect(layout.indexOf('useReduceMotion();')).toBeLessThan(layout.indexOf('return null;'));
  });

  it('logic-frozen files still hold their own reduce-motion code and new code does not copy it', () => {
    const frozen = read('hooks/use-at-risk-pulse.ts');
    expect(frozen).toContain('export function useReduceMotion()');
    for (const file of ['hooks/use-finite-pulse.ts', 'hooks/use-count-up.ts', 'hooks/use-accessibility-settings.ts', 'app/_layout.tsx']) {
      expect(read(file), file).not.toContain('use-at-risk-pulse');
    }
  });
});

describe('finite pulse and count-up hooks (AC 2)', () => {
  it('the pulse is one native-driver timing through an interpolation, finite, re-armed by a key', () => {
    const hook = read('hooks/use-finite-pulse.ts');
    expect(hook).toContain('useNativeDriver: true');
    expect(hook).not.toContain('useNativeDriver: false');
    expect(hook).not.toContain('Animated.loop');
    expect(hook).toContain('pulsePlan()');
    expect(hook).toContain('pulseKeyframes(PLAN.cycles, low)');
    expect(hook).toContain('[runKey, reduceMotion, active, progress]');
    expect(hook).toContain('if (reduceMotion || !active || PLAN.cycles === 0) return;');
  });

  it('the count-up runs on the UI thread, once per key, final value at once when reduced, with a static label', () => {
    const hook = read('hooks/use-count-up.ts');
    expect(hook).toContain("from 'react-native-reanimated'");
    expect(hook).toContain('useAnimatedProps');
    expect(hook).toContain("motionDurations['count-up']");
    expect(hook).toContain('countUpStep(playedFor.current, runKey, reduceMotion)');
    expect(hook).toContain("if (step.action === 'skip') return;");
    expect(hook).toContain('elapsed.value = duration;');
    expect(hook).toContain('accessibilityLabel: label');
    expect(hook).toContain('editable: false');
    expect(hook).not.toMatch(/addListener|setState|useState/);
  });
});

describe('system settings and Increase Contrast (AC 4)', () => {
  const settings = read('hooks/use-accessibility-settings.ts');

  it('reads Increase Contrast on both platforms and Reduce Transparency on iOS, each through one shared store', () => {
    expect(settings).toContain('isDarkerSystemColorsEnabled');
    expect(settings).toContain('darkerSystemColorsChanged');
    expect(settings).toContain('isHighTextContrastEnabled');
    expect(settings).toContain('highTextContrastChanged');
    expect(settings).toContain('isReduceTransparencyEnabled');
    expect(settings).toContain('reduceTransparencyChanged');
    expect(settings.match(/createFlagStore\(/g)).toHaveLength(2);
    expect(settings).toContain('useBoldText()');
  });

  it('the scheme provider reads the setting once and useTheme resolves the contrast theme', () => {
    const context = read('lib/theme-context.tsx');
    expect(context).toContain('const highContrast = useSystemHighContrast();');
    expect(context).not.toMatch(/useMemo\(|useState\(/);
    expect(read('hooks/use-theme.ts')).toContain('return resolveTheme(useScheme(), useHighContrast());');
  });
});

describe('haptics are today\'s and none is in a shared component (AC 4, UX-DR105)', () => {
  const files = sourceFiles(SRC).filter((file) => readFileSync(file, 'utf8').includes('expo-haptics'));

  it('exactly the five screens that use them (Check In through its scanner hook, Story 34.7; the code screen, Story 37.3)', () => {
    expect(files.map(rel).sort()).toEqual(
      ['hooks/use-checkin-scanner.ts', 'app/celebration/[milestoneId].tsx', 'app/goal.tsx', 'app/pay-session.tsx', 'app/onboarding/otp.tsx'].sort(),
    );
  });

  it('exactly the seven calls (today\'s six and the wrong-code Warning of Story 37.3), by file and kind', () => {
    const calls = Object.fromEntries(
      files.map((file) => [
        rel(file),
        [...readFileSync(file, 'utf8').matchAll(/Haptics\.(notificationAsync|impactAsync)\(Haptics\.(?:NotificationFeedbackType|ImpactFeedbackStyle)\.(\w+)\)/g)].map(
          (m) => `${m[1]}:${m[2]}`,
        ),
      ]),
    );
    expect(calls).toEqual({
      'hooks/use-checkin-scanner.ts': ['notificationAsync:Warning', 'notificationAsync:Error'],
      'app/celebration/[milestoneId].tsx': ['notificationAsync:Success'],
      'app/goal.tsx': ['impactAsync:Light'],
      'app/pay-session.tsx': ['notificationAsync:Success', 'notificationAsync:Error'],
      'app/onboarding/otp.tsx': ['notificationAsync:Warning'],
    });
  });

  it('no shared component or lib module touches expo-haptics, and the one hook that does is the Check In scanner (Story 34.7)', () => {
    for (const file of files.map(rel)) {
      expect(file.startsWith('components/') || file.startsWith('lib/'), file).toBe(false);
      if (file.startsWith('hooks/')) expect(file).toBe('hooks/use-checkin-scanner.ts');
    }
  });
});

describe('banned packages (AC 4, UX-DR106)', () => {
  it('package.json holds no confetti, Lottie, audio or carousel package', () => {
    const pkg = JSON.parse(readFileSync(join(APP, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const names = [...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {})];
    expect(names.length).toBeGreaterThan(20);
    expect(names.filter((name) => /confetti|lottie|audio|carousel|expo-av$|sound/i.test(name))).toEqual([]);
  });
});

describe('declared deviations and the design check page (AC 5)', () => {
  it('portrait only holds in the app config', () => {
    const config = JSON.parse(readFileSync(join(APP, 'app.json'), 'utf8')) as { expo: { orientation?: string } };
    expect(config.expo.orientation).toBe('portrait');
  });

  it('docs/decisions.md has the dated entry with the six deviations', () => {
    const decisions = readFileSync(join(APP, '../../docs/decisions.md'), 'utf8');
    const start = decisions.indexOf('## 2026-11-28 — Motion and accessibility foundation');
    expect(start).toBeGreaterThan(0);
    const entry = decisions.slice(start, decisions.indexOf('\n---\n', start));
    for (const phrase of ['1.3.4', '1.4.4', '2.5.8', '2.1.1', '14 sp', '44 pt on iOS and 48 dp on Android', 'follow-up item 7']) {
      expect(entry, phrase).toContain(phrase);
    }
  });

  it('the design check page has a Motion section: count-up, finite pulse, fade and the Reduce Motion value', () => {
    const page = read('dev/DesignCheck.tsx');
    expect(page).toContain('<MotionSection />');
    expect(page).toContain('useCountUp(');
    expect(page).toContain('useFinitePulse(');
    expect(page).toContain('Reduce Motion ${settings.reduceMotion');
  });
});
