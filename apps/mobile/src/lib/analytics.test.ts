/** Story 41.1: posthog-react-native is created locked down, and only our named events pass. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const constructed = vi.fn();
const capture = vi.fn();

vi.mock('posthog-react-native', () => ({
  default: class {
    constructor(...args: unknown[]) {
      constructed(...args);
    }
    capture = capture;
  },
}));

describe('mobile analytics', () => {
  beforeEach(() => {
    vi.resetModules();
    constructed.mockReset();
    capture.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it('no key: no client, and capturing is a silent no-op', async () => {
    vi.stubEnv('EXPO_PUBLIC_POSTHOG_KEY', '');
    const { captureEvent } = await import('./analytics');

    expect(() => captureEvent('app_opened', { gymId: null })).not.toThrow();
    expect(constructed).not.toHaveBeenCalled();
  });

  it('passes the locked-down options to the SDK', async () => {
    vi.stubEnv('EXPO_PUBLIC_POSTHOG_KEY', 'test-key');
    await import('./analytics');

    expect(constructed).toHaveBeenCalledWith(
      'test-key',
      expect.objectContaining({
        captureAppLifecycleEvents: false,
        enableSessionReplay: false,
        disableSurveys: true,
        errorTracking: { autocapture: false },
        capturePushNotificationSubscriptions: false,
        capturePushNotificationOpened: false,
        disableRemoteFeatureFlags: true,
        preloadFeatureFlags: false,
        disableGeoip: true,
        before_send: expect.any(Function),
      }),
    );
  });

  it('before_send drops events that are not ours and tags the rest with the environment', async () => {
    vi.stubEnv('EXPO_PUBLIC_APP_ENV', 'production');
    const { POSTHOG_OPTIONS } = await import('./analytics');
    const beforeSend = POSTHOG_OPTIONS.before_send as (event: unknown) => { properties: unknown } | null;

    for (const event of ['$screen', '$autocapture', 'Application Opened', '$exception', '$identify']) {
      expect(beforeSend({ event, properties: {} })).toBeNull();
    }
    expect(beforeSend({ event: 'app_opened', properties: { gymId: null } })?.properties).toEqual({ gymId: null, environment: 'prod' });
  });

  it('the root layout mounts no PostHogProvider (it autocaptures screens by default)', () => {
    const layout = readFileSync(fileURLToPath(new URL('../app/_layout.tsx', import.meta.url)), 'utf8');

    expect(layout).not.toMatch(/<PostHogProvider|from 'posthog-react-native'/);
  });
});
