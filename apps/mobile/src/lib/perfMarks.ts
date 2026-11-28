// Story 32.1: off-by-default timing marks for the performance baseline (NFR-032). Nothing happens in a normal build. With EXPO_PUBLIC_PERF_MARKS=1 in the
// environment of an EAS build, the first call per screen per process logs one line `PERF screen=<name> ms=<n>`, read with `adb logcat -s ReactNativeJS`
// (see perf/README.md). `ms` is performance.now(): milliseconds since the JS runtime started, not since the OS created the process.

const logged = new Set<string>();

export function perfMarkLine(name: string, ms: number): string {
  return `PERF screen=${name} ms=${Math.round(ms)}`;
}

/** Test-only: forget which marks were logged, as a fresh process would. */
export function resetPerfMarks(): void {
  logged.clear();
}

export function markScreenReady(name: string): void {
  // Read at call time and referenced literally, so Expo's build step can inline it and strip the branch.
  if (process.env.EXPO_PUBLIC_PERF_MARKS !== '1') return;
  if (logged.has(name)) return;
  logged.add(name);
  console.log(perfMarkLine(name, performance.now()));
}
