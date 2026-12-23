import type { TFunction } from "i18next";

import { MonthColumnChart } from "@/components/MonthColumnChart";
import type { GymMonth, MonthlyUsage } from "@/services/metrics";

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

const FIGURES: { key: FigureKey; kind: "count" | "average" | "share" }[] = [
  { key: "weeklyTrainingMembers", kind: "average" },
  { key: "activeGyms", kind: "average" },
  { key: "visitsPerActiveMember", kind: "average" },
  { key: "membersAdded", kind: "count" },
  { key: "staffAdded", kind: "count" },
  { key: "memberRetention", kind: "share" },
  { key: "gymRetention", kind: "share" },
];

/** Story 39.2: one chart per figure (oldest to newest), then the values (newest first).
 * `months` arrive oldest first. With `singleGym` (Story 39.4) the platform-only figures and the stored-figures
 * time are left off: one gym's figures are computed live. */
export function MonthlyUsageSection({
  months,
  locale,
  t,
  singleGym = false,
}: {
  months: (GymMonth & Partial<MonthlyUsage>)[];
  locale: string;
  t: TFunction;
  singleGym?: boolean;
}) {
  const figures = singleGym ? FIGURES.filter(({ key }) => key !== "activeGyms" && key !== "gymRetention") : FIGURES;
  const formats = {
    count: new Intl.NumberFormat(locale),
    average: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
    share: new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }),
  };
  // Months are plain dates: format in UTC so no server zone can move them.
  const short = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const noData = t("metrics.usage.noData");
  const inProgress = t("metrics.usage.inProgress");
  // The platform's clock (Africa/Douala), which also decides the current month.
  const asOf = months[0]?.computedAt
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" }).format(
        new Date(months[0].computedAt),
      )
    : null;

  if (!singleGym && !asOf) {
    return (
      <section className="space-y-1">
        <h2 className="text-lg font-semibold">{t("metrics.usage.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("metrics.usage.notComputed")}</p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("metrics.usage.title")}</h2>
        <p className="text-sm text-muted-foreground">
          {t(singleGym ? "metrics.gym.usageExplanation" : "metrics.usage.explanation")}
        </p>
        {asOf && <p className="text-sm text-muted-foreground">{t("metrics.usage.asOf", { time: asOf })}</p>}
      </div>

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        {figures.map(({ key, kind }) => (
          <MonthColumnChart
            key={key}
            title={t(`metrics.usage.figures.${key}`)}
            noDataLabel={noData}
            inProgressLabel={inProgress}
            max={kind === "share" ? 1 : undefined}
            columns={months.map((m) => {
              const value = m[key] ?? null;
              const date = new Date(`${m.month}T00:00:00Z`);
              return {
                key: m.month,
                label: short.format(date),
                fullLabel: long.format(date),
                value,
                valueText: value === null ? "" : formats[kind].format(value),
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
              {figures.map(({ key }) => (
                <th key={key} scope="col" className="p-2 text-right font-medium">
                  {t(`metrics.usage.figures.${key}`)}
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
                {figures.map(({ key, kind }) => {
                  const value = m[key] ?? null;
                  return (
                    <td key={key} className="p-2 text-right tabular-nums">
                      {value === null ? (
                        <span className="whitespace-nowrap text-muted-foreground">{noData}</span>
                      ) : (
                        formats[kind].format(value)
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
