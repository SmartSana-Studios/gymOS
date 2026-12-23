// The Excel form of the Story 39.5 export: the same figures as the CSV, but numbers are stored as numbers, so the file
// reads correctly whatever the reader's language settings are.
import { buildMetricsTable, type MetricsCell, type MetricsTableInput } from "./csv";

/** The stored number, rounded as the page shows it. A share is a whole percentage; its column title carries the "%". */
function stored({ value, kind }: MetricsCell): number | null {
  if (value === null) return null;
  if (kind === "share") return Math.round(value * 100);
  return kind === "average" ? Math.round(value * 10) / 10 : value;
}

/** Sheet 1 is the table alone, so it can be sorted and charted; sheet 2 holds what the figures mean. */
export function buildMetricsWorkbook(input: MetricsTableInput) {
  const { filename, notes, header, rows } = buildMetricsTable(input);
  const { t } = input;

  const data = [
    header.map((title) => ({ value: title, type: String, fontWeight: "bold" as const, wrap: true, alignVertical: "top" as const })),
    ...rows.map((row) => [
      { value: row.month, type: String },
      ...row.cells.map((cell) => {
        const value = stored(cell);
        return value === null ? null : { value, type: Number };
      }),
    ]),
  ];

  return {
    filename: `${filename}.xlsx`,
    sheets: [
      {
        sheet: t("metrics.export.dataSheet"),
        data,
        columns: header.map((_, i) => ({ width: i === 0 ? 20 : 18 })),
        stickyRowsCount: 1,
        stickyColumnsCount: 1,
      },
      {
        sheet: t("metrics.export.notesSheet"),
        data: notes.map((note) => [{ value: note, type: String, wrap: true, alignVertical: "top" as const }]),
        columns: [{ width: 110 }],
      },
    ],
  };
}
