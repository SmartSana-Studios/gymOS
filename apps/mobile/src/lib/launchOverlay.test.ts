import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { motionDurations } from '@/constants/motion';
import {
  isLaunchResolved,
  LAUNCH_MARK_HEIGHT,
  LAUNCH_MARK_WIDTH,
  launchFadeMs,
  markLaunchResolved,
  resetLaunchResolvedForTests,
  SPLASH_IMAGE_PX,
  splashDrift,
  subscribeLaunchResolved,
} from '@/lib/launchOverlay';

const APP = (rel: string) => fileURLToPath(new URL(`../../${rel}`, import.meta.url));

/** Width and height from a PNG's IHDR chunk (bytes 16 to 23, big endian), after checking the 8-byte signature. */
function pngSize(path: string): { width: number; height: number } {
  const bytes = readFileSync(path);
  expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  expect(bytes.subarray(12, 16).toString('latin1')).toBe('IHDR');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function splashImageWidth(): number {
  const app = JSON.parse(readFileSync(APP('app.json'), 'utf8'));
  const plugin = (app.expo.plugins as unknown[]).find(
    (p): p is [string, { imageWidth: number; image: string }] => Array.isArray(p) && p[0] === 'expo-splash-screen',
  );
  if (!plugin) throw new Error('app.json has no expo-splash-screen plugin');
  return plugin[1].imageWidth;
}

afterEach(() => resetLaunchResolvedForTests());

describe('the mark size (one constant, no drift)', () => {
  it('is 96 pt wide and the height follows the PNG aspect', () => {
    expect(LAUNCH_MARK_WIDTH).toBe(96);
    expect(LAUNCH_MARK_HEIGHT).toBe(56);
    expect(LAUNCH_MARK_HEIGHT / LAUNCH_MARK_WIDTH).toBeCloseTo(SPLASH_IMAGE_PX.height / SPLASH_IMAGE_PX.width, 10);
  });

  it('splash-icon.png and app.json agree with the constants', () => {
    const drift = splashDrift(pngSize(APP('assets/images/splash-icon.png')), splashImageWidth());
    expect(drift, drift ?? '').toBeNull();
  });

  it('the PNG is at least 288 px wide', () => {
    expect(pngSize(APP('assets/images/splash-icon.png')).width).toBeGreaterThanOrEqual(288);
  });

  it('fails naming both numbers when imageWidth drifts', () => {
    const message = splashDrift(SPLASH_IMAGE_PX, 76);
    expect(message).toContain('76');
    expect(message).toContain('96');
    expect(message).toContain('imageWidth');
  });

  it('fails naming both sizes when the PNG drifts', () => {
    const message = splashDrift({ width: 228, height: 133 }, 96);
    expect(message).toContain('228x133');
    expect(message).toContain('576x336');
  });
});

describe('the fade', () => {
  it('is 280 ms, and 180 ms under Reduce Motion', () => {
    expect(launchFadeMs(false)).toBe(280);
    expect(launchFadeMs(true)).toBe(180);
    expect(launchFadeMs(false)).toBe(motionDurations.base);
    expect(launchFadeMs(true)).toBe(motionDurations.quick);
  });
});

describe('the resolved signal', () => {
  it('starts unresolved', () => {
    expect(isLaunchResolved()).toBe(false);
  });

  it('fires once; a second call changes nothing and tells no one', () => {
    markLaunchResolved();
    expect(isLaunchResolved()).toBe(true);
    markLaunchResolved();
    expect(isLaunchResolved()).toBe(true);
  });

  it('resets for tests', () => {
    markLaunchResolved();
    resetLaunchResolvedForTests();
    expect(isLaunchResolved()).toBe(false);
  });
});

describe('the resolved signal notifies subscribers once', () => {
  it('calls a subscriber on the first mark only, and not after it unsubscribes', () => {
    const calls = vi.fn();
    const unsubscribe = subscribeLaunchResolved(calls);
    markLaunchResolved();
    markLaunchResolved();
    expect(calls).toHaveBeenCalledTimes(1);
    unsubscribe();
    resetLaunchResolvedForTests();
    const late = vi.fn();
    subscribeLaunchResolved(late)();
    markLaunchResolved();
    expect(late).not.toHaveBeenCalled();
  });

  it('one throwing subscriber does not stop the others, and the signal still resolves', () => {
    resetLaunchResolvedForTests();
    const before = vi.fn();
    const after = vi.fn();
    subscribeLaunchResolved(before);
    subscribeLaunchResolved(() => {
      throw new Error('listener failed');
    });
    subscribeLaunchResolved(after);
    expect(() => markLaunchResolved()).not.toThrow();
    expect(before).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledTimes(1);
    expect(isLaunchResolved()).toBe(true);
  });
});
