// Story 39.5: the 12 months on Platform Metrics as a CSV file for grant files and investor decks.
// Aggregates only: no gym name and no personal data ever reaches this builder.
import type { TFunction } from "i18next";

import type { MonthlyUsage } from "@/services/metrics";
import { FIGURES, moneyReachSeries } from "./figures";

/** A text cell. A leading =, +, -, @, tab or return would be read as a formula by a spreadsheet: a quote stops that. */
function textCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",;\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Numbers are plain digits, with a decimal comma in French and a point otherwise. Counts and money keep the decimals
 * the page's tables show, averages one and shares whole percentages, both as on the page. */
function numberFormats(french: boolean) {
  const format = (options: Intl.NumberFormatOptions = {}) =>
    new Intl.NumberFormat(french ? "fr-FR" : "en-US", { useGrouping: false, ...options });
  return {
    plain: format(),
    average: format({ maximumFractionDigits: 1 }),
    // Rounded by the percent style the page uses; the "%" is in the column title.
    share: (value: number) =>
      format({ style: "percent", maximumFractionDigits: 0 })
        .format(value)
        .replace(/[^\d-]/g, ""),
  };
}

/** The platform's clock (Africa/Douala), as `YYYY-MM-DD` and `HH:MM`. */
function doualaStamp(date: Date): { day: string; time: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Douala",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export type MetricsTableInput = {
  months: MonthlyUsage[];
  excludedGyms: number;
  exportedAt: Date;
  locale: string;
  t: TFunction;
};

/** A figure and how it is written: counts and money as they are, averages with one decimal, shares as whole percentages. */
export type MetricsCell = { value: number | null; kind: "plain" | "average" | "share" };

/** What both export files hold. `months` arrive oldest first and are written newest first, like the page's tables. At least
 * one month is required. */
export function buildMetricsTable({ months, excludedGyms, exportedAt, t }: Omit<MetricsTableInput, "locale">) {
  const exported = doualaStamp(exportedAt);
  const computed = doualaStamp(new Date(months[0].computedAt));
  const computedAt = `${computed.day} ${computed.time}`;
  const current = months.find((m) => m.inProgress);
  const series = moneyReachSeries(months, t);

  const notes = [
    t("metrics.export.exportedOn", { date: exported.day }),
    t("metrics.export.computedAt", { time: computedAt }),
    ...(current ? [t("metrics.export.inProgress", { month: current.month.slice(0, 7) })] : []),
    t("metrics.export.excluded", { count: excludedGyms, time: computedAt }),
    t("metrics.export.emptyCell"),
    // What the figures mean, in the page's own words: the file travels without the page.
    t("metrics.usage.explanation"),
    t("metrics.money.explanation"),
  ];

  const header = [
    t("metrics.usage.month"),
    ...FIGURES.map(({ key, kind }) => `${t(`metrics.usage.figures.${key}`)}${kind === "share" ? " (%)" : ""}`),
    ...series.map((s) => {
      // The page says "Refunds" under a section that explains whose they are; a file column has to say it itself.
      if (s.key !== "refunds") return s.title;
      const name = t("metrics.export.refunds");
      return s.currency ? `${name} (${s.currency})` : name;
    }),
  ];

  const rows = [...months].reverse().map((m) => ({
    month: m.inProgress ? `${m.month.slice(0, 7)} (${t("metrics.usage.inProgress")})` : m.month.slice(0, 7),
    cells: [
      ...FIGURES.map(({ key, kind }): MetricsCell => ({ value: m[key] ?? null, kind: kind === "share" || kind === "average" ? kind : "plain" })),
      ...series.map((s): MetricsCell => ({ value: s.value(m), kind: "plain" })),
    ],
  }));

  return { filename: `gymos-platform-metrics-${exported.day}`, notes, header, rows };
}

export function buildMetricsCsv({ locale, ...input }: MetricsTableInput): { filename: string; content: string } {
  // Excel splits columns on ";" where the decimal mark is a comma, as in French.
  const french = locale.startsWith("fr");
  const separator = french ? ";" : ",";
  const { plain, average, share } = numberFormats(french);
  const { filename, notes, header, rows } = buildMetricsTable(input);

  const written = ({ value, kind }: MetricsCell) => {
    if (value === null) return "";
    if (kind === "share") return share(value);
    return (kind === "average" ? average : plain).format(value);
  };

  const lines = [
    ...notes.map(textCell),
    "",
    header.map(textCell).join(separator),
    // The month (a date, with a mark on the current one) and the formatted figures cannot be a formula or hold the separator.
    ...rows.map((row) => [textCell(row.month), ...row.cells.map(written)].join(separator)),
  ];

  return {
    filename: `${filename}.csv`,
    // The byte order mark makes Excel read the file as UTF-8, so accents survive.
    content: `\uFEFF${lines.join("\r\n")}\r\n`,
  };
}
