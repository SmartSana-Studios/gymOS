import { describe, expect, it, vi } from 'vitest';

import { openSettingsSafely } from './openSettings';

describe('openSettingsSafely', () => {
  it('opens the settings once and resolves true', async () => {
    const open = vi.fn(() => Promise.resolve());
    await expect(openSettingsSafely(open)).resolves.toBe(true);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('a rejected openSettings() resolves false and is never an unhandled rejection', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    try {
      const open = vi.fn(() => Promise.reject(new Error('no settings app')));
      await expect(openSettingsSafely(open)).resolves.toBe(false);
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
    }
  });

  it('a synchronous throw is handled the same way', async () => {
    await expect(
      openSettingsSafely(() => {
        throw new Error('boom');
      }),
    ).resolves.toBe(false);
  });
});
