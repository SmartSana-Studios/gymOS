"use client";

import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { buildMetricsCsv } from "./csv";
import type { MonthlyUsage } from "@/services/metrics";

/** Story 39.5: downloads the months the page was rendered with; nothing is fetched again. */
export function MetricsExportButton({ months, excludedGyms }: { months: MonthlyUsage[]; excludedGyms: number }) {
  const { t, i18n } = useTranslation();

  function download() {
    const { filename, content } = buildMetricsCsv({
      months,
      excludedGyms,
      exportedAt: new Date(),
      locale: i18n.language,
      t,
    });
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <Button variant="outline" onClick={download}>
      {t("metrics.export.button")}
    </Button>
  );
}
