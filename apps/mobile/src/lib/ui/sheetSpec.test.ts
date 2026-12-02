import { describe, expect, it } from 'vitest';

import { motionDurations, motionEasings } from '@/constants/motion';
import { elevationTokens, radiusTokens, spacingTokens } from '@/constants/tokens';
import { contrastRatio } from '@/lib/color-contrast';
import { resolveColors, type Scheme } from '@/lib/themeResolve';
import {
  canDismiss,
  createSheetRegistry,
  dismissOnRelease,
  dragOffset,
  SHEET_EXIT_MS,
  SHEET_GRABBER,
  SHEET_MAX_HEIGHT_RATIO,
  sheetKeyboardBehavior,
  sheetLook,
  sheetMotion,
  sheetSize,
  shouldUnmountAfterExit,
  SWIPE_DISMISS_RATIO,
  SWIPE_DISMISS_VELOCITY,
  swipeDismisses,
} from './sheetSpec';
import { toastDurationMs, TOAST_MIN_MS } from '@/lib/toastTiming';

// Story 32.11 AC 5 (UX-DR13, UX-DR90, UX-DR157, UX-DR103): the sheet's look in both themes, its motion (and the reduced plan), the swipe rule and the one-level rule.

const SCHEMES: readonly Scheme[] = ['dark', 'light'];

describe('sheetLook', () => {
  it.each(SCHEMES)('%s: surface-raised, xl radius on the two top corners, scrim, screen-margin inset, border-strong grabber', (scheme) => {
    const colors = resolveColors(scheme);
    const look = sheetLook(colors, scheme);
    expect(look.backgroundColor).toBe(colors.surfaceRaised);
    expect(look.borderTopStartRadius).toBe(radiusTokens.xl);
    expect(look.borderTopEndRadius).toBe(radiusTokens.xl);
    expect(look.scrim).toBe(colors.scrim);
    expect(look.paddingHorizontal).toBe(spacingTokens['screen-margin']);
    expect(look.grabber).toBe(colors.borderStrong);
  });

  it('dark draws a border-strong top line and no shadow', () => {
    const colors = resolveColors('dark');
    const look = sheetLook(colors, 'dark');
    expect(look.borderTopWidth).toBe(1);
    expect(look.borderTopColor).toBe(colors.borderStrong);
    expect(look.boxShadow).toBeUndefined();
    expect(look.legacyElevation).toBe(0);
  });

  it('light draws the sheet shadow from the token file and no border', () => {
    const colors = resolveColors('light');
    const look = sheetLook(colors, 'light');
    const layer = elevationTokens['sheet-light'].shadow[0];
    expect(look.boxShadow).toBe(`${layer.offsetX}px ${layer.offsetY}px ${layer.blur}px ${layer.color}`);
    expect(look.borderTopWidth).toBe(0);
    expect(look.borderTopColor).toBeUndefined();
    expect(look.legacyElevation).toBeGreaterThan(0);
  });

  it('the grabber is findable: border-strong against the sheet is at least 3:1 in both themes', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      expect(contrastRatio(sheetLook(colors, scheme).grabber, colors.surfaceRaised)).toBeGreaterThanOrEqual(3);
    }
  });

  it('is cached per colour set, so a render allocates nothing', () => {
    const colors = resolveColors('dark');
    expect(sheetLook(colors, 'dark')).toBe(sheetLook(colors, 'dark'));
    expect(Object.isFrozen(sheetLook(colors, 'dark'))).toBe(true);
  });

  it('the grabber is a 40 by 4 pill in a 24-high hit strip', () => {
    expect(SHEET_GRABBER).toMatchObject({ width: 40, height: 4, hitHeight: 24 });
  });
});

describe('sheetMotion', () => {
  it('slides up over duration-base with ease-enter', () => {
    expect(sheetMotion('enter', false)).toEqual({ durationMs: motionDurations.base, easing: motionEasings.enter, travels: true });
    expect(motionDurations.base).toBe(280);
  });

  it('leaves over duration-quick with ease-exit', () => {
    expect(sheetMotion('exit', false)).toEqual({ durationMs: motionDurations.quick, easing: motionEasings.exit, travels: true });
    expect(motionDurations.quick).toBe(180);
  });

  it('under reduced motion both directions fade at duration-quick and do not travel', () => {
    for (const phase of ['enter', 'exit'] as const) {
      const reduced = sheetMotion(phase, true);
      expect(reduced.durationMs).toBe(motionDurations.quick);
      expect(reduced.travels).toBe(false);
    }
  });
});

describe('swipeDismisses and dragOffset', () => {
  it('closes past a quarter of the sheet height', () => {
    expect(swipeDismisses(SWIPE_DISMISS_RATIO * 400, 0, 400)).toBe(true);
    expect(swipeDismisses(SWIPE_DISMISS_RATIO * 400 - 1, 0, 400)).toBe(false);
  });

  it('closes on a fast downward flick whatever the distance', () => {
    expect(swipeDismisses(10, SWIPE_DISMISS_VELOCITY, 400)).toBe(true);
    expect(swipeDismisses(10, SWIPE_DISMISS_VELOCITY - 0.01, 400)).toBe(false);
  });

  it('an upward, zero or unmeasured drag never closes', () => {
    expect(swipeDismisses(-200, 2, 400)).toBe(false);
    expect(swipeDismisses(0, 2, 400)).toBe(false);
    expect(swipeDismisses(Number.NaN, 2, 400)).toBe(false);
    expect(swipeDismisses(300, 0, 0)).toBe(false);
  });

  it('the sheet follows the finger down and never rises above its resting place', () => {
    expect(dragOffset(50)).toBe(50);
    expect(dragOffset(-50)).toBe(0);
    expect(dragOffset(Number.NaN)).toBe(0);
  });
});

