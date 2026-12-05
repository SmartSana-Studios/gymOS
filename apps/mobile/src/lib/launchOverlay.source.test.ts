import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 34.2: the mobile suite has no component renderer, so the rules a render test would pin are pinned on the source: the root layout's gate is exactly
// what it was (three guards in order, one early return, the same condition reused by the one added effect), the starter launch animation is gone, and the
// overlay hides the native splash on its first layout and animates with the exit easing and no scale or spring. `use-session.tsx` is read only: its
// diff against the story's baseline commit is checked in the review notes (`git diff 3d755351 -- apps/mobile/src/hooks/use-session.tsx` is empty).

function source(path: string): string {
  return readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');
}

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const LAYOUT = source('app/_layout.tsx');
const OVERLAY = stripComments(source('components/LaunchOverlay.tsx'));
const CONDITION = '(isLoading || !themeReady || (!fontsLoaded && !fontsError))';

describe('the root layout keeps its gate (UX-DR97)', () => {
  it('has the three Stack.Protected guards, then the onboarding guard, in the same order, and the dev page guard last', () => {
    const guards = [...LAYOUT.matchAll(/<Stack\.Protected guard=\{([^}]+)\}>/g)].map((m) => m[1]);
    expect(guards).toEqual(['isFullyOnboarded', 'showSuspended', 'showAwaiting', '!isFullyOnboarded && !showSuspended && !showAwaiting', '__DEV__ && !showAwaiting']);
  });

  it('keeps the gate definitions and the single early return on the same condition', () => {
    expect(LAYOUT).toContain('const showSuspended = !!session && isSuspended;');
    expect(LAYOUT).toContain('const showAwaiting = !!session && isAwaitingRegistration && !isSuspended;');
    expect(LAYOUT).toContain('const isFullyOnboarded = !!session && isOnboarded && !isSuspended && !showAwaiting;');
    expect(LAYOUT.match(/^  if \(isLoading \|\| !themeReady \|\| \(!fontsLoaded && !fontsError\)\) \{\n    return null;\n  \}$/gm)).toHaveLength(1);
  });

  it('reports resolved once the gate opens, with the guard\'s own condition, before the early return', () => {
    const effect = LAYOUT.indexOf(`if (!${CONDITION}) markLaunchResolved();`);
    const early = LAYOUT.indexOf('  if (isLoading || !themeReady');
    expect(effect).toBeGreaterThan(0);
    expect(effect).toBeLessThan(early);
    expect(LAYOUT.match(/markLaunchResolved\(\)/g)).toHaveLength(1);
    expect(LAYOUT).toContain("import { markLaunchResolved } from '@/lib/launchOverlay';");
  });

  it('mounts the launch overlay before the navigator and names the starter overlay nowhere', () => {
    expect(LAYOUT).toContain("import { LaunchOverlay } from '@/components/LaunchOverlay';");
    expect(LAYOUT.indexOf('<LaunchOverlay />')).toBeGreaterThan(0);
    expect(LAYOUT.indexOf('<LaunchOverlay />')).toBeLessThan(LAYOUT.indexOf('<RootNavigator />'));
    // Built from two pieces so this file does not itself name it in a repo search.
    expect(LAYOUT).not.toContain('Animated' + 'SplashOverlay');
    expect(LAYOUT).not.toContain('animated-' + 'icon');
  });
});

describe('the launch overlay', () => {
  it('hides the native splash in its first onLayout, once', () => {
    expect(OVERLAY).toMatch(/onLayout=\{\(\) => \{[\s\S]*?SplashScreen\.hideAsync\(\)/);
    expect(OVERLAY.match(/SplashScreen\.hideAsync\(\)/g)).toHaveLength(1);
    expect(OVERLAY).toContain('hidden.current');
  });

  it('fades out on the exit easing with the native driver, duration from launchFadeMs, and has no scale, spring or elastic', () => {
    expect(OVERLAY).toContain('Easing.bezier(...motionEasings.exit)');
    expect(OVERLAY).toContain('duration: launchFadeMs(reduceMotion)');
    expect(OVERLAY).toContain('useNativeDriver: true');
    expect(OVERLAY).toContain('useReduceMotion()');
    expect(OVERLAY).not.toMatch(/scale|spring|elastic|Keyframe|ActivityIndicator|<Text/i);
  });

  it('takes its colour from the background-dark token and has no hex literal', () => {
    expect(OVERLAY).toContain("colorTokens['background-dark']");
    expect(OVERLAY).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('draws the mark from the constants, not a second size', () => {
    expect(OVERLAY).toContain('width: LAUNCH_MARK_WIDTH');
    expect(OVERLAY).toContain('height: LAUNCH_MARK_HEIGHT');
    expect(OVERLAY).toContain("require('@/assets/images/splash-icon.png')");
  });
});

describe('session logic is not touched', () => {
  it('use-session.tsx does not mention the launch signal', () => {
    expect(source('hooks/use-session.tsx')).not.toMatch(/launchOverlay|markLaunchResolved|LaunchOverlay/);
  });
});
