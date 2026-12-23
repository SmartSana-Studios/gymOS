export interface MonthColumn {
  key: string;
  /** Short label under the column. */
  label: string;
  /** Unambiguous label for the tooltip and screen readers. */
  fullLabel: string;
  /** `null` is "no data", drawn differently from zero. */
  value: number | null;
  /** The value as shown; ignored when `value` is null. */
  valueText: string;
  /** Fuller form of the value for the tooltip and screen readers; defaults to `valueText`. */
  valueDescription?: string;
  inProgress?: boolean;
}

// Copy of apps/super-admin/components/MonthColumnChart.tsx (the apps share no components).
/**
 * One series of columns, one per period, in the order given. Every value is written above its column.
 * A period with no data is a dashed slot with a dash; zero is a "0" on the baseline; an unfinished
 * period is an outlined column with an asterisk. Knows nothing about what it plots.
 */
export function MonthColumnChart({
  title,
  columns,
  noDataLabel,
  inProgressLabel,
  max,
}: {
  title: string;
  columns: MonthColumn[];
  noDataLabel: string;
  inProgressLabel: string;
  /** Top of the scale; defaults to the largest value. */
  max?: number;
}) {
  const top = max ?? Math.max(0, ...columns.map((c) => c.value ?? 0));
  const hasNoData = columns.some((c) => c.value === null);
  const hasInProgress = columns.some((c) => c.inProgress);

  return (
    <figure className="min-w-0 rounded-md border bg-card p-4">
      <figcaption className="text-sm font-medium">{title}</figcaption>
      {/* relative: without it the absolutely placed sr-only texts escape the scroll box and widen the whole page on a phone.
          flex-row-reverse: a narrow screen starts scrolled to the newest months. */}
      <div className="relative mt-3 flex flex-row-reverse overflow-x-auto">
        <ol className="flex min-w-[36rem] flex-1 gap-0.5">
          {columns.map((column) => {
            const text = column.value === null ? noDataLabel : (column.valueDescription ?? column.valueText);
            const description = `${column.fullLabel}: ${text}${column.inProgress ? ` (${inProgressLabel})` : ""}`;
            const height = column.value === null || top <= 0 ? 0 : (column.value / top) * 100;

            return (
              <li key={column.key} title={description} className="flex min-w-0 flex-1 flex-col items-center">
                <span className="sr-only">{description}</span>
                <div aria-hidden className="flex w-full flex-col items-center">
                  {/* The top padding keeps room for the value above the tallest column. */}
                  <div className="flex h-36 w-full flex-col justify-end border-b pt-5">
                    <div className="relative flex h-full w-full items-end justify-center">
                      {column.value === null ? (
                        <div
                          data-state="no-data"
                          className="flex h-full w-full max-w-6 items-end justify-center rounded-t border border-b-0 border-dashed text-xs text-muted-foreground"
                        >
                          {"–"}
                        </div>
                      ) : (
                        <>
                          <div
                            data-state={column.inProgress ? "in-progress" : "value"}
                            className={`w-full max-w-6 rounded-t ${
                              // Zero draws nothing: an outline would still show its border.
                              !column.inProgress ? "bg-chart-2" : column.value > 0 ? "border-2 border-b-0 border-chart-2" : ""
                            }`}
                            // A value too small to see still shows as a sliver; zero draws nothing.
                            style={{ height: `${height}%`, minHeight: column.value > 0 ? 2 : 0 }}
                          />
                          <span
                            className="absolute whitespace-nowrap text-xs tabular-nums"
                            style={{ bottom: `${height}%` }}
                          >
                            {column.valueText}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="mt-1 whitespace-nowrap text-xs text-muted-foreground">
                    {column.label}
                    {column.inProgress ? "*" : ""}
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      {(hasInProgress || hasNoData) && (
        <p aria-hidden className="mt-2 text-xs text-muted-foreground">
          {[hasInProgress ? `* ${inProgressLabel}` : null, hasNoData ? `– ${noDataLabel}` : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
    </figure>
  );
}
