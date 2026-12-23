import { describe, expect, it } from "vitest";

import en from "@/locales/en.json";
import fr from "@/locales/fr.json";

function placeholders(node: object, prefix = "insights"): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(node).flatMap(([key, value]) =>
      typeof value === "string"
        ? [[`${prefix}.${key}`, [...new Set(value.match(/{{[^}]*}}/g))].sort()]]
        : Object.entries(placeholders(value as object, `${prefix}.${key}`)),
    ),
  );
}

describe("insights translations", () => {
  it("fill the same placeholders in English and French", () => {
    expect(placeholders(fr.insights)).toEqual(placeholders(en.insights));
  });
});
