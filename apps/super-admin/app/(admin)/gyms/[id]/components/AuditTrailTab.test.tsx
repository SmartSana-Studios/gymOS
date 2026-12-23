import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createInstance } from "i18next";

import { RESOURCES } from "@/lib/i18n/get-server-translation";
import type { AuditTrailEntry } from "@/services/gyms";
import { AuditTrailTab } from "./AuditTrailTab";

const ENTRY = {
  id: "00000000-0000-4000-8000-0000000000a1",
  actionType: "gym_category_changed",
  actorId: "00000000-0000-4000-8000-0000000000b1",
  actorDisplayName: "Chidi",
  targetEntityId: null,
  metadata: { old_category: "gym", new_category: "yoga_studio" },
  createdAt: "2026-10-15T10:00:00Z",
} as unknown as AuditTrailEntry;

function renderTab(lng: "en" | "fr", entry: AuditTrailEntry = ENTRY) {
  const i18n = createInstance();
  i18n.use(initReactI18next).init({
    lng,
    resources: RESOURCES,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });
  return render(
    <I18nextProvider i18n={i18n}>
      <AuditTrailTab entries={[entry]} />
    </I18nextProvider>,
  );
}

describe("AuditTrailTab gym_category_changed label", () => {
  it("renders the English label", () => {
    renderTab("en");
    expect(screen.getByText("Category changed")).toBeTruthy();
  });

  it("renders the French label", () => {
    renderTab("fr");
    expect(screen.getByText("Catégorie modifiée")).toBeTruthy();
  });
});

describe("AuditTrailTab gym_metrics_exclusion_changed", () => {
  it.each([
    ["en", true, "Platform statistics setting changed", "Left out"],
    ["en", false, "Platform statistics setting changed", "Counted"],
    ["fr", true, "Réglage des statistiques de la plateforme modifié", "Exclue"],
    ["fr", false, "Réglage des statistiques de la plateforme modifié", "Comptée"],
  ] as const)("%s, new_excluded %s: label and direction", (lng, excluded, label, direction) => {
    renderTab(lng, {
      ...ENTRY,
      actionType: "gym_metrics_exclusion_changed",
      metadata: { old_excluded: !excluded, new_excluded: excluded },
    } as AuditTrailEntry);
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText(direction)).toBeTruthy();
  });
});

describe("AuditTrailTab real person (Story 23.8)", () => {
  function renderWith(realActors: Record<string, { subjectId: string; realUserId: string; name: string | null; email: string | null; recordedAt: string }>) {
    const i18n = createInstance();
    i18n.use(initReactI18next).init({ lng: "en", resources: RESOURCES, interpolation: { escapeValue: false }, react: { useSuspense: false } });
    return render(
      <I18nextProvider i18n={i18n}>
        <AuditTrailTab entries={[{ ...ENTRY, actorDisplayName: "GymOS Support" } as AuditTrailEntry]} realActors={realActors} />
      </I18nextProvider>,
    );
  }

  it("shows the real person under a GymOS Support entry", () => {
    renderWith({ [ENTRY.id]: { subjectId: ENTRY.id, realUserId: "u-1", name: "Zed Realperson", email: "zed@gymosapps.com", recordedAt: "2026-10-21T10:00:00Z" } });
    expect(screen.getByText("Real person: Zed Realperson (zed@gymosapps.com)")).toBeTruthy();
  });

  it("shows nothing extra when no identity was returned", () => {
    renderWith({});
    expect(screen.queryByText(/Real person/)).toBeNull();
  });
});

describe("AuditTrailTab table", () => {
  it("shows the entries as a table with Date, Action, Details and By columns, the tier change spelled out", () => {
    const i18n = createInstance();
    i18n.use(initReactI18next).init({ lng: "en", resources: RESOURCES, interpolation: { escapeValue: false }, react: { useSuspense: false } });
    const tierEntry = {
      ...ENTRY,
      id: "00000000-0000-4000-8000-0000000000a2",
      actionType: "gym_tier_changed",
      metadata: { previous_tier_name: "Starter", previous_tier_monthly_price: 5000, new_tier_name: "Unlimited", new_tier_monthly_price: 15000 },
    } as unknown as AuditTrailEntry;
    render(
      <I18nextProvider i18n={i18n}>
        <AuditTrailTab entries={[tierEntry, ENTRY]} />
      </I18nextProvider>,
    );
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Date", "Action", "Details", "By"]);
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByText(/Starter \(XAF 5,000\/month\) → Unlimited \(XAF 15,000\/month\)/)).toBeTruthy();
  });
});
