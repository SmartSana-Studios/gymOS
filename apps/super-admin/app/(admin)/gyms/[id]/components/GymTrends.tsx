import { LoadError } from "@/components/load-error";
import { SectionTabs } from "@/components/SectionTabs";
import { getRequestLocale } from "@/lib/i18n/get-request-locale";
import { getServerTranslation } from "@/lib/i18n/get-server-translation";
import { getGymTrends } from "@/services/metrics";
import { MoneyReachSection } from "../../../metrics/MoneyReachSection";
import { MonthlyUsageSection } from "../../../metrics/MonthlyUsageSection";

/** Story 39.4: one gym's 12 months on its detail page. Aggregates only, so it needs no data-access grant. A left-out gym
 * shows its own figures with a note. A failure hides only this block. */
export async function GymTrends({ gymId, excludedFromMetrics }: { gymId: string; excludedFromMetrics: boolean }) {
  const locale = await getRequestLocale();
  const [{ data, error }, { t }] = await Promise.all([getGymTrends(gymId), getServerTranslation(locale)]);

  if (error || !data) {
    return <LoadError />;
  }

  // A visit day is a plain date: format in UTC so no server zone can move it.
  const day = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const tiles = [
    ["lastVisit", data.lastVisitDay === null ? t("metrics.gym.noVisitYet") : day.format(new Date(`${data.lastVisitDay}T00:00:00Z`))],
    [
      "daysToFirstVisit",
      data.daysToFirstVisit === null ? t("metrics.usage.noData") : new Intl.NumberFormat(locale).format(data.daysToFirstVisit),
    ],
  ] as const;

  return (
    <div className="space-y-4">
      {excludedFromMetrics && (
        <p role="note" className="rounded-md border bg-muted/50 p-3 text-sm">
          {t("metrics.gym.leftOut")}
        </p>
      )}
      <p className="text-sm text-muted-foreground">{t("metrics.gym.computedNote")}</p>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {tiles.map(([key, value]) => (
          <div key={key} className="rounded-md border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{t(`metrics.gym.${key}`)}</dt>
            <dd className="text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {/* `view`, not `tab`: the gym page's own tabs use that one. */}
      <SectionTabs
        param="view"
        tabs={[
          { key: "usage", label: t("metrics.usage.title"), content: <MonthlyUsageSection months={data.months} locale={locale} t={t} singleGym /> },
          { key: "money", label: t("metrics.gym.moneyTitle"), content: <MoneyReachSection months={data.months} locale={locale} t={t} singleGym /> },
        ]}
      />
    </div>
  );
}
