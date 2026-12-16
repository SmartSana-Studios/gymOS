/**
 * 0197: the audit action types added for stale Tara subscription requests have a label
 * that resolves to real copy in both locales (not the raw key and not blank).
 */
import { describe, expect, it } from "vitest";

import en from "@/locales/en.json";
import fr from "@/locales/fr.json";
import { AUDIT_ACTION_TYPE_LABEL_KEY } from "./auditLabels";

const ACTION_TYPES = [
  "subscription_attempt_expired",
  "subscription_attempt_cancelled",
  "session_attempt_cancelled",
  "subscription_late_payment",
];

function resolve(locale: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], locale);
}

describe("audit labels for the stale Tara request action types", () => {
  for (const actionType of ACTION_TYPES) {
    it(`${actionType} has a label key that resolves in en and fr`, () => {
      const key = AUDIT_ACTION_TYPE_LABEL_KEY[actionType];
      expect(key, `no label key for ${actionType}`).toBeTruthy();

      const enLabel = resolve(en, key);
      const frLabel = resolve(fr, key);
      expect(typeof enLabel).toBe("string");
      expect((enLabel as string).trim()).not.toBe("");
      expect(typeof frLabel).toBe("string");
      expect((frLabel as string).trim()).not.toBe("");
      expect(frLabel).not.toBe(enLabel);
    });
  }
});
