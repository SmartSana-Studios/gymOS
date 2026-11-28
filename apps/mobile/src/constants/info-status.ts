import type { StatusRole } from '@/lib/themeResolve';

// Story 19.11 introduced the platform-fixed `info` status (a recoverable step,
// not a failure; always with a label and an icon; never `danger`, never the gym
// accent). Story 32.4: it is the `info` role now, and a screen reads its
// colours from the theme: `theme.colors.status.info.text`, `.tint`, `.fill`
// (the solid overlay background, white-on-fill label is `.onFill`).
export const INFO_STATUS: StatusRole = 'info';
