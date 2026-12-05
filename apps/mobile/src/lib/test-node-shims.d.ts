// The mobile app has no @types/node. The source-scan test (weeklyRing.source.test.ts) reads files in Vitest's node environment; these declare the
// calls they use (Story 31.4's engagementGate.test.ts also walks the source tree with statSync and join), and nothing the app bundles imports them.
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
  /** Story 34.2: the bytes of a binary file (launchOverlay.test.ts reads a PNG header). */
  export function readFileSync(path: string): {
    subarray(start: number, end: number): { toString(encoding: 'hex' | 'latin1'): string };
    readUInt32BE(offset: number): number;
  };
  export function readdirSync(path: string): string[];
  export function existsSync(path: string): boolean;
  export function statSync(path: string): { isDirectory(): boolean };
}
declare module 'node:zlib' {
  /** ladderGaps.source.test.ts reads the first pixel of the splash PNG. */
  export function inflateSync(data: Uint8Array): Uint8Array;
}
declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string;
}
declare module 'node:path' {
  export function join(...parts: string[]): string;
}
declare module 'node:child_process' {
  /** Story 35.8: epic35Screens.source.test.ts asks git whether the frozen goal logic files differ from HEAD (`git diff --quiet`, exit status 0 when identical). */
  export function spawnSync(command: string, args: string[], options: { cwd: string }): { status: number | null };
}
declare module 'node:module' {
  /** Epic 38 review: hexAndDeadCode.source.test.ts loads metro.config.js as Metro does and reads a JSON file of an installed package. */
  export function createRequire(from: string): (id: string) => unknown;
}
