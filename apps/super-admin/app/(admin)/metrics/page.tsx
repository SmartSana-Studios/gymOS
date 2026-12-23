import { Suspense } from "react";
import { LoadError } from "@/components/load-error";
import { SectionTabs } from "@/components/SectionTabs";

import { getMonthlyUsage, getPlatformMetrics, getRecentJobFailures } from "@/services/metrics";
import { JobFailuresTable } from "./JobFailuresTable";
import { MetricsExportButton } from "./MetricsExportButton";
import { MoneyReachSection } from "./MoneyReachSection";
import { MonthlyUsageSection } from "./MonthlyUsageSection";
import MetricsLoading from "./loading";
import { getRequestLocale } from "@/lib/i18n/get-request-locale";
import { getServerTranslation } from "@/lib/i18n/get-server-translation";

// SA-05 Platform Metrics. Read-only, no filters, values load on page
// arrival (per SA-05's spec) -- no client component needed at all.
export default function MetricsPage() {
  return (
    <Suspense fallback={<MetricsLoading />}>
      <MetricsData />
    </Suspense>
  );
}

async function MetricsData() {
  const locale = await getRequestLocale();
  const [
    { data: metrics, error },
    { data: jobFailures, error: jobFailuresError },
    { data: usage, error: usageError },
    { t },
  ] = await Promise.all([
    getPlatformMetrics(),
    getRecentJobFailures(),
    getMonthlyUsage(),
    getServerTranslation(locale),
  ]);

  if (error || !metrics) {
    return <LoadError />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{t("metrics.title")}</h1>
        {usage && usage.length > 0 && <MetricsExportButton months={usage} excludedGyms={metrics.excludedGyms} />}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border p-4 bg-card">
          <p className="text-sm text-muted-foreground">{t("metrics.totalGyms")}</p>
          <p className="text-2xl font-semibold">{metrics.totalGyms.toLocaleString(locale)}</p>
        </div>
        <div className="rounded-md border p-4 bg-card">
          <p className="text-sm text-muted-foreground">{t("metrics.totalMembers")}</p>
          <p className="text-2xl font-semibold">{metrics.totalMembers.toLocaleString(locale)}</p>
        </div>
        <div className="rounded-md border p-4 bg-card">
          <p className="text-sm text-muted-foreground">{t("metrics.totalStaff")}</p>
          <p className="text-2xl font-semibold">{metrics.totalStaff.toLocaleString(locale)}</p>
        </div>
        <div className="rounded-md border p-4 bg-card">
          <p className="text-sm text-muted-foreground">{t("metrics.totalPayments")}</p>
          {metrics.totalPaymentsProcessed ? (
            Object.entries(metrics.totalPaymentsProcessed)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([currency, amount]) => (
                <p key={currency} className="text-2xl font-semibold">
                  {currency} {amount.toLocaleString(locale)}
                </p>
              ))
          ) : (
            <p className="text-2xl font-semibold">{t("metrics.usage.noData")}</p>
          )}
          <p className="text-xs text-muted-foreground">{t("metrics.totalPaymentsNote")}</p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {t("metrics.summary", {
          active: metrics.activeGyms,
          suspended: metrics.suspendedGyms,
          deactivated: metrics.deactivatedGyms,
        })}
      </p>

      {metrics.excludedGyms > 0 && (
        <p className="text-sm text-muted-foreground">
          {t("metrics.excludedNote", { count: metrics.excludedGyms })}
        </p>
      )}

      <SectionTabs
        param="tab"
        tabs={[
          {
            key: "usage",
            label: t("metrics.usage.title"),
            content: usageError || !usage ? <LoadError /> : <MonthlyUsageSection months={usage} locale={locale} t={t} />,
          },
          {
            key: "money",
            label: t("metrics.money.title"),
            content: usageError || !usage ? <LoadError /> : <MoneyReachSection months={usage} locale={locale} t={t} />,
          },
          // Offered only when there is something in it.
          ...(jobFailuresError || (jobFailures && jobFailures.length > 0)
            ? [
                {
                  key: "jobs",
                  label: t("metrics.jobFailuresTitle"),
                  count: jobFailures?.length ?? 0,
                  content: jobFailuresError ? <LoadError /> : <JobFailuresTable failures={jobFailures ?? []} locale={locale} />,
                },
              ]
            : []),
        ]}
      />
    </div>
  );
}
