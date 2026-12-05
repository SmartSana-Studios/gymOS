import { describe, expect, it } from 'vitest';

import { colorTokens } from '@/constants/tokens';
import { contrastRatio } from '@/lib/color-contrast';
import { FOCUS_RING_OFFSET, FOCUS_RING_WIDTH, insideRingGeometry, nextFocusState, RING_TOKENS, ringGeometry, ringVisible } from './focusRingSpec';

// Story 32.9 AC 3: the focus state is a pure function (focus, blur, disabled) and the ring is 2 pt wide, 2 pt outside, text-primary, at least 13.35:1.

describe('nextFocusState', () => {
  it('focus turns it on and blur turns it off', () => {
    expect(nextFocusState(false, 'focus', false)).toBe(true);
    expect(nextFocusState(true, 'blur', false)).toBe(false);
  });

  it('a repeated event keeps the state', () => {
    expect(nextFocusState(true, 'focus', false)).toBe(true);
    expect(nextFocusState(false, 'blur', false)).toBe(false);
  });

  it('a disabled control is never focused, whatever the event says', () => {
    expect(nextFocusState(false, 'focus', true)).toBe(false);
    expect(nextFocusState(true, 'focus', true)).toBe(false);
    expect(nextFocusState(true, 'blur', true)).toBe(false);
  });

  it('the ring shows only for a focused control that is not disabled', () => {
    expect(ringVisible(true, false)).toBe(true);
    expect(ringVisible(true, true)).toBe(false);
    expect(ringVisible(false, false)).toBe(false);
  });
});

describe('ring geometry and colour (DESIGN focus-ring, UX-DR38)', () => {
  it('is 2 pt wide and drawn 2 pt outside the control, its corners growing with it', () => {
    expect(FOCUS_RING_WIDTH).toBe(2);
    expect(FOCUS_RING_OFFSET).toBe(2);
    expect(ringGeometry(12)).toEqual({ inset: -4, borderWidth: 2, borderRadius: 16 });
  });

  it('Story 36.2: the inside ring sits on the control edge, 2 pt wide, so a full-bleed row is not clipped at the screen edge', () => {
    expect(insideRingGeometry(0)).toEqual({ inset: 0, borderWidth: 2, borderRadius: 0 });
    expect(insideRingGeometry(12).inset).toBeGreaterThanOrEqual(0);
    expect(ringGeometry(0).inset).toBeLessThan(0);
  });

  it('is text-primary in both themes and at least 13.35:1 against the background', () => {
    expect(RING_TOKENS.dark).toBe(colorTokens['text-primary-dark']);
    expect(RING_TOKENS.light).toBe(colorTokens['text-primary-light']);
    expect(contrastRatio(RING_TOKENS.dark, colorTokens['background-dark'])).toBeGreaterThanOrEqual(13.35);
    expect(contrastRatio(RING_TOKENS.light, colorTokens['background-light'])).toBeGreaterThanOrEqual(13.35);
  });
});
