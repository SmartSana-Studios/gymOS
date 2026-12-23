"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { buildMetricsCsv } from "./csv";
import { buildMetricsWorkbook } from "./xlsx";
import type { MonthlyUsage } from "@/services/metrics";

function save(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Story 39.5: downloads the months the page was rendered with; nothing is fetched again. Excel for reading, CSV for loading
 * into other software. */
export function MetricsExportButton({ months, excludedGyms }: { months: MonthlyUsage[]; excludedGyms: number }) {
  const { t, i18n } = useTranslation();
  const [failed, setFailed] = useState(false);
  const input = () => ({ months, excludedGyms, exportedAt: new Date(), locale: i18n.language, t });

  function downloadCsv() {
    const { filename, content } = buildMetricsCsv(input());
    save(new Blob([content], { type: "text/csv;charset=utf-8;" }), filename);
  }

  async function downloadExcel() {
    setFailed(false);
    try {
      // Loaded on demand: the library is only needed by someone who asks for the file.
      const { default: writeXlsxFile } = await import("write-excel-file/browser");
      const { filename, sheets } = buildMetricsWorkbook(input());
      save(await writeXlsxFile(sheets).toBlob(), filename);
    } catch (error) {
      console.error("Excel export failed", error);
      setFailed(true);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {failed && (
        <p role="alert" className="text-sm text-destructive">
          {t("metrics.export.failed")}
        </p>
      )}
      <Button variant="outline" onClick={downloadExcel}>
        {t("metrics.export.excelButton")}
      </Button>
      <Button variant="outline" onClick={downloadCsv}>
        {t("metrics.export.button")}
      </Button>
    </div>
  );
}
