/** The product version for the version label (Story 33.3): the first two segments of the root package.json `version`
 * ("1.9.0" -> "1.9"), the one place every GymOS app reads. Evaluated at build time by next.config.ts, which runs with the
 * app directory as the working directory, so the root file is two levels up. Returns "" when the file or the version cannot
 * be read, so the label simply does not appear. Dependency-free so next.config.ts can import it by relative path. */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export function shortVersion(full: string | null | undefined): string {
  const match = /^(\d+)\.(\d+)(?:[.+-].*)?$/.exec((full ?? "").trim());
  return match ? `${match[1]}.${match[2]}` : "";
}

export function appVersion(appDir: string = process.cwd()): string {
  try {
    const root = JSON.parse(readFileSync(join(appDir, "..", "..", "package.json"), "utf8")) as { version?: unknown };
    return typeof root.version === "string" ? shortVersion(root.version) : "";
  } catch {
    return "";
  }
}
