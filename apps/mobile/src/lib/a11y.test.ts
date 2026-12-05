import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { announce, focusElement, fontScaleBand, hitSlopFor, liveRegionProps } from './a11y';

// Story 32.8 AC 3: touch targets, font-scale bands, announcements and focus. `react-native` is mocked: the suite has no renderer.

const mocks = vi.hoisted(() => ({
  announceForAccessibility: vi.fn(),
  setAccessibilityFocus: vi.fn(),
  sendAccessibilityEvent: vi.fn(),
  platform: { OS: 'ios' as 'ios' | 'android' },
}));

vi.mock('react-native', () => ({
  AccessibilityInfo: {
    announceForAccessibility: mocks.announceForAccessibility,
    setAccessibilityFocus: mocks.setAccessibilityFocus,
    sendAccessibilityEvent: mocks.sendAccessibilityEvent,
  },
  Platform: mocks.platform,
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('hitSlopFor (UX-DR156)', () => {
  it('brings a 28-high, 60-wide control to 44 on iOS: 8 above and below, nothing sideways', () => {
    expect(hitSlopFor(60, 28, 'ios')).toEqual({ top: 8, bottom: 8, left: 0, right: 0 });
  });

  it('brings it to 48 on Android: 10 above and below', () => {
    expect(hitSlopFor(60, 28, 'android')).toEqual({ top: 10, bottom: 10, left: 0, right: 0 });
  });

  it('a small square grows on both axes (a 20-point close glyph)', () => {
    expect(hitSlopFor(20, 20, 'ios')).toEqual({ top: 12, bottom: 12, left: 12, right: 12 });
    expect(hitSlopFor(20, 20, 'android')).toEqual({ top: 14, bottom: 14, left: 14, right: 14 });
  });

  it('is 0 where the visual size already meets the minimum, exactly and above', () => {
    expect(hitSlopFor(44, 44, 'ios')).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
    expect(hitSlopFor(100, 52, 'ios')).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
    expect(hitSlopFor(48, 48, 'android')).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
  });

  it('44 meets iOS but not Android', () => {
    expect(hitSlopFor(44, 44, 'ios').top).toBe(0);
    expect(hitSlopFor(44, 44, 'android').top).toBe(2);
  });

  it('the resulting hit area is at least the minimum on both platforms', () => {
    for (const platform of ['ios', 'android'] as const) {
      const min = platform === 'ios' ? 44 : 48;
      for (const size of [10, 24, 31, 43, 47]) {
        const slop = hitSlopFor(size, size, platform);
        expect(size + slop.top + slop.bottom).toBeGreaterThanOrEqual(min);
        expect(size + slop.left + slop.right).toBeGreaterThanOrEqual(min);
      }
    }
  });
});

describe('fontScaleBand (UX-DR155)', () => {
  it('up to and including 1.3 does not stack', () => {
    expect(fontScaleBand(1)).toEqual({ stack: false, list: false });
    expect(fontScaleBand(1.3)).toEqual({ stack: false, list: false });
  });

  it('above 1.3 stacks, above 1.95 also switches the calendar to its list', () => {
    expect(fontScaleBand(1.31)).toEqual({ stack: true, list: false });
    expect(fontScaleBand(1.95)).toEqual({ stack: true, list: false });
    expect(fontScaleBand(1.96)).toEqual({ stack: true, list: true });
    expect(fontScaleBand(3)).toEqual({ stack: true, list: true });
  });
});

describe('announce, liveRegionProps and focusElement (UX-DR158)', () => {
  it('announce speaks through AccessibilityInfo', () => {
    announce('Checked in');
    expect(mocks.announceForAccessibility).toHaveBeenCalledWith('Checked in');
  });

  it('announce says nothing for an empty message', () => {
    announce('');
    announce('   ');
    expect(mocks.announceForAccessibility).not.toHaveBeenCalled();
  });

  it('a live region is an Android prop; iOS gets none', () => {
    expect(liveRegionProps('polite', 'android')).toEqual({ accessibilityLiveRegion: 'polite' });
    expect(liveRegionProps('assertive', 'android')).toEqual({ accessibilityLiveRegion: 'assertive' });
    expect(liveRegionProps('polite', 'ios')).toEqual({});
  });

  it('focusElement does nothing for an empty ref', () => {
    focusElement({ current: null });
    expect(mocks.sendAccessibilityEvent).not.toHaveBeenCalled();
    expect(mocks.setAccessibilityFocus).not.toHaveBeenCalled();
  });
});

// Story 34.9 (deferred from Story 32.8): announce, liveRegionProps and focusElement are proven per platform with a mocked `Platform`.
describe.each(['ios', 'android'] as const)('announce, live regions and focus on %s (Story 34.9)', (os) => {
  beforeEach(() => {
    mocks.platform.OS = os;
  });

  it('announce speaks through announceForAccessibility (React Native routes it to TalkBack on Android)', () => {
    announce('Checked in, 9:41 AM, Syncing');
    expect(mocks.announceForAccessibility).toHaveBeenCalledTimes(1);
    expect(mocks.announceForAccessibility).toHaveBeenCalledWith('Checked in, 9:41 AM, Syncing');
  });

  it('a live region is a prop on Android only, for both politeness levels', () => {
    const polite = liveRegionProps('polite', mocks.platform.OS);
    const assertive = liveRegionProps('assertive', mocks.platform.OS);
    if (os === 'android') {
      expect(polite).toEqual({ accessibilityLiveRegion: 'polite' });
      expect(assertive).toEqual({ accessibilityLiveRegion: 'assertive' });
    } else {
      expect(polite).toEqual({});
      expect(assertive).toEqual({});
    }
  });

  it('focusElement sends the focus event to the ref host instance, once, and never takes the deprecated path', () => {
    const node = { host: true } as never;
    focusElement({ current: node });
    expect(mocks.sendAccessibilityEvent).toHaveBeenCalledTimes(1);
    expect(mocks.sendAccessibilityEvent).toHaveBeenCalledWith(node, 'focus');
    expect(mocks.setAccessibilityFocus).not.toHaveBeenCalled();
  });

  it('focusElement with an empty ref does nothing', () => {
    focusElement({ current: null });
    expect(mocks.sendAccessibilityEvent).not.toHaveBeenCalled();
  });
});

describe('focusElement is off the deprecated path (Story 34.9)', () => {
  it('lib/a11y.ts no longer imports findNodeHandle or calls setAccessibilityFocus', () => {
    const code = readFileSync(fileURLToPath(new URL('./a11y.ts', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toMatch(/findNodeHandle|setAccessibilityFocus/);
    expect(code).toContain("AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus')");
  });

  it('no non-test file under src calls findNodeHandle or setAccessibilityFocus (a mention in a comment is fine)', () => {
    const root = fileURLToPath(new URL('..', import.meta.url));
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const path = `${dir}${name}`;
        if (statSync(path).isDirectory()) walk(`${path}/`);
        else if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) {
          const code = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
          if (/findNodeHandle|setAccessibilityFocus/.test(code)) offenders.push(path.slice(root.length));
        }
      }
    };
    walk(root);
    expect(offenders).toEqual([]);
  });
});
