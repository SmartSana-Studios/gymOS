import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { withTimeout } from './withTimeout';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('withTimeout', () => {
  it('gives the result that arrives in time and leaves no timer behind', async () => {
    await expect(withTimeout(Promise.resolve('read'), 8000)).resolves.toBe('read');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('passes on a rejection that arrives in time', async () => {
    await expect(withTimeout(Promise.reject(new Error('offline')), 8000)).rejects.toThrow('offline');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('gives null for work that never settles, at the limit and not before', async () => {
    const settled = vi.fn();
    void withTimeout(new Promise(() => {}), 8000).then(settled);
    await vi.advanceTimersByTimeAsync(7999);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toHaveBeenCalledWith(null);
  });
});
