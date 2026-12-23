/** Story 41.3: identify and reset in the app, with the real lib/analytics.ts over a fake SDK. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({ id: 'anon-1', calls: [] as string[], options: undefined as unknown, ready: Promise.resolve() }));
const storage = vi.hoisted(() => new Map<string, string>());
const rpc = vi.hoisted(() => vi.fn());
const getSession = vi.hoisted(() => vi.fn());
const listener = vi.hoisted(() => ({ fire: (_event: string, _session: unknown) => {} }));

vi.mock('posthog-react-native', () => ({
  default: class {
    constructor(_key: string, options: unknown) {
      sdk.options = options;
    }
    ready = () => sdk.ready;
    getDistinctId = () => sdk.id;
    identify = (id: string) => {
      sdk.calls.push(`identify ${id}`);
      sdk.id = id;
    };
    reset = () => {
      sdk.calls.push('reset');
      sdk.id = 'anon-2';
    };
    capture = (event: string) => {
      sdk.calls.push(`${event} as ${sdk.id}`);
    };
  },
}));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => storage.get(key) ?? null,
    setItem: async (key: string, value: string) => void storage.set(key, value),
    removeItem: async (key: string) => void storage.delete(key),
  },
}));
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc,
    auth: {
      getSession,
      onAuthStateChange: (fire: (event: string, session: unknown) => void) => {
        listener.fire = fire;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
  },
}));

const session = (id: string) => ({ user: { id } });
const answers = (id: string | null) => rpc.mockResolvedValueOnce({ data: id, error: null });
const flush = () => vi.advanceTimersByTimeAsync(0);

async function load(key = 'test-key') {
  vi.stubEnv('EXPO_PUBLIC_POSTHOG_KEY', key);
  const identity = await import('./analyticsIdentity');
  const { captureEvent } = await import('./analytics');
  identity.startAnalyticsIdentity();
  return { captureEvent };
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  rpc.mockReset();
  getSession.mockReset().mockResolvedValue({ data: { session: null }, error: null });
  sdk.id = 'anon-1';
  sdk.calls = [];
  sdk.ready = Promise.resolve();
  storage.clear();
  listener.fire = () => {};
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('analytics identity', () => {
  it('a stored session is identified once; token refreshes ask nothing more', async () => {
    await load();
    answers('u_one');
    listener.fire('INITIAL_SESSION', session('user-1'));
    await flush();
    listener.fire('TOKEN_REFRESHED', session('user-1'));
    await flush();
    expect(rpc.mock.calls).toEqual([['analytics_id']]);
    expect(sdk.calls).toEqual(['identify u_one']);
  });

  it('sign-out resets, and the next user is identified after it', async () => {
    const { captureEvent } = await load();
    answers('u_one');
    listener.fire('SIGNED_IN', session('user-1'));
    await flush();
    listener.fire('SIGNED_OUT', null);
    await flush();
    captureEvent('app_opened', { gymId: null });
    answers('u_two');
    listener.fire('SIGNED_IN', session('user-2'));
    await flush();
    captureEvent('app_opened', { gymId: null });
    expect(sdk.calls).toEqual(['identify u_one', 'reset', 'app_opened as anon-2', 'identify u_two', 'app_opened as u_two']);
  });

  it('an event raised while the identifier is being read carries it; the caller does not wait', async () => {
    const { captureEvent } = await load();
    let answer: (value: unknown) => void = () => {};
    rpc.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    listener.fire('INITIAL_SESSION', session('user-1'));
    await flush();
    captureEvent('app_opened', { gymId: null });
    expect(sdk.calls).toEqual([]);
    answer({ data: 'u_one', error: null });
    await flush();
    expect(sdk.calls).toEqual(['identify u_one', 'app_opened as u_one']);
  });

  it.each([
    ['an error', () => Promise.resolve({ data: null, error: { message: 'boom' } })],
    ['a rejection', () => Promise.reject(new Error('offline'))],
    ['no answer', () => new Promise(() => {})],
  ])('%s: stays anonymous, held events still go, and it is tried again', async (_name, result) => {
    const { captureEvent } = await load();
    rpc.mockImplementationOnce(result);
    listener.fire('INITIAL_SESSION', session('user-1'));
    await flush();
    captureEvent('app_opened', { gymId: null });
    await vi.advanceTimersByTimeAsync(3000);
    expect(sdk.calls).toEqual(['app_opened as anon-1']);
    answers('u_one');
    listener.fire('TOKEN_REFRESHED', session('user-1'));
    await flush();
    expect(sdk.calls).toContain('identify u_one');
  });

  it('switch off: a stored identity is reset, an anonymous one is left alone', async () => {
    await load();
    answers(null);
    listener.fire('INITIAL_SESSION', session('user-1'));
    await flush();
    expect(sdk.calls).toEqual([]);

    sdk.id = 'u_old';
    listener.fire('SIGNED_OUT', null);
    await flush();
    answers(null);
    sdk.id = 'u_old';
    listener.fire('SIGNED_IN', session('user-1'));
    await flush();
    expect(sdk.calls).toEqual(['reset', 'reset']);
  });

  it('an answer arriving after sign-out is ignored', async () => {
    await load();
    let answer: (value: unknown) => void = () => {};
    rpc.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    listener.fire('SIGNED_IN', session('user-1'));
    await flush();
    listener.fire('SIGNED_OUT', null);
    await flush();
    answer({ data: 'u_one', error: null });
    await flush();
    expect(sdk.calls).toEqual([]);
  });

  it('no session at start resets a stored identity, unless the session could not be read', async () => {
    await load();
    sdk.id = 'u_old';
    getSession.mockResolvedValueOnce({ data: { session: null }, error: { message: 'offline' } });
    listener.fire('INITIAL_SESSION', null);
    await flush();
    expect(sdk.calls).toEqual([]);

    listener.fire('INITIAL_SESSION', null);
    await flush();
    expect(sdk.calls).toEqual(['reset']);
  });

  it('after a restart with another account and no sign-out, a failing read sends as nobody', async () => {
    const { captureEvent } = await load();
    sdk.id = 'u_previous';
    storage.set('gymos.analytics_account', 'user-1');
    rpc.mockRejectedValueOnce(new Error('offline'));
    listener.fire('INITIAL_SESSION', session('user-2'));
    await flush();
    captureEvent('app_opened', { gymId: null });
    expect(sdk.calls).toEqual(['reset', 'app_opened as anon-2']);
  });

  it('after a restart with the same account, a failing read keeps the identity', async () => {
    const { captureEvent } = await load();
    sdk.id = 'u_one';
    storage.set('gymos.analytics_account', 'user-1');
    rpc.mockRejectedValueOnce(new Error('offline'));
    listener.fire('INITIAL_SESSION', session('user-1'));
    await flush();
    captureEvent('app_opened', { gymId: null });
    expect(sdk.calls).toEqual(['app_opened as u_one']);
  });

  it.each([
    ['sign-out', 'SIGNED_OUT', null],
    ['another account', 'SIGNED_IN', session('user-2')],
  ])('an event still held at %s never goes out under a later identity', async (_name, event, next) => {
    const { captureEvent } = await load();
    rpc.mockReturnValueOnce(new Promise(() => {}));
    listener.fire('SIGNED_IN', session('user-1'));
    await flush();
    captureEvent('app_opened', { gymId: null });
    if (next) answers('u_two');
    listener.fire(event, next);
    await vi.advanceTimersByTimeAsync(3000);
    expect(sdk.calls.filter((call) => call.startsWith('app_opened'))).toEqual([]);
  });

  it('an SDK that is not ready in 3 s does not hold events for ever; they are dropped', async () => {
    const { captureEvent } = await load();
    sdk.ready = new Promise(() => {});
    listener.fire('INITIAL_SESSION', session('user-1'));
    await flush();
    captureEvent('app_opened', { gymId: null });
    await vi.advanceTimersByTimeAsync(3000);
    expect(sdk.calls).toEqual([]);
    captureEvent('app_opened', { gymId: null });
    expect(sdk.calls).toEqual(['app_opened as anon-1']);
  });

  it('no key: nothing is followed or asked', async () => {
    await load('');
    listener.fire('SIGNED_IN', session('user-1'));
    await flush();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('before_send strips every person property', async () => {
    await load();
    const { before_send } = sdk.options as { before_send: (event: unknown) => Record<string, unknown> };
    const out = before_send({ event: 'app_opened', properties: { gymId: 'g', $set: { a: 1 }, $set_once: { b: 2 }, $anon_distinct_id: 'x' }, $set: { a: 1 }, $set_once: { b: 2 } });
    expect(out.properties).toEqual({ gymId: 'g', environment: 'dev' });
    expect(out.$set).toBeUndefined();
    expect(out.$set_once).toBeUndefined();
  });
});
