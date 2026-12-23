import { describe, expect, it, vi } from "vitest";

const maybeSingle = vi.fn(async () => ({
  data: {
    total_gyms: 2,
    total_members: 40,
    total_payments_processed: { XAF: 9000, EUR: 12 },
    active_gyms: 2,
    suspended_gyms: 0,
    deactivated_gyms: 0,
    total_staff: 5,
    excluded_gyms: 1,
  },
  error: null,
}));

const monthly = vi.fn(async () => ({
  data: [
    {
      month: "2026-11-01",
      in_progress: false,
      weekly_training_members: 2.5,
      active_gyms: 0,
      visits_per_active_member: null,
      members_added: 0,
      staff_added: null,
      member_retention: null,
      gym_retention: 0.5,
      computed_at: "2026-11-05T10:20:00Z",
      subscription_payments: { XAF: 15000 },
      money_recorded: { XAF: { cash: 1, mobile_money: 2, bank_transfer: 3 } },
      refunds: null,
      active_cities: 1,
      gyms_without_city: 0,
      median_days_to_first_visit: null,
      gyms_without_visit: 2,
    },
  ],
  error: null,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    rpc: (name: string) => (name === "platform_monthly_usage" ? monthly() : { maybeSingle }),
  }),
}));
const { mapAndLog } = vi.hoisted(() => ({ mapAndLog: vi.fn<(error: unknown) => Promise<{ code: string }>>(async () => ({ code: "mapped" })) }));
vi.mock("@/services/gyms", () => ({ mapAndLog }));

const { getMonthlyUsage, getPlatformMetrics } = await import("./metrics");

describe("getPlatformMetrics", () => {
  it("returns staff apart from members, and how many gyms are left out", async () => {
    const { data } = await getPlatformMetrics();
    expect(data).toMatchObject({ totalMembers: 40, totalStaff: 5, excludedGyms: 1 });
    expect(data?.totalPaymentsProcessed).toEqual({ XAF: 9000, EUR: 12 });
  });
});

describe("an older database", () => {
  it("reads a single-number total as no data", async () => {
    maybeSingle.mockResolvedValueOnce({ data: { total_payments_processed: 9000 } as never, error: null });
    expect((await getPlatformMetrics()).data?.totalPaymentsProcessed).toBeNull();
  });

  it("reads missing columns as null, not NaN", async () => {
    monthly.mockResolvedValueOnce({ data: [{ month: "2026-11-01" }] as never, error: null });
    const { data } = await getMonthlyUsage();
    expect(data?.[0]).toMatchObject({
      activeGyms: null,
      subscriptionPayments: null,
      moneyRecorded: null,
      refunds: null,
      activeCities: null,
      gymsWithoutCity: null,
      medianDaysToFirstVisit: null,
      gymsWithoutVisit: null,
    });
  });
});

describe("getMonthlyUsage", () => {
  it("returns the mapped error and no data when the call fails", async () => {
    const failure = { message: "permission denied" };
    monthly.mockResolvedValueOnce({ data: null as never, error: failure as never });
    expect(await getMonthlyUsage()).toEqual({ data: null, error: { code: "mapped" } });
    expect(mapAndLog).toHaveBeenCalledWith(failure);
  });

  it("keeps no data apart from zero", async () => {
    const { data } = await getMonthlyUsage();
    expect(data?.[0]).toEqual({
      month: "2026-11-01",
      inProgress: false,
      weeklyTrainingMembers: 2.5,
      activeGyms: 0,
      visitsPerActiveMember: null,
      membersAdded: 0,
      staffAdded: null,
      memberRetention: null,
      gymRetention: 0.5,
      computedAt: "2026-11-05T10:20:00Z",
      subscriptionPayments: { XAF: 15000 },
      moneyRecorded: { XAF: { cash: 1, mobileMoney: 2, bankTransfer: 3 } },
      refunds: null,
      activeCities: 1,
      gymsWithoutCity: 0,
      medianDaysToFirstVisit: null,
      gymsWithoutVisit: 2,
    });
  });
});
