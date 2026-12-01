import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { markScreenReady, perfMarkLine, resetPerfMarks } from './perfMarks';

// Story 32.1: the marks do nothing without the flag, log once per name with it, and use one fixed line format.

describe('markScreenReady', () => {
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    resetPerfMarks();
    log = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    log.mockRestore();
  });

  it('logs nothing when the flag is unset', () => {
    vi.stubEnv('EXPO_PUBLIC_PERF_MARKS', '');
    markScreenReady('home');
    markScreenReady('checkIn');
    expect(log).not.toHaveBeenCalled();
  });

  it('logs nothing when the flag is anything but 1', () => {
    vi.stubEnv('EXPO_PUBLIC_PERF_MARKS', '0');
    markScreenReady('home');
    vi.stubEnv('EXPO_PUBLIC_PERF_MARKS', 'true');
    markScreenReady('home');
    expect(log).not.toHaveBeenCalled();
  });

  it('a call made without the flag does not use up the once-only slot', () => {
    vi.stubEnv('EXPO_PUBLIC_PERF_MARKS', '0');
    markScreenReady('home');
    vi.stubEnv('EXPO_PUBLIC_PERF_MARKS', '1');
    markScreenReady('home');
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('logs one line for the first call per screen and nothing for later calls', () => {
    vi.stubEnv('EXPO_PUBLIC_PERF_MARKS', '1');
    markScreenReady('home');
    markScreenReady('home');
    markScreenReady('home');
    expect(log).toHaveBeenCalledTimes(1);
    markScreenReady('checkIn');
    markScreenReady('checkIn');
    expect(log).toHaveBeenCalledTimes(2);
  });

  it('logs the line in the PERF screen=<name> ms=<n> format', () => {
    vi.stubEnv('EXPO_PUBLIC_PERF_MARKS', '1');
    markScreenReady('checkIn');
    const line = String(log.mock.calls[0]?.[0]);
    expect(line).toMatch(/^PERF screen=checkIn ms=\d+$/);
  });
});

describe('perfMarkLine', () => {
  it('rounds to whole milliseconds', () => {
    expect(perfMarkLine('home', 1234.56)).toBe('PERF screen=home ms=1235');
    expect(perfMarkLine('checkIn', 0.2)).toBe('PERF screen=checkIn ms=0');
  });
});

// Epic 32 review: Story 38.6 compares against the Home and Check In marks. If a later rewrite of either screen drops the call, every test stays green and the
// preview build logs nothing; the owner would find out when taking the final measurement.
describe('the two screens the baseline measures call markScreenReady', () => {
  const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

  it('Home marks home, once it has loaded', () => {
    // Story 34.3: the call moved with the loading into Home's data hook.
    const home = read('hooks/use-home-data.ts');
    expect(home).toContain("markScreenReady('home')");
    expect(home).toMatch(/import \{ markScreenReady \} from '@\/lib\/perfMarks';/);
  });

  it('Check In marks checkIn, once the camera is ready', () => {
    const checkin = read('hooks/use-checkin-scanner.ts');
    expect(checkin).toContain("markScreenReady('checkIn')");
    expect(checkin).toMatch(/import \{ markScreenReady \} from '@\/lib\/perfMarks';/);
  });
});
