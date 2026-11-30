import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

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
    expect(appVersion(appDir)).toBe("1.9");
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
