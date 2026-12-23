import type { TFunction } from "i18next";

import { MonthColumnChart } from "@/components/MonthColumnChart";
import type { RevenueMonth } from "@/services/insights";

/** Story 40.3: revenue by month. Per currency (never added together): this month against the same days of last month,
 * one chart per series (oldest to newest), then the values (newest first). */
export function RevenueSection({ rows, locale, t }: { rows: RevenueMonth[]; locale: string; t: TFunction }) {
  const currencies = [...new Set(rows.map((r) => r.currency))].sort();

  // The note is about the guest-sessions line: the card always says XAF, so only for XAF alone, and
  // only worth saying when there is a guest-sessions figure.
  const sessionsThisMonth = rows.find((r) => r.inProgress)?.sessions;
  const showCardNote = currencies.length === 1 && currencies[0] === "XAF" && Boolean(sessionsThisMonth);

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("insights.revenue.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("insights.revenue.explanation")}</p>
        {showCardNote && <p className="text-sm text-muted-foreground">{t("insights.revenue.cardNote")}</p>}
      </div>

      {currencies.map((currency) => (
        <CurrencyRevenue
          key={currency}
          currency={currency}
          months={rows.filter((r) => r.currency === currency)}
          locale={locale}
          t={t}
        />
      ))}
    </section>
  );
}

function CurrencyRevenue({
  currency,
  months,
  locale,
  t,
}: {
  currency: string;
  months: RevenueMonth[];
  locale: string;
  t: TFunction;
}) {
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  // Twelve columns leave no room for full amounts; the tooltip, screen readers and the table have them.
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" });
  // Months and days are plain dates: format in UTC so no server zone can move them.
  const short = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  const date = (value: string) => new Date(`${value}T00:00:00Z`);
  const money = (n: number) => `${currency} ${whole.format(n)}`;
  const noData = t("insights.noData");
  const running = t("insights.revenue.running");

  // The three parts share one scale, so their columns compare.
  const partMax = Math.max(0, ...months.flatMap((m) => [m.memberships ?? 0, m.registrationFees ?? 0, m.sessions ?? 0]));
  const charts = [
    { key: "revenue", max: undefined },
    { key: "memberships", max: partMax },
    { key: "registrationFees", max: partMax },
    { key: "sessions", max: partMax },
    { key: "refunds", max: undefined },
    { key: "perPayingMember", max: undefined },
  ] as const;

  const columns = ["memberships", "registrationFees", "sessions", "revenue", "refunds", "net"] as const;

  const cell = (n: number | null, format: (n: number) => string) =>
    n === null ? <span className="text-muted-foreground">{noData}</span> : format(n);

  const current = months.find((m) => m.inProgress);

  return (
    <div className="space-y-4">
      {current && current.net !== null && current.toDay && current.previousToDay && (
        <Comparison
          net={current.net}
          previousNet={current.previousNet}
          range={day.formatRange(date(current.month), date(current.toDay))}
          previousRange={day.formatRange(date(`${current.previousToDay.slice(0, 7)}-01`), date(current.previousToDay))}
          money={money}
          percent={percent}
          t={t}
        />
      )}

      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        {charts.map((chart) => (
          <MonthColumnChart
            key={chart.key}
            title={`${t(`insights.revenue.${chart.key}`)} (${currency})`}
            noDataLabel={noData}
            inProgressLabel={running}
            max={chart.max}
            columns={months.map((m) => {
              const figure = m[chart.key];
              return {
                key: m.month,
                label: short.format(date(m.month)),
                fullLabel: long.format(date(m.month)),
                value: figure,
                valueText: figure === null ? "" : compact.format(figure),
                valueDescription: figure === null ? undefined : money(figure),
                inProgress: figure !== null && m.inProgress,
              };
            })}
          />
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-sm" aria-label={`${t("insights.revenue.title")} (${currency})`}>
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="p-3 font-medium">{t("insights.revenue.month")}</th>
              {[...columns, "payingMembers", "perPayingMember"].map((key) => (
                <th key={key} scope="col" className="p-3 text-right font-medium">{t(`insights.revenue.${key}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...months].reverse().map((m) => (
              <tr key={m.month} className="border-b last:border-0">
                <th scope="row" className="whitespace-nowrap p-3 text-left font-normal">
                  {long.format(date(m.month))}
                  {m.inProgress && <span className="block text-xs text-muted-foreground">{running}</span>}
                </th>
                {columns.map((key) => (
                  <td key={key} className="whitespace-nowrap p-3 text-right tabular-nums">{cell(m[key], money)}</td>
                ))}
                <td className="whitespace-nowrap p-3 text-right tabular-nums">
                  {cell(m.payingMembers, (n) => whole.format(n))}
                </td>
                <td className="whitespace-nowrap p-3 text-right tabular-nums">{cell(m.perPayingMember, money)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** This month so far against the same days of last month, net of refunds. */
function Comparison({
  net,
  previousNet,
  range,
  previousRange,
  money,
  percent,
  t,
}: {
  net: number;
  previousNet: number | null;
  range: string;
  previousRange: string;
  money: (n: number) => string;
  percent: Intl.NumberFormat;
  t: TFunction;
}) {
  const difference = previousNet === null ? null : net - previousNet;
  const trend = difference === null ? null : difference > 0 ? "up" : difference < 0 ? "down" : "same";

  return (
    <div className="rounded-md border bg-card p-4">
      <h3 className="text-sm font-medium">{t("insights.revenue.comparison")}</h3>
      <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
        <div>
          <dt className="text-xs text-muted-foreground">{range}</dt>
          <dd className="text-xl font-semibold">{money(net)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">{previousRange}</dt>
          <dd className="text-xl font-semibold">
            {previousNet === null ? t("insights.noData") : money(previousNet)}
          </dd>
        </div>
      </dl>
      {difference !== null && (
        <p className="mt-2 text-sm">
          {t(`insights.revenue.${trend}`, { amount: money(Math.abs(difference)) })}
          {/* A percentage of zero or of a negative month would mislead. */}
          {previousNet !== null &&
            previousNet > 0 &&
            Math.round((Math.abs(difference) / previousNet) * 100) > 0 &&
            ` (${percent.format(difference / previousNet)})`}
        </p>
      )}
    </div>
  );
}
