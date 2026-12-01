import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { screenStateOf, type ScreenStateInput } from './screenState';

// Story 32.10 AC 5 (UX-DR140, UX-DR143, UX-DR144): the screen-state rule, one case per sentence of the story.

const base: ScreenStateInput = { loading: false, hasLoadedOnce: false, hasData: false, error: false };
const state = (patch: Partial<ScreenStateInput>) => screenStateOf({ ...base, ...patch }).state;

describe('screenStateOf', () => {
  it('the first load is the skeleton', () => {
    expect(state({ loading: true })).toBe('skeleton');
  });

  it('later loads keep the content', () => {
    expect(state({ loading: true, hasLoadedOnce: true, hasData: true })).toBe('content');
  });

  // Story 34.6, Epic 32 closure item 1: a reload of a list that is empty is the empty state, not nothing (it used to return 'content' with no content).
  it('a reload of an empty list keeps the empty state', () => {
    expect(state({ loading: true, hasLoadedOnce: true, hasData: false })).toBe('empty');
  });

  it('data already in hand is shown, not a skeleton, even before a load completes', () => {
    expect(state({ loading: true, hasData: true })).toBe('content');
  });

  it('an error with nothing to show is the error face', () => {
    expect(state({ error: true })).toBe('error');
  });

  it('an error after a first load keeps the content, or the empty state when there was none', () => {
    expect(state({ error: true, hasLoadedOnce: true, hasData: true })).toBe('content');
    expect(state({ error: true, hasLoadedOnce: true })).toBe('empty');
  });

  // Story 34.6, Epic 32 closure item 1: the failed refresh is signalled, not silent.
  it('a failed refresh after a first load is signalled, and only then', () => {
    const refreshFailed = (patch: Partial<ScreenStateInput>) => screenStateOf({ ...base, ...patch }).refreshFailed;
    expect(refreshFailed({ error: true, hasLoadedOnce: true, hasData: true })).toBe(true);
    expect(refreshFailed({ error: true, hasLoadedOnce: true })).toBe(true);
    expect(refreshFailed({ error: true, hasData: true })).toBe(true);
    // Nothing to keep: the error face itself says it. Trust-critical: the error face stays. No error: nothing to signal.
    expect(refreshFailed({ error: true })).toBe(false);
    expect(refreshFailed({ error: true, hasLoadedOnce: true, hasData: true, trustCritical: true })).toBe(false);
    expect(refreshFailed({ hasLoadedOnce: true, hasData: true })).toBe(false);
    expect(refreshFailed({ loading: true, hasLoadedOnce: true, hasData: true })).toBe(false);
  });

  // Story 34.6, Epic 32 closure item 1: without this the loading flag swaps the error face for the skeleton and the face's retry spinner can never show.
  it('a retry from the error face keeps the face up so its spinner is reachable', () => {
    expect(state({ loading: true, error: false, retrying: true })).toBe('error');
    expect(state({ loading: true, hasLoadedOnce: true, hasData: true, retrying: true })).toBe('error');
    expect(state({ loading: true, retrying: false })).toBe('skeleton');
    expect(state({ hasLoadedOnce: true, hasData: true, retrying: true })).toBe('error');
  });

  it('a trust-critical read keeps showing the error after a first load', () => {
    expect(state({ error: true, hasLoadedOnce: true, hasData: true, trustCritical: true })).toBe('error');
    expect(state({ error: true, hasLoadedOnce: true, hasData: true, trustCritical: true, loading: true })).toBe('error');
  });

  it('trust-critical changes nothing when there is no error', () => {
    expect(state({ hasLoadedOnce: true, hasData: true, trustCritical: true })).toBe('content');
  });

  it('retrying a failed first load shows the skeleton again, then the result', () => {
    expect(state({ loading: true, error: true })).toBe('skeleton');
  });

  it('no data and no error is empty', () => {
    expect(state({ hasLoadedOnce: true })).toBe('empty');
    expect(state({})).toBe('empty');
  });

  it('loaded data is content', () => {
    expect(state({ hasLoadedOnce: true, hasData: true })).toBe('content');
  });

  it('offline adds the banner flag and never replaces the content', () => {
    for (const patch of [
      { loading: true },
      { hasLoadedOnce: true, hasData: true },
      { error: true },
      { hasLoadedOnce: true },
      { error: true, hasLoadedOnce: true, hasData: true, trustCritical: true },
      { loading: true, error: true, retrying: true },
    ] satisfies Partial<ScreenStateInput>[]) {
      const online = screenStateOf({ ...base, ...patch });
      const offline = screenStateOf({ ...base, ...patch, offline: true });
      expect(offline.state, JSON.stringify(patch)).toBe(online.state);
      expect(offline.banner).toBe(true);
      expect(online.banner).toBe(false);
    }
  });

  it('takes no global offline input: it imports nothing and reads no connectivity source', () => {
    const source = readFileSync(fileURLToPath(new URL('./screenState.ts', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(source).not.toMatch(/^import /m);
    expect(source).not.toMatch(/NetInfo|isConnected|useOffline|offline-sync/);
  });
});
