import { useSyncExternalStore } from 'react';

import { motionDurations } from '@/constants/motion';

/**
 * Story 34.2 (UX-DR35 to UX-DR37, UX-DR89): the pure part of the branded launch. No react-native, so it runs under the node test runner.
 *
 * The overlay (`components/LaunchOverlay.tsx`) holds the GymOS mark from the first layout until the root has resolved, then fades out. "Resolved" is the exact
 * condition `RootNavigator` uses to stop returning `null` (session read, stored theme read, Barlow loaded or failed). The overlay sits outside `RootNavigator`
 * and the fonts are read inside it, so the navigator reports the moment once, through this one-way signal, rather than loading the fonts a second time.
 */

// ---------------------------------------------------------------------------
// The mark: one size, derived from the PNG
// ---------------------------------------------------------------------------

/** The mark's width in points, on the native splash (`app.json` `imageWidth`) and on the overlay. */
export const LAUNCH_MARK_WIDTH = 96;

/** The pixel size of `assets/images/splash-icon.png` (re-exported from `assets/expo.icon/Assets/gymos-mark.png`, mark plus its padding, on `background-dark`).
 * `launchOverlay.test.ts` reads the PNG header and `app.json` and fails if either drifts from these numbers. */
export const SPLASH_IMAGE_PX = { width: 576, height: 336 } as const;

/** The overlay image's height in points: the PNG's aspect at `LAUNCH_MARK_WIDTH`, so the overlay lands on the native splash's mark with no jump. */
export const LAUNCH_MARK_HEIGHT = (LAUNCH_MARK_WIDTH * SPLASH_IMAGE_PX.height) / SPLASH_IMAGE_PX.width;

/** Null when the PNG and `app.json` agree with the constants; otherwise a sentence naming both sides' numbers. */
export function splashDrift(png: { width: number; height: number }, imageWidth: number): string | null {
  const problems: string[] = [];
  if (imageWidth !== LAUNCH_MARK_WIDTH) {
    problems.push(`app.json expo-splash-screen imageWidth is ${imageWidth} but LAUNCH_MARK_WIDTH is ${LAUNCH_MARK_WIDTH}`);
  }
  if (png.width !== SPLASH_IMAGE_PX.width || png.height !== SPLASH_IMAGE_PX.height) {
    problems.push(
      `splash-icon.png is ${png.width}x${png.height} px but SPLASH_IMAGE_PX is ${SPLASH_IMAGE_PX.width}x${SPLASH_IMAGE_PX.height}`,
    );
  }
  return problems.length === 0 ? null : problems.join('; ');
}

// ---------------------------------------------------------------------------
// The fade
// ---------------------------------------------------------------------------

/** The overlay's fade-out: `duration-base` (280 ms) on `ease-exit`; with Reduce Motion on, `duration-quick` (180 ms). No scale, spring or elastic. */
export function launchFadeMs(reduceMotion: boolean): number {
  return reduceMotion ? motionDurations.quick : motionDurations.base;
}

// ---------------------------------------------------------------------------
// The resolved signal
// ---------------------------------------------------------------------------

let resolved = false;
const listeners = new Set<() => void>();

/** `RootNavigator` calls this when its gate opens. Fires once: a second call changes nothing and tells no one. */
export function markLaunchResolved(): void {
  if (resolved) return;
  resolved = true;
  // One throwing listener must not stop the others from hearing it.
  for (const listener of [...listeners]) {
    try {
      listener();
    } catch {
      // Swallowed: the signal fires once, so there is no later chance to tell the rest.
    }
  }
}

export function isLaunchResolved(): boolean {
  return resolved;
}

export function subscribeLaunchResolved(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const serverSnapshot = () => false;

export function useLaunchResolved(): boolean {
  return useSyncExternalStore(subscribeLaunchResolved, isLaunchResolved, serverSnapshot);
}

/** Tests only: back to the unresolved state with no listeners. */
export function resetLaunchResolvedForTests(): void {
  resolved = false;
  listeners.clear();
}
