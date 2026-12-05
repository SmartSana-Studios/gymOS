import { describe, expect, it } from 'vitest';

import { frameKeyboardOffset, pinnedBottomPadding, scrollAdjustsKeyboardInsets, scrollContentBottomInset } from './formFrameSpec';

describe('the bottom inset of the form frame (Epic 36 review)', () => {
  it('with a pinned action the scroll content adds none: the action area carries the inset, so it is never counted twice', () => {
    expect(scrollContentBottomInset(true, 34, false)).toBe(0);
    expect(pinnedBottomPadding(12, 34, false)).toBe(46);
  });

  it('with no action the scroll content adds the inset, so the last timeline line is not under the home indicator or the navigation bar', () => {
    expect(scrollContentBottomInset(false, 34, false)).toBe(34);
    expect(scrollContentBottomInset(false, 0, false)).toBe(0);
  });

  it('while the keyboard is up neither edge adds the inset, and a negative inset counts as none', () => {
    expect(scrollContentBottomInset(false, 34, true)).toBe(0);
    expect(pinnedBottomPadding(12, 34, true)).toBe(12);
    expect(scrollContentBottomInset(false, -5, false)).toBe(0);
    expect(pinnedBottomPadding(12, -5, false)).toBe(12);
  });
});

describe('the keyboard offset of the form frame (Story 37.5, Epic 32 closure item)', () => {
  it('an absent offset is today\'s frame: offset 0, and the scroll view adjusts its own insets on iOS only', () => {
    expect(frameKeyboardOffset()).toBe(0);
    expect(frameKeyboardOffset(undefined)).toBe(0);
    expect(scrollAdjustsKeyboardInsets('ios')).toBe(true);
    expect(scrollAdjustsKeyboardInsets('android')).toBe(false);
  });

  it('a declared offset goes to the avoiding view, and the scroll view then does not adjust as well, on any platform', () => {
    expect(frameKeyboardOffset(88)).toBe(88);
    expect(scrollAdjustsKeyboardInsets('ios', 88)).toBe(false);
    // An explicit zero is still a declaration: the avoiding view is correct as it is.
    expect(frameKeyboardOffset(0)).toBe(0);
    expect(scrollAdjustsKeyboardInsets('ios', 0)).toBe(false);
    expect(scrollAdjustsKeyboardInsets('android', 88)).toBe(false);
  });

  it('a negative or non-numeric offset counts as 0', () => {
    expect(frameKeyboardOffset(-20)).toBe(0);
    expect(frameKeyboardOffset(Number.NaN)).toBe(0);
    expect(frameKeyboardOffset(Number.POSITIVE_INFINITY)).toBe(0);
  });
});
