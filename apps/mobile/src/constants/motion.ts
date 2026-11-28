/**
 * Motion tokens for the member app (Story 32.8, UX-DR101).
 *
 * Names and values are those of the DESIGN.md frontmatter `motion` block, which
 * `constants/motion.test.ts` parses and compares key by key, so a value changed
 * after a device review reaches the app only by editing both on purpose.
 * Durations are milliseconds; an easing is the four numbers of a CSS
 * `cubic-bezier(x1, y1, x2, y2)`.
 */

export const motionDurations = {
  instant: 100,
  quick: 180,
  base: 280,
  slow: 480,
  skeleton: 1200,
  'count-up': 700,
  pulse: 1600,
} as const;

export type MotionDurationName = keyof typeof motionDurations;

export type Bezier = readonly [x1: number, y1: number, x2: number, y2: number];

export const motionEasings = {
  /** State changes. */
  standard: [0.2, 0, 0, 1],
  /** Things appearing (decelerate). The count-up uses it. */
  enter: [0, 0, 0, 1],
  /** Things leaving (accelerate). */
  exit: [0.3, 0, 1, 1],
} as const satisfies Record<string, Bezier>;

export type MotionEasingName = keyof typeof motionEasings;

/** DESIGN `pulse-limit`: three cycles or 5 s, whichever comes first, then static. */
export const PULSE_LIMIT = { cycles: 3, maxMs: 5000 } as const;

/** Every pulse in the app: the low point of its opacity swing (it swings from 1 down to `low` and back) and the length of one full cycle. DESIGN gives the
 * low values for the scanner brackets (0.6), the at-risk outline (0.45) and the skeleton (0.5, a 1200 ms cycle); the active timeline node gets the same
 * 0.6 as the brackets because DESIGN names the node but no opacity for it. */
export const PULSES = {
  brackets: { low: 0.6, cycleMs: motionDurations.pulse },
  node: { low: 0.6, cycleMs: motionDurations.pulse },
  atRiskOutline: { low: 0.45, cycleMs: motionDurations.pulse },
  skeleton: { low: 0.5, cycleMs: motionDurations.skeleton },
} as const satisfies Record<string, { low: number; cycleMs: number }>;

export type PulseName = keyof typeof PULSES;

/** WCAG 2.3.1 as the spine states it: nothing flashes more than once a second, so a full cycle is never shorter than this. */
export const MIN_PULSE_CYCLE_MS = 1000;
