import { beforeAll, describe, expect, it } from "vitest";
import type { TFunction } from "i18next";

import { getServerTranslation } from "@/lib/i18n/get-server-translation";
import type { MonthlyUsage } from "@/services/metrics";
import { buildMetricsWorkbook } from "./xlsx";

let fr: TFunction;
beforeAll(async () => {
  fr = (await getServerTranslation("fr")).t;
});

const month = (m: string, over: Partial<MonthlyUsage> = {}): MonthlyUsage => ({
  month: m,
  inProgress: false,
  weeklyTrainingMembers: null,
  activeGyms: null,
  visitsPerActiveMember: null,
  membersAdded: null,
  staffAdded: null,
  memberRetention: null,
  gymRetention: null,
  subscriptionPayments: null,
  moneyRecorded: null,
  refunds: null,
  activeCities: null,
  gymsWithoutCity: null,
  medianDaysToFirstVisit: null,
  gymsWithoutVisit: null,
  computedAt: "2026-12-05T10:20:00Z",
  ...over,
});

describe("Excel export", () => {
  it("stores figures as numbers, rounded as on the page, with no-data cells empty, in French too", () => {
    const { filename, sheets } = buildMetricsWorkbook({
      months: [month("2026-11-01"), month("2026-12-01", { inProgress: true, weeklyTrainingMembers: 79.46, membersAdded: 0, memberRetention: 2 / 3 })],
      excludedGyms: 1,
      exportedAt: new Date("2026-12-22T23:30:00Z"),
      locale: "fr",
      t: fr,
    });
    expect(filename).toBe("gymos-platform-metrics-2026-12-23.xlsx");
    const [data, notes] = sheets;
    const titles = data.data[0].map((cell) => cell?.value);
    const value = (row: number, key: string) => data.data[row][titles.indexOf(fr(`metrics.usage.figures.${key}`) + (key === "memberRetention" ? " (%)" : ""))];
    expect(data.data[1][0]).toEqual({ value: "2026-12 (En cours)", type: String });
    expect(value(1, "weeklyTrainingMembers")).toEqual({ value: 79.5, type: Number });
    expect(value(1, "membersAdded")).toEqual({ value: 0, type: Number });
    expect(value(1, "memberRetention")).toEqual({ value: 67, type: Number });
    expect(value(2, "weeklyTrainingMembers")).toBeNull();
    expect(data.data[2][0]?.value).toBe("2026-11");
    expect(notes.data.length).toBeGreaterThan(5);
  });
});
