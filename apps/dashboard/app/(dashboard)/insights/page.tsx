import { Suspense } from "react";
import { redirect } from "next/navigation";

import { parsePage, parsePageSize } from "@gymos/types";

import { SectionTabs } from "@/components/shared/SectionTabs";
import { getRequestLocale } from "@/lib/i18n/get-request-locale";
import { getServerTranslation } from "@/lib/i18n/get-server-translation";
import { getAbsentGuests, getAbsentMembers, getBusyTimes, getLostMembers, getRenewalMonths, getRevenueMonths } from "@/services/insights";
import { getDashboardShellContext, type MemberRole } from "@/services/session";
import { AbsentList } from "./components/AbsentList";
import { BusyTimesSection } from "./components/BusyTimesSection";
import { LostMembersList } from "./components/LostMembersList";
import { RenewalsSection } from "./components/RenewalsSection";
import { RevenueSection } from "./components/RevenueSection";
import InsightsLoading from "./loading";

// The gym-health cards' set, as an explicit allowlist: a future role does not inherit it.
const ALLOWED_ROLES: readonly MemberRole[] = ["manager", "supervisor", "owner"];

const LIST_PAGE_SIZE = 25;
// Past any real list, and small enough that the database offset (an integer) cannot overflow.
const MAX_PAGE = 1_000_000;

type SearchParams = {
  tab?: string;
  month?: string;
  page?: string;
  size?: string;
  absentPage?: string;
  absentSize?: string;
  guestPage?: string;
  guestSize?: string;
  weeks?: string;
};

/** Stories 40.1 to 40.4: Insights, one tab per subject. The chosen tab, the chosen month, each list's page and the busy-times period live in the URL. */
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
  const paging = (rawPage?: string, rawSize?: string) => ({
    page: Math.min(parsePage(rawPage), MAX_PAGE),
    pageSize: parsePageSize(rawSize, LIST_PAGE_SIZE),
  });
  const { page, pageSize } = paging(params.page, params.size);
  const absentPaging = paging(params.absentPage, params.absentSize);
  const guestPaging = paging(params.guestPage, params.guestSize);

  const weeks = params.weeks === "12" ? 12 : 4;

  const [months, lost, absent, guests, revenue, busy] = await Promise.all([
    getRenewalMonths(),
    getLostMembers({ month, page, pageSize }),
    getAbsentMembers(absentPaging),
    getAbsentGuests(guestPaging),
    getRevenueMonths(),
    getBusyTimes(weeks),
  ]);

  if (months.error || !months.data) {
    console.error(`InsightsData: getRenewalMonths failed -- ${months.error?.message ?? "no data returned"}`);
  }
  if (lost.error || !lost.data) {
    console.error(`InsightsData: getLostMembers failed -- ${lost.error?.message ?? "no data returned"}`);
  }

  if (absent.error || !absent.data) {
    console.error(`InsightsData: getAbsentMembers failed -- ${absent.error?.message ?? "no data returned"}`);
  }
  if (guests.error || !guests.data) {
    console.error(`InsightsData: getAbsentGuests failed -- ${guests.error?.message ?? "no data returned"}`);
  }

  if (revenue.error || !revenue.data) {
    console.error(`InsightsData: getRevenueMonths failed -- ${revenue.error?.message ?? "no data returned"}`);
  }

  if (busy.error || !busy.data) {
    console.error(`InsightsData: getBusyTimes failed -- ${busy.error?.message ?? "no data returned"}`);
  }

  // A month outside the 12 shown (a typed or stale link) falls back to the default.
  if (month && months.data && !months.data.some((m) => m.month === month)) {
    const others = new URLSearchParams(params);
    for (const key of ["month", "page", "size"]) others.delete(key);
    redirect(others.size > 0 ? `/insights?${others}` : "/insights");
  }

  // A page past the end (stale link, shrunk list) has no rows to carry the total: start that list again from the first.
  const pastEnd = (
    [
      ["page", "size", page, pageSize, lost.data],
      ["absentPage", "absentSize", absentPaging.page, absentPaging.pageSize, absent.data],
      ["guestPage", "guestSize", guestPaging.page, guestPaging.pageSize, guests.data],
    ] as const
  ).filter(([, , listPage, , data]) => listPage > 1 && data?.rows.length === 0);
  if (pastEnd.length > 0) {
    const query = new URLSearchParams(params);
    if (!month) query.delete("month");
    for (const [pageKey, sizeKey, , listSize] of pastEnd) {
      query.delete(pageKey);
      query.set(sizeKey, String(listSize));
    }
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

      <SectionTabs
        param="tab"
        tabs={[
          {
            key: "revenue",
            label: t("insights.revenue.title"),
            content: revenue.data ? (
              <RevenueSection rows={revenue.data} locale={locale} t={t} />
            ) : (
              <p className="text-sm text-destructive">{t("insights.revenue.unavailable")}</p>
            ),
          },
          {
            key: "renewals",
            label: t("insights.renewals.title"),
            content: (
              <div className="flex flex-col gap-6">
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
            ),
          },
          {
            key: "absent",
            label: t("insights.absent.members.title"),
            content: (
              <div className="flex flex-col gap-6">
                <p className="text-sm text-muted-foreground">{t("insights.absent.visitsNote")}</p>

                {absent.data ? (
                  <AbsentList kind="members" rows={absent.data.rows} total={absent.data.total} noCheckIns={absent.data.noCheckIns} {...absentPaging} />
                ) : (
                  <p className="text-sm text-destructive">{t("insights.absent.members.unavailable")}</p>
                )}

                {guests.data ? (
                  <AbsentList kind="guests" rows={guests.data.rows} total={guests.data.total} noCheckIns={absent.data?.noCheckIns} {...guestPaging} />
                ) : (
                  <p className="text-sm text-destructive">{t("insights.absent.guests.unavailable")}</p>
                )}
              </div>
            ),
          },
          {
            key: "busy",
            label: t("insights.busy.title"),
            content: <BusyTimesSection data={busy.data} asked={weeks} params={params} locale={locale} t={t} />,
          },
        ]}
      />
    </div>
  );
}
