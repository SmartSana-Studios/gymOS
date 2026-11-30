import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";

import { appVersion, shortVersion } from "./app-version";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("shortVersion", () => {
  it.each([
    ["1.9.0", "1.9"],
    ["1.9", "1.9"],
    ["10.12.3", "10.12"],
    ["", ""],
    ["abc", ""],
    ["1", ""],
    [undefined, ""],
  ])("%s -> %s", (input, expected) => {
    expect(shortVersion(input)).toBe(expected);
  });
});

describe("appVersion", () => {
  it("reads the root package.json version, shortened", () => {
    const root = JSON.parse(readFileSync(join(appDir, "..", "..", "package.json"), "utf8")) as { version: string };
    expect(appVersion(appDir)).toBe(shortVersion(root.version));
    expect(appVersion(appDir)).not.toBe("");
  });

  it("with no argument it reads from the working directory: the app directory when a build runs, so the root file is two levels up", () => {
    const root = JSON.parse(readFileSync(join(appDir, "..", "..", "package.json"), "utf8")) as { version: string };
    const inApp = vi.spyOn(process, "cwd").mockReturnValue(appDir);
    try {
      expect(appVersion()).toBe(shortVersion(root.version));
    } finally {
      inApp.mockRestore();
    }
    // Run from the repo root (a build that does not start in the app directory) the file is not found and the label is silently absent: the failure this proves.
    const atRoot = vi.spyOn(process, "cwd").mockReturnValue(join(appDir, "..", ".."));
    try {
      expect(appVersion()).toBe("");
    } finally {
      atRoot.mockRestore();
    }
  });

  it("is empty when the root file cannot be read", () => {
    expect(appVersion(join(appDir, "no-such-dir", "deeper"))).toBe("");
  });

  it("next.config.ts inlines it as NEXT_PUBLIC_APP_VERSION from lib/app-version", () => {
    const config = readFileSync(join(appDir, "next.config.ts"), "utf8");
    expect(config).toContain('from "./lib/app-version"');
    expect(config).toMatch(/NEXT_PUBLIC_APP_VERSION:\s*appVersion\(\)/);
  });
});
