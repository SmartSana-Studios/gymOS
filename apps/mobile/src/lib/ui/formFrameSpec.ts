/**
 * Epic 36 review (UX-DR15, DoD-S5): the one rule of the bottom inset of the form frame. With a pinned action area, that area carries the bottom safe-area inset itself
 * (under its own padding), so the scroll content adds none. With no action (a pending payment shows only a timeline), the scroll content ends above the home indicator
 * or the navigation bar by adding the inset itself, so the last line is never drawn under the system bar. While the keyboard covers that edge no inset is added.
 */
export function scrollContentBottomInset(hasAction: boolean, bottomInset: number, keyboardShown: boolean): number {
  if (hasAction || keyboardShown) return 0;
  return Math.max(0, bottomInset);
}

/** The bottom padding of the pinned action area: its own padding plus the inset, except while the keyboard covers that edge. */
export function pinnedBottomPadding(basePadding: number, bottomInset: number, keyboardShown: boolean): number {
  return keyboardShown ? basePadding : basePadding + Math.max(0, bottomInset);
}

/**
 * Story 37.5 (Epic 32 closure item): the keyboard offset of the form frame. A frame that sits right under the screen's top edge needs none (today's adopters: Renew, Pay for
 * session, Phone and Code), so an absent offset is 0 and the scroll view brings a focused field into view by its own `automaticallyAdjustKeyboardInsets` on iOS. A screen that sits
 * under a navigation header knows how far the avoiding view is from the top of the window and passes it; the avoiding view is then correct by itself, so the scroll view's own
 * adjustment is switched off and the same keyboard is never made room for twice.
 */
export function frameKeyboardOffset(keyboardVerticalOffset?: number): number {
  return keyboardVerticalOffset !== undefined && Number.isFinite(keyboardVerticalOffset) ? Math.max(0, keyboardVerticalOffset) : 0;
}

/** Whether the scroll view adjusts its own insets for the keyboard: on iOS, and only while the screen has not declared an offset (which makes the avoiding view the one that adjusts). */
export function scrollAdjustsKeyboardInsets(platform: string, keyboardVerticalOffset?: number): boolean {
  return platform === 'ios' && keyboardVerticalOffset === undefined;
}
