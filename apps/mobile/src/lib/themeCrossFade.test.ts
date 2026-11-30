import { describe, expect, it } from 'vitest';

import { crossFadeStep, type CrossFadeState } from './themeCrossFade';

// Epic 32 review: the veil never paints over the first frame after the stored choice is read.

const unsettled = (seen: 'dark' | 'light'): CrossFadeState => ({ seen, settled: false });
const settled = (seen: 'dark' | 'light'): CrossFadeState => ({ seen, settled: true });

describe('crossFadeStep', () => {
  it('before the stored choice is read, the scheme is tracked and never veiled', () => {
    expect(crossFadeStep(unsettled('light'), 'light', false, false)).toEqual({ state: unsettled('light'), veil: null, changed: false });
    // The device flips light to dark before the read lands: tracked, still no veil.
    expect(crossFadeStep(unsettled('light'), 'dark', false, false)).toEqual({ state: unsettled('dark'), veil: null, changed: true });
  });

  it('the first render after the read lands adopts the scheme silently: a dark choice on a light phone gets no light veil (the reviewed defect)', () => {
    // Device is light, member chose Dark: the scheme becomes dark in the same commit as ready.
    const step = crossFadeStep(unsettled('light'), 'dark', true, false);
    expect(step.veil).toBeNull();
    expect(step.state).toEqual(settled('dark'));
    expect(step.changed).toBe(true);
  });

  it('the first render after the read is silent when the scheme does not change too', () => {
    expect(crossFadeStep(unsettled('dark'), 'dark', true, false)).toEqual({ state: settled('dark'), veil: null, changed: true });
  });

  it('a later change is veiled in the OLD colour', () => {
    expect(crossFadeStep(settled('dark'), 'light', true, false)).toEqual({ state: settled('light'), veil: 'dark', changed: true });
    expect(crossFadeStep(settled('light'), 'dark', true, false)).toEqual({ state: settled('dark'), veil: 'light', changed: true });
  });

  it('a later change has no veil under Reduce Motion, but the scheme is still tracked', () => {
    expect(crossFadeStep(settled('dark'), 'light', true, true)).toEqual({ state: settled('light'), veil: null, changed: true });
  });

  it('nothing changes, nothing starts', () => {
    expect(crossFadeStep(settled('dark'), 'dark', true, false)).toEqual({ state: settled('dark'), veil: null, changed: false });
  });

  it('every sequence of device and choice changes after ready veils only in the colour the member just left', () => {
    let state = settled('dark');
    for (const next of ['light', 'light', 'dark', 'light', 'dark'] as const) {
      const step = crossFadeStep(state, next, true, false);
      if (step.changed) expect(step.veil).toBe(state.seen);
      else expect(step.veil).toBeNull();
      state = step.state;
    }
  });
});
