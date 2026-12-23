/** Story 39.1: the audit action type a Super Admin's metrics switch writes on a gym has a label in both locales. */
import { describe, expect, it } from "vitest";

import en from "@/locales/en.json";
import fr from "@/locales/fr.json";
import { AUDIT_ACTION_TYPE_LABEL_KEY } from "./auditLabels";

function resolve(locale: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], locale);
}

describe("audit labels for Epic 39 action types", () => {
  it("gym_metrics_exclusion_changed has a label in en and fr", () => {
    const key = AUDIT_ACTION_TYPE_LABEL_KEY.gym_metrics_exclusion_changed;
    expect(resolve(en, key)).toBe("Platform statistics setting changed");
    expect(resolve(fr, key)).toBe("Réglage des statistiques de la plateforme modifié");
  });
});
