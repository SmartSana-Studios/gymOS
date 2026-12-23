"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useOptimistic, useTransition } from "react";
import { useTranslation } from "react-i18next";

import { TablePagination } from "@/components/TablePagination";
import type { LostMember } from "@/services/insights";

/** Story 40.1: the members lost in the chosen month, each linking to the member (`/members?memberId=`). */
export function LostMembersList({
  months,
  month,
  noData,
  rows,
  total,
  page,
  pageSize,
}: {
  /** The months offered, oldest first, YYYY-MM-DD. */
  months: string[];
  month: string;
  /** The chosen month had nothing to measure. */
  noData: boolean;
  rows: LostMember[];
  total: number;
  page: number;
  pageSize: number;
}) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const headingId = useId();
  const searchParams = useSearchParams();
  const long = new Intl.DateTimeFormat(i18n.language, { month: "long", year: "numeric", timeZone: "UTC" });
  const day = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeZone: "UTC" });

  // The controls show the choice at once, while the server is still reading it.
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic({ month, page, pageSize });

  function show(nextMonth: string, nextPage: number, nextSize: number) {
    // The other lists' pages stay as they are.
    const query = new URLSearchParams(searchParams.toString());
    query.set("month", nextMonth.slice(0, 7));
    query.set("page", String(nextPage));
    query.set("size", String(nextSize));
    startTransition(() => {
      setShown({ month: nextMonth, page: nextPage, pageSize: nextSize });
      router.push(`/insights?${query}`, { scroll: false });
    });
  }

  return (
    <section className="space-y-4" aria-busy={pending} aria-labelledby={headingId}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id={headingId} className="text-lg font-semibold">{t("insights.lost.title")}</h2>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>{t("insights.renewals.month")}</span>
          <select
            className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
            value={shown.month}
            onChange={(e) => show(e.target.value, 1, shown.pageSize)}
          >
            {[...months].reverse().map((m) => (
              <option key={m} value={m}>
                {long.format(new Date(`${m}T00:00:00Z`))}
              </option>
            ))}
          </select>
        </label>
      </div>

      {pending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("network.loading")}
        </p>
      )}

      <div className={pending ? "opacity-50" : undefined}>
      {rows.length === 0 ? (
        <p className="rounded-md border bg-card p-4 text-sm text-muted-foreground">
          {noData ? t("insights.noData") : t("insights.lost.empty")}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border bg-card">
          <table className="w-full text-sm" aria-label={t("insights.lost.title")}>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="p-3 font-medium">{t("insights.lost.name")}</th>
                <th scope="col" className="p-3 font-medium">{t("insights.lost.phone")}</th>
                <th scope="col" className="p-3 font-medium">{t("insights.lost.plan")}</th>
                <th scope="col" className="p-3 font-medium">{t("insights.lost.expiryDate")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.memberId} className="border-b last:border-0">
                  <td className="p-3">
                    <Link href={`/members?memberId=${row.memberId}`} className="font-medium underline-offset-4 hover:underline">
                      {row.name}
                    </Link>
                    {row.cameBack && (
                      <span className="ml-2 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                        {t("insights.lost.cameBack")}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap p-3 tabular-nums">{row.phone ?? "–"}</td>
                  <td className="p-3">{row.planName}</td>
                  <td className="whitespace-nowrap p-3">{day.format(new Date(`${row.expiryDate}T00:00:00Z`))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>

      <TablePagination
        page={shown.page}
        pageSize={shown.pageSize}
        total={total}
        onPageChange={(next) => show(shown.month, next, shown.pageSize)}
        onPageSizeChange={(next) => show(shown.month, 1, next)}
      />
    </section>
  );
}
