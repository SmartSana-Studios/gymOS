import type { TFunction } from "i18next";

import { MonthColumnChart } from "@/components/MonthColumnChart";
import type { RenewalMonth } from "@/services/insights";

/** Story 40.1: the renewal rate and the members lost, one chart each (oldest to newest), then the values (newest
 * first). A provisional month is drawn as an unfinished column. */
export function RenewalsSection({ months, locale, t }: { months: RenewalMonth[]; locale: string; t: TFunction }) {
  const count = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  // Months are plain dates: format in UTC so no server zone can move them.
  const short = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const date = (month: string) => new Date(`${month}T00:00:00Z`);
  const noData = t("insights.noData");
  const provisional = t("insights.provisional");

  const charts = [
    { key: "rate", title: t("insights.renewals.rate"), max: 1, format: percent },
    { key: "lost", title: t("insights.renewals.lost"), max: undefined, format: count },
  ] as const;

  const value = (n: number | null, format: Intl.NumberFormat) =>
    n === null ? <span className="whitespace-nowrap text-muted-foreground">{noData}</span> : format.format(n);

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("insights.renewals.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("insights.renewals.explanation")}</p>
        <p className="text-sm text-muted-foreground">{t("insights.renewals.provisionalExplanation")}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        {charts.map((chart) => (
          <MonthColumnChart
            key={chart.key}
            title={chart.title}
            noDataLabel={noData}
            inProgressLabel={provisional}
            max={chart.max}
            columns={months.map((m) => {
              const figure = m[chart.key];
              return {
                key: m.month,
                label: short.format(date(m.month)),
                fullLabel: long.format(date(m.month)),
                value: figure,
                valueText: figure === null ? "" : chart.format.format(figure),
                inProgress: figure !== null && m.provisional,
              };
            })}
          />
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm" aria-label={t("insights.renewals.title")}>
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="p-3 font-medium">{t("insights.renewals.month")}</th>
              <th scope="col" className="p-3 text-right font-medium">{t("insights.renewals.expired")}</th>
              <th scope="col" className="p-3 text-right font-medium">{t("insights.renewals.renewed")}</th>
              <th scope="col" className="p-3 text-right font-medium">{t("insights.renewals.rate")}</th>
              <th scope="col" className="p-3 text-right font-medium">{t("insights.renewals.lost")}</th>
            </tr>
          </thead>
          <tbody>
            {[...months].reverse().map((m) => (
              <tr key={m.month} className="border-b last:border-0">
                <th scope="row" className="whitespace-nowrap p-3 text-left font-normal">
                  {long.format(date(m.month))}
                  {m.provisional && <span className="block text-xs text-muted-foreground">{provisional}</span>}
                </th>
                <td className="p-3 text-right tabular-nums">{value(m.expired, count)}</td>
                <td className="p-3 text-right tabular-nums">{value(m.renewed, count)}</td>
                <td className="p-3 text-right tabular-nums">{value(m.rate, percent)}</td>
                <td className="p-3 text-right tabular-nums">{value(m.lost, count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
