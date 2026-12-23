"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = ["usage", "money", "jobs"] as const;
type MetricsTab = (typeof TABS)[number];

const TITLES: Record<MetricsTab, string> = { usage: "metrics.usage.title", money: "metrics.money.title", jobs: "metrics.jobFailuresTitle" };

/** Platform Metrics below the totals. The selected tab is in the URL as `?tab=`; Job failures is offered only when there is something in it. */
export function MetricsTabs({ usage, money, jobs, jobCount }: { usage: ReactNode; money: ReactNode; jobs: ReactNode; jobCount: number }) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const shown = TABS.filter((key) => key !== "jobs" || jobs !== null);
  const parse = (value: string | null | undefined): MetricsTab => shown.find((key) => key === value) ?? "usage";
  const [tab, setTab] = useState<MetricsTab>(() => parse(searchParams?.get("tab")));

  function select(value: string) {
    const next = parse(value);
    setTab(next);
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.set("tab", next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  const content: Record<MetricsTab, ReactNode> = { usage, money, jobs };

  return (
    <Tabs value={tab} onValueChange={select}>
      <TabsList className="h-auto flex-wrap">
        {shown.map((key) => (
          <TabsTrigger key={key} value={key}>
            {t(TITLES[key])}
            {key === "jobs" && jobCount > 0 ? <span className="ml-1.5 rounded-full bg-primary/15 px-1.5 text-xs font-medium">{jobCount}</span> : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {shown.map((key) => (
        <TabsContent key={key} value={key} className="pt-4">
          {content[key]}
        </TabsContent>
      ))}
    </Tabs>
  );
}
