import { describe, expect, it, vi } from 'vitest';

import { createBoldTextStore, type BoldTextSource } from './boldTextStore';

// Story 32.3 AC 4: the Bold Text flag. iOS reads the setting and follows
// boldTextChanged; Android is always false (React Native 0.88 cannot read it).

function fakeSource(platform: string, initial: boolean) {
  let push: (enabled: boolean) => void = () => {};
  const unsubscribe = vi.fn();
  const onChange = vi.fn((listener: (enabled: boolean) => void) => {
    push = listener;
    return unsubscribe;
  });
  const isBoldTextEnabled = vi.fn(() => Promise.resolve(initial));
  const source: BoldTextSource = { platform, isBoldTextEnabled, onChange };
  return { source, onChange, isBoldTextEnabled, unsubscribe, emit: (v: boolean) => push(v) };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createBoldTextStore', () => {
  it('starts false, reads the setting once on the first subscriber and notifies', async () => {
    const fake = fakeSource('ios', true);
    const store = createBoldTextStore(fake.source);
    expect(store.getSnapshot()).toBe(false);
    const listener = vi.fn();
    store.subscribe(listener);
    await flush();
    expect(store.getSnapshot()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(fake.isBoldTextEnabled).toHaveBeenCalledTimes(1);
  });

  it('follows boldTextChanged and does not notify when the value is unchanged', async () => {
    const fake = fakeSource('ios', false);
    const store = createBoldTextStore(fake.source);
    const listener = vi.fn();
    store.subscribe(listener);
    await flush();
    fake.emit(true);
    expect(store.getSnapshot()).toBe(true);
    fake.emit(true);
    fake.emit(false);
    expect(store.getSnapshot()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('shares one subscription across subscribers and stops it with the last one', async () => {
    const fake = fakeSource('ios', false);
    const store = createBoldTextStore(fake.source);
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
    const fake = fakeSource('ios', true);
    const store = createBoldTextStore(fake.source);
    const stop = store.subscribe(() => {});
    stop();
    await flush();
    expect(store.getSnapshot()).toBe(false);
  });

  it('stays false when the read fails', async () => {
    const fake = fakeSource('ios', true);
    fake.isBoldTextEnabled.mockReturnValueOnce(Promise.reject(new Error('unavailable')));
    const store = createBoldTextStore(fake.source);
    store.subscribe(() => {});
    await flush();
    expect(store.getSnapshot()).toBe(false);
  });

  it('on Android never reads or listens and stays false', async () => {
    const fake = fakeSource('android', true);
    const store = createBoldTextStore(fake.source);
    const stop = store.subscribe(() => {});
    await flush();
    expect(store.getSnapshot()).toBe(false);
    expect(fake.isBoldTextEnabled).not.toHaveBeenCalled();
    expect(fake.onChange).not.toHaveBeenCalled();
    stop();
  });
});

// Epic 32 review: a boldTextChanged event that lands while the first read is in flight is newer than that read.
describe('createBoldTextStore: an event during the first read', () => {
  it('keeps the event value when the older read resolves afterwards', async () => {
    let resolveRead!: (value: boolean) => void;
    const fake = fakeSource('ios', false);
    fake.isBoldTextEnabled.mockImplementation(() => new Promise<boolean>((resolve) => (resolveRead = resolve)));
    const store = createBoldTextStore(fake.source);
    store.subscribe(() => {});
    fake.emit(true);
    resolveRead(false);
    await flush();
    expect(store.getSnapshot()).toBe(true);
  });
});
