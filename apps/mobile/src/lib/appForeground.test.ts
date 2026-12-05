import { describe, expect, it } from 'vitest';

import { isForegroundReturn } from './appForeground';

describe('isForegroundReturn', () => {
  it('is true when the app becomes active from the background or from inactive', () => {
    expect(isForegroundReturn('background', 'active')).toBe(true);
    expect(isForegroundReturn('inactive', 'active')).toBe(true);
  });

  it('is false for active to active, an unknown earlier state, and any move away from active', () => {
    expect(isForegroundReturn('active', 'active')).toBe(false);
    expect(isForegroundReturn(null, 'active')).toBe(false);
    expect(isForegroundReturn(undefined, 'active')).toBe(false);
    expect(isForegroundReturn('active', 'background')).toBe(false);
    expect(isForegroundReturn('background', 'inactive')).toBe(false);
    expect(isForegroundReturn('active', 'inactive')).toBe(false);
  });
});
