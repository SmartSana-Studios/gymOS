import type { TFunction } from "i18next";

import { MonthColumnChart } from "@/components/MonthColumnChart";
import type { GymMonth, MonthlyUsage } from "@/services/metrics";

type Month = GymMonth & Partial<MonthlyUsage>;

interface Series {
  id: string;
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

/** Story 39.3: money per currency and cities, month by month, plus the time to first check-in. `months` arrive oldest first.
 * With `singleGym` (Story 39.4) only the money is shown, in one gym's words. */
export function MoneyReachSection({
  months,
  locale,
  t,
  singleGym = false,
}: {
  months: Month[];
  locale: string;
  t: TFunction;
  singleGym?: boolean;
}) {
  // Nothing computed yet: the usage section above already says so.
  if (months.length === 0) return null;

  const exact = new Intl.NumberFormat(locale);
  // Columns are narrow: large amounts are shortened there and written in full in the table.
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const short = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const noData = t("metrics.usage.noData");
  const inProgress = t("metrics.usage.inProgress");
  const asOf = months[0].computedAt
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" }).format(
        new Date(months[0].computedAt),
      )
    : null;

  const money = (
    key: string,
    currency: string | undefined,
    value: (m: Month, currency: string) => number | undefined,
  ): Series => {
    const name = t(`metrics.${singleGym ? "gym" : "money"}.figures.${key}`);
    return {
      id: `${key}-${currency ?? ""}`,
      title: currency ? `${name} (${currency})` : name,
      currency,
      value: (m) => (currency ? (value(m, currency) ?? null) : null),
    };
  };
  const count = (key: "activeCities" | "gymsWithoutCity"): Series => ({
    id: key,
    title: t(`metrics.money.figures.${key}`),
    value: (m) => m[key] ?? null,
  });

  const series: Series[] = [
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

  const { medianDaysToFirstVisit = null, gymsWithoutVisit = null } = months[0];

  return (
    <section aria-labelledby="money-reach-title" className="space-y-4">
      <div className="space-y-1">
        <h2 id="money-reach-title" className="text-lg font-semibold">
          {t(singleGym ? "metrics.gym.moneyTitle" : "metrics.money.title")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t(singleGym ? "metrics.gym.moneyExplanation" : "metrics.money.explanation")}
        </p>
        {asOf && <p className="text-sm text-muted-foreground">{t("metrics.usage.asOf", { time: asOf })}</p>}
      </div>

      {!singleGym && (
        <>
          <p className="text-sm text-muted-foreground">{t("metrics.money.summaryNote")}</p>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                ["medianDays", medianDaysToFirstVisit],
                ["gymsWithoutVisit", gymsWithoutVisit],
              ] as const
            ).map(([key, value]) => (
              <div key={key} className="rounded-md border bg-card p-4">
                <dt className="text-sm text-muted-foreground">{t(`metrics.money.${key}`)}</dt>
                <dd className="text-2xl font-semibold">{value === null ? noData : exact.format(value)}</dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        {series.map((s) => (
          <MonthColumnChart
            key={s.id}
            title={s.title}
            noDataLabel={noData}
            inProgressLabel={inProgress}
            columns={months.map((m) => {
              const value = s.value(m);
              const date = new Date(`${m.month}T00:00:00Z`);
              return {
                key: m.month,
                label: short.format(date),
                fullLabel: long.format(date),
                value,
                valueText: value === null ? "" : (s.currency ? compact : exact).format(value),
                valueDescription: value === null || !s.currency ? undefined : `${s.currency} ${compact.format(value)}`,
                inProgress: m.inProgress,
              };
            })}
          />
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="p-2 font-medium">{t("metrics.usage.month")}</th>
              {series.map((s) => (
                <th key={s.id} scope="col" className="p-2 text-right font-medium">
                  {s.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...months].reverse().map((m) => (
              <tr key={m.month} className="border-b last:border-0">
                <th scope="row" className="whitespace-nowrap p-2 text-left font-normal">
                  {long.format(new Date(`${m.month}T00:00:00Z`))}
                  {m.inProgress && <span className="block text-xs text-muted-foreground">{inProgress}</span>}
                </th>
                {series.map((s) => {
                  const value = s.value(m);
                  return (
                    <td key={s.id} className="whitespace-nowrap p-2 text-right tabular-nums">
                      {value === null ? (
                        <span className="text-muted-foreground">{noData}</span>
                      ) : (
                        `${s.currency ? `${s.currency} ` : ""}${exact.format(value)}`
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
