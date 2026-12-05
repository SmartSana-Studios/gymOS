import type { Scheme } from '@/lib/themeResolve';

/**
 * Epic 32 review (Story 32.5 AC 2, "no wrong-theme flash"): when the cross-fade
 * veil starts. Pure, so the rule is tested and not only read.
 *
 * The veil exists to soften a change the member makes. Two changes are not
 * theirs and must stay silent:
 * - Before the stored choice has been read, the scheme is the device's, and the
 *   root gate shows nothing. Whatever the scheme does in that time is tracked,
 *   never veiled.
 * - The first render after the read lands switches the scheme from the device's
 *   to the stored choice in the very commit that opens the gate. A veil in the
 *   device colour there would paint a light frame over a dark choice (the case
 *   the story says never happens).
 * After that, a scheme change is a real change: the veil is in the OLD colour,
 * or there is none under Reduce Motion.
 */
export interface CrossFadeState {
  /** The scheme the veil last tracked. */
  readonly seen: Scheme;
  /** The stored choice has been read and the first scheme after it adopted. */
  readonly settled: boolean;
}

export interface CrossFadeStep {
  readonly state: CrossFadeState;
  /** The colour of a veil to start now, or null for none (silent change, Reduce Motion, or nothing changed). */
  readonly veil: Scheme | null;
  /** True when `state` differs from the input: the caller applies it. */
  readonly changed: boolean;
}

export function crossFadeStep(state: CrossFadeState, scheme: Scheme, ready: boolean, reduceMotion: boolean): CrossFadeStep {
  if (!ready) {
    if (state.seen === scheme && !state.settled) return { state, veil: null, changed: false };
    return { state: { seen: scheme, settled: false }, veil: null, changed: true };
  }
  if (!state.settled) return { state: { seen: scheme, settled: true }, veil: null, changed: true };
  if (scheme !== state.seen) return { state: { seen: scheme, settled: true }, veil: reduceMotion ? null : state.seen, changed: true };
  return { state, veil: null, changed: false };
}
