import { describe, expect, it } from 'vitest';

import { heroTopSpace } from './homeLayout';

describe('heroTopSpace (Story 34.4, UX-DR39)', () => {
  it('is 24 under 700 high and 48 from 700', () => {
    expect(heroTopSpace(699)).toBe(24);
    expect(heroTopSpace(700)).toBe(48);
  });

  it('is 24 on the smallest phone (640) and 48 on a tall one', () => {
    expect(heroTopSpace(640)).toBe(24);
    expect(heroTopSpace(932)).toBe(48);
  });

  it('is 48 for a height not measured yet: 0, negative or NaN', () => {
    for (const height of [0, -1, Number.NaN]) expect(heroTopSpace(height), String(height)).toBe(48);
  });
});
