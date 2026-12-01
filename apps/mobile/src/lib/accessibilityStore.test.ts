import { describe, expect, it, vi } from 'vitest';

import { createFlagStore, type FlagSource } from './accessibilityStore';

// Story 32.8: the shared accessibility flag store. One native subscription for the whole app.

function fakeSource(overrides: Partial<FlagSource> & { value?: boolean } = {}) {
  let push: (value: boolean) => void = () => {};
  const unsubscribe = vi.fn();
  const onChange = vi.fn((listener: (value: boolean) => void) => {
    push = listener;
    return unsubscribe;
  });
  const read = vi.fn(() => Promise.resolve(overrides.value ?? false));
  const source: FlagSource = { enabled: true, initial: false, read, onChange, ...overrides };
  return { source, onChange, read, unsubscribe, emit: (v: boolean) => push(v) };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createFlagStore', () => {
  it('has the initial value before anything is read (the first frame)', () => {
    const fake = fakeSource({ initial: true });
    const store = createFlagStore(fake.source);
    expect(store.getSnapshot()).toBe(true);
    expect(fake.read).not.toHaveBeenCalled();
  });

  it('reads once on the first subscriber, corrects a wrong initial value and notifies', async () => {
    const fake = fakeSource({ initial: false, value: true });
    const store = createFlagStore(fake.source);
    const listener = vi.fn();
    store.subscribe(listener);
    await flush();
    expect(store.getSnapshot()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(fake.read).toHaveBeenCalledTimes(1);
  });

  it('does not notify when the read agrees with the initial value', async () => {
    const fake = fakeSource({ initial: true, value: true });
    const store = createFlagStore(fake.source);
    const listener = vi.fn();
    store.subscribe(listener);
    await flush();
    expect(listener).not.toHaveBeenCalled();
  });

  it('follows the change event and ignores a repeat', async () => {
    const fake = fakeSource();
    const store = createFlagStore(fake.source);
    const listener = vi.fn();
    store.subscribe(listener);
    await flush();
    fake.emit(true);
    fake.emit(true);
    fake.emit(false);
    expect(store.getSnapshot()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('shares one subscription across subscribers and stops it with the last one', () => {
    const fake = fakeSource();
    const store = createFlagStore(fake.source);
    const stopA = store.subscribe(() => {});
    const stopB = store.subscribe(() => {});
    expect(fake.onChange).toHaveBeenCalledTimes(1);
    stopA();
    expect(fake.unsubscribe).not.toHaveBeenCalled();
    stopB();
    expect(fake.unsubscribe).toHaveBeenCalledTimes(1);
    store.subscribe(() => {});
    expect(fake.onChange).toHaveBeenCalledTimes(2);
  });

  it('ignores a late read that resolves after the last subscriber left', async () => {
    const fake = fakeSource({ value: true });
    const store = createFlagStore(fake.source);
    store.subscribe(() => {})();
    await flush();
    expect(store.getSnapshot()).toBe(false);
  });

  it('keeps its value when the read fails', async () => {
    const fake = fakeSource({ initial: true });
    fake.read.mockReturnValueOnce(Promise.reject(new Error('unavailable')));
    const store = createFlagStore(fake.source);
    store.subscribe(() => {});
    await flush();
    expect(store.getSnapshot()).toBe(true);
  });

  it('a setting that does not exist on this platform never reads or listens', async () => {
    const fake = fakeSource({ enabled: false, value: true });
    const store = createFlagStore(fake.source);
    const stop = store.subscribe(() => {});
    await flush();
    expect(store.getSnapshot()).toBe(false);
    expect(fake.read).not.toHaveBeenCalled();
    expect(fake.onChange).not.toHaveBeenCalled();
    stop();
  });
});

// Epic 32 review: a change event that lands while the first read is in flight is newer than that read.
describe('createFlagStore: an event during the first read', () => {
  it('keeps the event value when the older read resolves afterwards', async () => {
    let resolveRead!: (value: boolean) => void;
    const fake = fakeSource({ initial: false, read: () => new Promise<boolean>((resolve) => (resolveRead = resolve)) });
    const store = createFlagStore(fake.source);
    store.subscribe(() => {});
    fake.emit(true); // the member turns the setting on while the read is pending
    resolveRead(false); // the read started before that change and answers with the old value
    await flush();
    expect(store.getSnapshot()).toBe(true);
  });

  it('still takes the read when no event arrived', async () => {
    let resolveRead!: (value: boolean) => void;
    const fake = fakeSource({ initial: false, read: () => new Promise<boolean>((resolve) => (resolveRead = resolve)) });
    const store = createFlagStore(fake.source);
    store.subscribe(() => {});
    resolveRead(true);
    await flush();
    expect(store.getSnapshot()).toBe(true);
  });

  it('refresh reads again and notifies when the value changed (Story 34.9)', async () => {
    let value = false;
    const fake = fakeSource({ read: () => Promise.resolve(value) });
    const store = createFlagStore(fake.source);
    const listener = vi.fn();
    store.subscribe(listener);
    await flush();
    value = true;
    store.refresh();
    await flush();
    expect(store.getSnapshot()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('refresh does nothing with no subscriber or for a setting that does not exist here', async () => {
    const fake = fakeSource();
    const store = createFlagStore(fake.source);
    store.refresh();
    await flush();
    expect(fake.read).not.toHaveBeenCalled();
    const absent = fakeSource({ enabled: false });
    const off = createFlagStore(absent.source);
    off.subscribe(() => {});
    off.refresh();
    await flush();
    expect(absent.read).not.toHaveBeenCalled();
  });

  it('refresh: an event that arrives while the read is in flight wins over the older read', async () => {
    let resolveRead!: (value: boolean) => void;
    const fake = fakeSource({ read: vi.fn().mockResolvedValueOnce(false).mockImplementationOnce(() => new Promise<boolean>((resolve) => (resolveRead = resolve))) });
    const store = createFlagStore(fake.source);
    store.subscribe(() => {});
    await flush();
    store.refresh();
    fake.emit(true);
    resolveRead(false);
    await flush();
    expect(store.getSnapshot()).toBe(true);
  });
});