describe('createSheetRegistry (one level only)', () => {
  it('a second sheet cannot open while one is open', () => {
    const registry = createSheetRegistry();
    expect(registry.tryOpen('a')).toBe(true);
    expect(registry.tryOpen('b')).toBe(false);
    expect(registry.current()).toBe('a');
  });

  it('the same sheet asking again is fine', () => {
    const registry = createSheetRegistry();
    expect(registry.tryOpen('a')).toBe(true);
    expect(registry.tryOpen('a')).toBe(true);
  });

  it('after the open sheet closes another may open; a stranger closing changes nothing', () => {
    const registry = createSheetRegistry();
    registry.tryOpen('a');
    registry.close('b');
    expect(registry.current()).toBe('a');
    registry.close('a');
    expect(registry.current()).toBeNull();
    expect(registry.tryOpen('b')).toBe(true);
  });

  it('closing sheet A and opening sheet B in the same tick lets B open (the slot is released when A is hidden, not when its exit ends)', () => {
    const registry = createSheetRegistry();
    registry.tryOpen('a');
    registry.close('a');
    expect(registry.tryOpen('b')).toBe(true);
    expect(registry.current()).toBe('b');
    // A's exit animation finishing later must not release B's slot.
    registry.close('a');
    expect(registry.current()).toBe('b');
  });
});

// Epic 32 review: closeDisabled (a save in flight) is a rule every dismiss path asks, tested instead of only grepped.
describe('canDismiss and dismissOnRelease', () => {
  it('a sheet whose host disabled closing cannot be dismissed, and one that did not can', () => {
    expect(canDismiss(true)).toBe(false);
    expect(canDismiss(false)).toBe(true);
    expect(canDismiss(undefined)).toBe(true);
    expect(canDismiss(null)).toBe(true);
  });

  it('a hard swipe closes an enabled sheet and never a disabled one (it springs back)', () => {
    const hard = { dy: 400, vy: 2, height: 500 };
    expect(swipeDismisses(hard.dy, hard.vy, hard.height)).toBe(true);
    expect(dismissOnRelease(false, hard.dy, hard.vy, hard.height)).toBe(true);
    expect(dismissOnRelease(true, hard.dy, hard.vy, hard.height)).toBe(false);
  });

  it('a short slow swipe does not close even an enabled sheet', () => {
    expect(dismissOnRelease(false, 20, 0.1, 500)).toBe(false);
  });
});

describe('shouldUnmountAfterExit', () => {
  it('unmounts only when the exit finished, the host still wants it hidden and the component is alive', () => {
    expect(shouldUnmountAfterExit(true, false, true)).toBe(true);
    expect(shouldUnmountAfterExit(false, false, true)).toBe(false); // interrupted: the sheet is opening again
    expect(shouldUnmountAfterExit(true, true, true)).toBe(false); // shown again before the exit ended
    expect(shouldUnmountAfterExit(true, false, false)).toBe(false); // unmounted meanwhile
  });
});

describe('a sheet that holds a field (Story 36.3, Epic 32 closure item)', () => {
  it('a content-height sheet keeps its maxHeight and never shrinks; a full-height one asks for it and gives way to the keyboard', () => {
    expect(sheetSize(800, false)).toEqual({ maxHeight: 720, flexShrink: 0 });
    expect(sheetSize(800, true)).toEqual({ height: 720, maxHeight: 720, flexShrink: 1 });
    expect(sheetSize(800, true).maxHeight).toBeCloseTo(800 * SHEET_MAX_HEIGHT_RATIO);
  });

  it('lifts the sheet with padding on iOS and a shorter window on Android', () => {
    expect(sheetKeyboardBehavior('ios')).toBe('padding');
    expect(sheetKeyboardBehavior('android')).toBe('height');
  });

  it('a toast raised in the tick a sheet closes outlives the sheet\'s exit, so it is seen; a toast raised while a sheet stays open is under its window and is not', () => {
    expect(SHEET_EXIT_MS).toBe(motionDurations.quick);
    expect(toastDurationMs('Entry saved')).toBeGreaterThan(SHEET_EXIT_MS * 10);
    // The shortest a toast ever stays is far longer than the longest exit, even with Reduce Motion (a fade at the same duration).
    expect(sheetMotion('exit', true).durationMs).toBeLessThanOrEqual(SHEET_EXIT_MS);
    expect(sheetMotion('exit', false).durationMs).toBeLessThanOrEqual(SHEET_EXIT_MS);
    expect(TOAST_MIN_MS).toBeGreaterThan(SHEET_EXIT_MS);
  });
});
