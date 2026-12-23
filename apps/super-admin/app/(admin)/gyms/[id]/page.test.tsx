import { describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";

// Story 39.4: the live trends are computed only for their own tab.
const { none } = vi.hoisted(() => ({ none: async () => ({ data: null, error: null }) }));
vi.mock("@/services/gyms", () => ({
  getGymDetail: async () => ({ data: { id: "g1", excludedFromMetrics: true }, error: null }),
  listTiers: none,
  listGymAuditTrail: none,
  getActiveEscalationForCurrentActor: none,
  listActiveEscalations: none,
  listGymMembers: none,
  listGymPayments: none,
}));
vi.mock("../../support/actions", () => ({ listRealActors: none, listSupportAccounts: none, listSupportAssignments: none }));
vi.mock("@/lib/support-switch", () => ({ supportSwitchedOff: async () => false }));
vi.mock("../../pages/actions", () => ({ getGymPagePanel: none }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getClaims: none } }) }));
vi.mock("@/components/load-error", () => ({ LoadError: () => null }));
vi.mock("./components/GymDetailPageClient", () => ({ GymDetailPageClient: () => null }));
vi.mock("./components/GymTrends", () => ({ GymTrends: () => null }));

import { GymTrends } from "./components/GymTrends";
import GymDetailPage from "./page";

type Trends = ReactElement<{ children: ReactElement }> | null;

/** The page is a Suspense wrapper around an async server component: resolve that child and read the trends it passes down. */
async function trendsFor(tab?: string) {
  const child = (
    GymDetailPage({ params: Promise.resolve({ id: "g1" }), searchParams: Promise.resolve({ tab }) }) as ReactElement<{ children: ReactElement }>
  ).props.children;
  const client = await (child.type as (props: unknown) => Promise<ReactElement<{ trends: Trends }>>)(child.props);
  return client.props.trends;
}

describe("gym detail page trends", () => {
  it("asks for trends on the Trends tab, with the gym id and the left-out flag", async () => {
    const element = (await trendsFor("trends"))?.props.children;
    expect(element?.type).toBe(GymTrends);
    expect(element?.props).toEqual({ gymId: "g1", excludedFromMetrics: true });
  });

  it.each([undefined, "audit", "members"])("asks for none on tab %s", async (tab) => {
    expect(await trendsFor(tab)).toBeNull();
  });
});
