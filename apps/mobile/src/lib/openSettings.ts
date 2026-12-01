/** Story 34.8 (Epic 32 closure item 2): opening the system settings can reject (no settings app, a locked-down device). The member can do nothing about it and
 * the screen has nowhere better to go, so a rejection is swallowed rather than left as an unhandled promise. `open` is the caller's `Linking.openSettings`,
 * passed in so this stays a plain function a node test can run. Resolves true when settings opened, false when the call rejected or threw. */
export async function openSettingsSafely(open: () => Promise<void>): Promise<boolean> {
  try {
    await open();
    return true;
  } catch {
    return false;
  }
}
