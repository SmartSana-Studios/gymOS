import { describe, expect, it } from 'vitest';

import { CANCEL_AFTER_MS, msUntilCancelReady } from './use-payment-cancel-ready';

describe('msUntilCancelReady (0196)', () => {
  const now = 1_000_000_000;

  it('is five minutes for a request created just now', () => {
    expect(CANCEL_AFTER_MS).toBe(300_000);
    expect(msUntilCancelReady(now, now)).toBe(300_000);
  });

  it('counts down as the request ages', () => {
    expect(msUntilCancelReady(now - 120_000, now)).toBe(180_000);
  });

  it('is zero at exactly five minutes and negative after, so the button shows', () => {
    expect(msUntilCancelReady(now - 300_000, now)).toBe(0);
    expect(msUntilCancelReady(now - 9 * 60_000, now)).toBeLessThan(0);
  });

  it('is unknown (never ready) without a creation time or with an unreadable one', () => {
    expect(msUntilCancelReady(null, now)).toBeNull();
    expect(msUntilCancelReady(Date.parse('not a date'), now)).toBeNull();
  });
});
