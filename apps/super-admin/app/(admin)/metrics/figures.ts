// What the monthly figures are, shared by the page sections and the CSV export (Story 39.5) so they cannot drift apart.
// A plain module: server and client files both import it.
import type { TFunction } from "i18next";

import type { GymMonth, MonthlyUsage } from "@/services/metrics";

export type Month = GymMonth & Partial<MonthlyUsage>;

type FigureKey = keyof Pick<
  MonthlyUsage,
  | "weeklyTrainingMembers"
  | "activeGyms"
  | "visitsPerActiveMember"
  | "membersAdded"
  | "staffAdded"
  | "memberRetention"
  | "gymRetention"
>;

export const FIGURES: { key: FigureKey; kind: "count" | "average" | "share" }[] = [
  { key: "weeklyTrainingMembers", kind: "average" },
  { key: "activeGyms", kind: "average" },
  { key: "visitsPerActiveMember", kind: "average" },
  { key: "membersAdded", kind: "count" },
  { key: "staffAdded", kind: "count" },
  { key: "memberRetention", kind: "share" },
  { key: "gymRetention", kind: "share" },
];

export interface Series {
  id: string;
  /** The figure's key, without the currency. */
  key: string;
  title: string;
  /** Set on money series: every amount names its currency. */
  currency?: string;
  value: (month: Month) => number | null;
}

/** The currencies a money figure has, across the months. None at all gives one unnamed series that reads "no data",
 * so no currency is invented. */
function currencies(months: Month[], figure: (m: Month) => object | null): (string | undefined)[] {
  const found = [...new Set(months.flatMap((m) => Object.keys(figure(m) ?? {})))].sort();
  return found.length > 0 ? found : [undefined];
}

/** Money per currency, then (platform only) cities. With `singleGym` the money is named in one gym's words. */
export function moneyReachSeries(months: Month[], t: TFunction, singleGym = false): Series[] {
  const money = (
    key: string,
    currency: string | undefined,
    value: (m: Month, currency: string) => number | undefined,
  ): Series => {
    const name = t(`metrics.${singleGym ? "gym" : "money"}.figures.${key}`);
    return {
      id: `${key}-${currency ?? ""}`,
      key,
      title: currency ? `${name} (${currency})` : name,
      currency,
      value: (m) => (currency ? (value(m, currency) ?? null) : null),
    };
  };
  const count = (key: "activeCities" | "gymsWithoutCity"): Series => ({
    id: key,
    key,
    title: t(`metrics.money.figures.${key}`),
    value: (m) => m[key] ?? null,
  });

  return [
    ...currencies(months, (m) => m.subscriptionPayments).map((c) =>
      money("subscriptionPayments", c, (m, cur) => m.subscriptionPayments?.[cur]),
    ),
    ...currencies(months, (m) => m.moneyRecorded).flatMap((c) =>
      (["cash", "mobileMoney", "bankTransfer"] as const).map((method) =>
        money(method, c, (m, cur) => m.moneyRecorded?.[cur]?.[method]),
      ),
    ),
    ...currencies(months, (m) => m.refunds).map((c) => money("refunds", c, (m, cur) => m.refunds?.[cur])),
    ...(singleGym ? [] : [count("activeCities"), count("gymsWithoutCity")]),
  ];
}
