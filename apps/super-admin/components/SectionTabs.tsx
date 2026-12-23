"use client";

import { useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type SectionTab = { key: string; label: string; content: ReactNode; count?: number };

/** Sections of one page as tabs. The selected one is in the URL under `param`; an unknown value opens the first. */
export function SectionTabs({ param, tabs }: { param: string; tabs: SectionTab[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const parse = (value: string | null | undefined) => tabs.find((tab) => tab.key === value)?.key ?? tabs[0].key;
  const [selected, setSelected] = useState(() => parse(searchParams?.get(param)));

  function select(value: string) {
    const next = parse(value);
    setSelected(next);
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.set(param, next);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  return (
    <Tabs value={parse(selected)} onValueChange={select}>
      <TabsList className="h-auto flex-wrap">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.key} value={tab.key}>
            {tab.label}
            {tab.count ? <span className="ml-1.5 rounded-full bg-primary/15 px-1.5 text-xs font-medium">{tab.count}</span> : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.key} value={tab.key} className="pt-4">
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
