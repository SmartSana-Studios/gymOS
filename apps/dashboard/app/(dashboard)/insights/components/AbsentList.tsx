"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useOptimistic, useTransition } from "react";
import { useTranslation } from "react-i18next";

import { TablePagination } from "@/components/TablePagination";
import { ABSENCE_RULE } from "@/lib/absence-rule";
import type { AbsentPerson } from "@/services/insights";

/** Story 40.2: one "stopped coming" list -- paid members, or pay-per-session guests (no expiry date). */
export function AbsentList({
  kind,
  rows,
  total,
  page,
  pageSize,
  noCheckIns,
}: {
  kind: "members" | "guests";
  rows: AbsentPerson[];
  total: number;
  page: number;
  pageSize: number;
  noCheckIns?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const headingId = useId();
  const searchParams = useSearchParams();
  const day = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeZone: "UTC" });
  const date = (value: string) => day.format(new Date(`${value}T00:00:00Z`));
  const title = t(`insights.absent.${kind}.title`);
  const showExpiry = kind === "members";

  // The controls show the choice at once, while the server is still reading it.
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic({ page, pageSize });

  // Each list keeps its own page and size in the URL, beside the other lists' choices.
  function show(nextPage: number, nextSize: number) {
    const query = new URLSearchParams(searchParams.toString());
    const prefix = kind === "members" ? "absent" : "guest";
    query.set(`${prefix}Page`, String(nextPage));
    query.set(`${prefix}Size`, String(nextSize));
    startTransition(() => {
      setShown({ page: nextPage, pageSize: nextSize });
      router.push(`/insights?${query}`, { scroll: false });
    });
  }

  return (
    <section className="space-y-4" aria-busy={pending} aria-labelledby={headingId}>
      <div className="space-y-1">
        <h2 id={headingId} className="text-lg font-semibold">
          {title} <span className="font-normal tabular-nums text-muted-foreground">({total})</span>
        </h2>
        <p className="text-sm text-muted-foreground">{t(`insights.absent.${kind}.explanation`, ABSENCE_RULE)}</p>
      </div>

      {pending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("network.loading")}
        </p>
      )}

      <div className={pending ? "opacity-50" : undefined}>
        {rows.length === 0 ? (
          <p className="rounded-md border bg-card p-4 text-sm text-muted-foreground">
            {t(noCheckIns ? "insights.absent.noCheckIns" : `insights.absent.${kind}.empty`)}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-md border bg-card">
            <table className="w-full text-sm" aria-label={title}>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="p-3 font-medium">{t("insights.lost.name")}</th>
                  <th scope="col" className="p-3 font-medium">{t("insights.lost.phone")}</th>
                  <th scope="col" className="p-3 font-medium">{t("insights.absent.lastVisit")}</th>
                  {showExpiry && <th scope="col" className="p-3 font-medium">{t("insights.lost.expiryDate")}</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.memberId} className="border-b last:border-0">
                    <td className="p-3">
                      <Link href={`/members?memberId=${row.memberId}`} className="font-medium underline-offset-4 hover:underline">
                        {row.name}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap p-3 tabular-nums">{row.phone ?? "–"}</td>
                    <td className="whitespace-nowrap p-3">{row.lastVisit ? date(row.lastVisit) : t("insights.absent.never")}</td>
                    {showExpiry && <td className="whitespace-nowrap p-3">{row.expiryDate ? date(row.expiryDate) : "–"}</td>}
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
        onPageChange={(next) => show(next, shown.pageSize)}
        onPageSizeChange={(next) => show(1, next)}
      />
    </section>
  );
}
