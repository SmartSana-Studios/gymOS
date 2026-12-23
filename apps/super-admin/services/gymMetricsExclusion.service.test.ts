import { beforeEach, describe, expect, it, vi } from "vitest";

// Story 39.1: the detail read maps gyms.excluded_from_metrics, and the write goes through
// the set_gym_excluded_from_metrics RPC (the column is pinned against direct UPDATE).
const rpc = vi.fn(async (...args: unknown[]) => (void args, { data: null, error: null as unknown }));

const ROW = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Test House",
  status: "active",
  category: "gym",
  created_at: "2026-10-01T00:00:00Z",
  tier_id: "00000000-0000-4000-8000-000000000002",
  member_cap_override: null,
  excluded_from_metrics: true,
  tiers: { name: "Starter", member_cap: 50 },
  members: [],
};

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    const q: Record<string, unknown> = {};
    q.select = () => q;
    q.eq = () => q;
    q.maybeSingle = () => Promise.resolve({ data: ROW, error: null });
    return { from: () => q, rpc: (fn: string, args: unknown) => (fn === "gym_member_count" ? Promise.resolve({ data: 3, error: null }) : rpc(fn, args)) };
  },
}));
vi.mock("@/lib/i18n/get-request-locale", () => ({ getRequestLocale: async () => "en" }));
vi.mock("@/lib/i18n/get-server-translation", () => ({
  getServerTranslation: async () => ({ t: (k: string) => k }),
}));

import { getGymDetail, setGymExcludedFromMetrics } from "./gyms";

beforeEach(() => {
  rpc.mockClear();
});

describe("gym metrics exclusion read and write", () => {
  it("getGymDetail maps excluded_from_metrics", async () => {
    const { data } = await getGymDetail(ROW.id);
    expect(data?.excludedFromMetrics).toBe(true);
  });

  it("calls the RPC with the gym id and value", async () => {
    const { error } = await setGymExcludedFromMetrics(ROW.id, false);
    expect(error).toBeNull();
    expect(rpc).toHaveBeenCalledWith("set_gym_excluded_from_metrics", { p_gym_id: ROW.id, p_excluded: false });
  });

  it("returns the RPC error", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "permission denied" } });
    const { error } = await setGymExcludedFromMetrics(ROW.id, true);
    expect(error).not.toBeNull();
  });
});
