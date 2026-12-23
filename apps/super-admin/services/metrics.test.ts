import { describe, expect, it, vi } from "vitest";

const maybeSingle = vi.fn(async () => ({
  data: {
    total_gyms: 2,
    total_members: 40,
    total_payments_processed: 9000,
    active_gyms: 2,
    suspended_gyms: 0,
    deactivated_gyms: 0,
    total_staff: 5,
    excluded_gyms: 1,
  },
  error: null,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ rpc: () => ({ maybeSingle }) }),
}));
vi.mock("@/services/gyms", () => ({ mapAndLog: vi.fn() }));

const { getPlatformMetrics } = await import("./metrics");

describe("getPlatformMetrics", () => {
  it("returns staff apart from members, and how many gyms are left out", async () => {
    const { data } = await getPlatformMetrics();
    expect(data).toMatchObject({ totalMembers: 40, totalStaff: 5, excludedGyms: 1 });
  });
});
