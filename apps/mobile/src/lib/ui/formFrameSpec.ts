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
