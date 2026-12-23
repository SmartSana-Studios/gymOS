import { Suspense } from "react";
import { redirect } from "next/navigation";

import { parsePage, parsePageSize } from "@gymos/types";

import { getRequestLocale } from "@/lib/i18n/get-request-locale";
import { getServerTranslation } from "@/lib/i18n/get-server-translation";
import { getLostMembers, getRenewalMonths } from "@/services/insights";
import { getDashboardShellContext, type MemberRole } from "@/services/session";
import { LostMembersList } from "./components/LostMembersList";
import { RenewalsSection } from "./components/RenewalsSection";
import InsightsLoading from "./loading";

// The gym-health cards' set, as an explicit allowlist: a future role does not inherit it.
const ALLOWED_ROLES: readonly MemberRole[] = ["manager", "supervisor", "owner"];

const LOST_PAGE_SIZE = 25;
// Past any real list, and small enough that the database offset (an integer) cannot overflow.
const MAX_PAGE = 1_000_000;

type SearchParams = { month?: string; page?: string; size?: string };

/** Story 40.1: Insights. The chosen month and page of the lost list live in the URL. */
export default function InsightsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <Suspense fallback={<InsightsLoading />}>
      <InsightsData searchParams={searchParams} />
    </Suspense>
  );
}

async function InsightsData({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const locale = await getRequestLocale();
  const { t } = await getServerTranslation(locale);
  const { data: shell, error: shellError } = await getDashboardShellContext();

  if (shellError || !shell) {
    return <div className="text-sm text-destructive">{t("common.loadError")}</div>;
  }
  // Refused before any read; the database refuses these roles too.
  if (!ALLOWED_ROLES.includes(shell.role)) {
    return <p className="text-sm text-muted-foreground">{t("errors.permissionDenied")}</p>;
  }

  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.month ?? "") ? `${params.month}-01` : undefined;
  const page = Math.min(parsePage(params.page), MAX_PAGE);
  const pageSize = parsePageSize(params.size, LOST_PAGE_SIZE);

  const [months, lost] = await Promise.all([getRenewalMonths(), getLostMembers({ month, page, pageSize })]);

  if (months.error || !months.data) {
    console.error(`InsightsData: getRenewalMonths failed -- ${months.error?.message ?? "no data returned"}`);
  }
  if (lost.error || !lost.data) {
    console.error(`InsightsData: getLostMembers failed -- ${lost.error?.message ?? "no data returned"}`);
  }

  // A month outside the 12 shown (a typed or stale link) falls back to the default.
  if (month && months.data && !months.data.some((m) => m.month === month)) {
    redirect("/insights");
  }

  // A page past the end (stale link, shrunk list) has no rows to carry the total: start again from the first.
  if (page > 1 && lost.data?.rows.length === 0) {
    const query = new URLSearchParams({ ...(month && { month: month.slice(0, 7) }), size: String(pageSize) });
    redirect(`/insights?${query}`);
  }

  const selected =
    month ??
    // The list's own default (0202): the latest month with a lost member, else the current one.
    months.data?.findLast((m) => (m.lost ?? 0) > 0)?.month ??
    months.data?.at(-1)?.month;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("insights.title")}</h1>

      {months.data ? (
        <RenewalsSection months={months.data} locale={locale} t={t} />
      ) : (
        <p className="text-sm text-destructive">{t("insights.renewalsUnavailable")}</p>
      )}

      {months.data && lost.data && selected ? (
        <LostMembersList
          months={months.data.map((m) => m.month)}
          month={selected}
          noData={months.data.find((m) => m.month === selected)?.expired === null}
          rows={lost.data.rows}
          total={lost.data.total}
          page={page}
          pageSize={pageSize}
        />
      ) : (
        <p className="text-sm text-destructive">{t("insights.lost.unavailable")}</p>
      )}
    </div>
  );
}
