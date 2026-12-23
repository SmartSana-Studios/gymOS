import type { TFunction } from "i18next";
import Link from "next/link";

import type { BusyTimes, BusyWeeks } from "@/services/insights";

const CHOICES: readonly BusyWeeks[] = [4, 12];
// One hue, light to dark (brighter in the dark theme). The text stays in the foreground ink on every step.
const STEPS = ["", "bg-chart-2/15", "bg-chart-2/30", "bg-chart-2/45", "bg-chart-2/60"];
const DAYS = [1, 2, 3, 4, 5, 6, 7];

/**
 * Story 40.4: average check-ins by weekday (columns, so the seven fit a phone) and hour (rows). Every cell shows its
 * number; the shade only repeats it.
 */
export function BusyTimesSection({
  data,
  asked,
  params,
  locale,
  t,
}: {
  /** Null when it could not be read. */
  data: BusyTimes | null;
  asked: BusyWeeks;
  /** The page's other choices, kept by the 4 / 12 weeks links. */
  params: Record<string, string>;
  locale: string;
  t: TFunction;
}) {
  const href = (weeks: BusyWeeks) => `/insights?${new URLSearchParams({ ...params, weeks: String(weeks) })}`;

  return (
    <section className="space-y-4" aria-labelledby="busy-times-title">
      <div className="space-y-1">
        <h2 id="busy-times-title" className="text-lg font-semibold">{t("insights.busy.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("insights.busy.explanation")}</p>
      </div>

      <nav aria-label={t("insights.busy.period")} className="flex gap-2">
        {CHOICES.map((weeks) => (
          <Link
            key={weeks}
            href={href(weeks)}
            scroll={false}
            aria-current={weeks === asked ? "true" : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${
              weeks === asked ? "bg-primary text-primary-foreground" : "bg-card"
            }`}
          >
            {t("insights.busy.lastWeeks", { weeks })}
          </Link>
        ))}
      </nav>

      {data ? (
        <Grid data={data} asked={asked} locale={locale} t={t} />
      ) : (
        <p className="text-sm text-destructive">{t("insights.busy.unavailable")}</p>
      )}
    </section>
  );
}

function Grid({ data, asked, locale, t }: { data: BusyTimes; asked: BusyWeeks; locale: string; t: TFunction }) {
  // Plain dates: format in UTC so no server zone can move them.
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const longDay = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  const shortDay = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  // 2024-01-01 is a Monday.
  const weekday = (day: number) => new Date(Date.UTC(2024, 0, day));
  const day = (value: string) => date.format(new Date(`${value}T00:00:00Z`));

  const summary = data.from && data.to && (
    <p className="text-sm text-muted-foreground">
      {t("insights.busy.window", { count: data.weeks, from: day(data.from), to: day(data.to) })}
      {data.weeks < asked && ` ${t("insights.busy.shortened")}`}
    </p>
  );

  if (data.cells.length === 0) {
    return (
      <div className="space-y-2">
        {summary}
        <div className="rounded-md border bg-card p-4 text-sm text-muted-foreground">
          <p>{t("insights.noData")}</p>
          {data.weeks === 0 && <p>{t("insights.busy.noFinishedWeek")}</p>}
        </div>
      </div>
    );
  }

  const averages = new Map(data.cells.map((c) => [`${c.day}-${c.hour}`, c.average]));
  const top = Math.max(...data.cells.map((c) => c.average));
  const first = Math.min(...data.cells.map((c) => c.hour));
  const last = Math.max(...data.cells.map((c) => c.hour));
  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i);

  return (
    <div className="space-y-2">
      {summary}
      <p className="text-sm text-muted-foreground">{t("insights.busy.shading")}</p>
      {/* relative: keeps the absolutely placed sr-only texts inside the box, so they cannot widen the page. */}
      <div className="relative max-w-3xl overflow-x-auto rounded-md border bg-card">
        <table className="w-full text-xs sm:text-sm" aria-label={t("insights.busy.title")}>
          <thead>
            <tr className="border-b text-muted-foreground">
              <th scope="col" className="w-12 p-1 text-left font-medium sm:w-16 sm:p-2">
                <span className="sr-only">{t("insights.busy.hour")}</span>
              </th>
              {DAYS.map((d) => (
                <th key={d} scope="col" className="p-1 text-center font-medium sm:p-2">
                  <span aria-hidden>{shortDay.format(weekday(d))}</span>
                  <span className="sr-only">{longDay.format(weekday(d))}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hours.map((hour) => {
              const time = `${String(hour).padStart(2, "0")}:00`;
              return (
                <tr key={hour}>
                  <th scope="row" className="p-1 text-left font-normal tabular-nums text-muted-foreground sm:p-2">
                    {time}
                  </th>
                  {DAYS.map((d) => {
                    const average = averages.get(`${d}-${hour}`) ?? 0;
                    const step = average > 0 ? Math.ceil((average / top) * (STEPS.length - 1)) : 0;
                    return (
                      // The border in the surface colour is the gap between fills.
                      <td
                        key={d}
                        data-step={step}
                        className={`border-2 border-card px-0 py-2 text-center tabular-nums text-foreground ${STEPS[step]}`}
                      >
                        <span className="sr-only">{`${longDay.format(weekday(d))} ${time}: `}</span>
                        {number.format(average)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
