import { beforeEach, describe, expect, it, vi } from "vitest";

// Story 39.4: one gym's months from gym_monthly_trends(), and the gym list's last visit date from gym_last_visits().
const rpc = vi.fn<(name: string, args: unknown) => Promise<{ data: unknown; error: unknown }>>();
const gymRow = (id: string) => ({ id, name: id, status: "active", category: "gym", created_at: "2026-10-01T00:00:00Z", tiers: null, members: [] });

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    const q: Record<string, unknown> = {};
    q.select = () => q;
    q.order = () => q;
    q.range = () => Promise.resolve({ data: [gymRow("g1"), gymRow("g2")], error: null, count: 2 });
    return { from: () => q, rpc: (name: string, args: unknown) => rpc(name, args) };
  },
}));
vi.mock("@/lib/i18n/get-request-locale", () => ({ getRequestLocale: async () => "en" }));
vi.mock("@/lib/i18n/get-server-translation", () => ({ getServerTranslation: async () => ({ t: (k: string) => k }) }));

import { listGyms } from "./gyms";
import { getGymTrends } from "./metrics";

beforeEach(() => rpc.mockReset());

describe("getGymTrends", () => {
  it("keeps no data apart from zero", async () => {
    rpc.mockResolvedValue({
      data: [
        {
          month: "2026-12-01",
          in_progress: true,
          weekly_training_members: null,
          visits_per_active_member: null,
          members_added: 0,
          staff_added: null,
          member_retention: null,
          subscription_payments: null,
          money_recorded: { XAF: { cash: 1, mobile_money: 2, bank_transfer: 3 } },
          refunds: null,
          days_to_first_visit: null,
          last_visit_day: null,
        },
      ],
      error: null,
    });
    const { data } = await getGymTrends("g1");
    expect(rpc).toHaveBeenCalledWith("gym_monthly_trends", { p_gym_id: "g1" });
    expect(data).toMatchObject({ daysToFirstVisit: null, lastVisitDay: null });
    expect(data?.months[0]).toMatchObject({
      membersAdded: 0,
      staffAdded: null,
      moneyRecorded: { XAF: { cash: 1, mobileMoney: 2, bankTransfer: 3 } },
    });
  });

  it("is empty for a gym that does not exist", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    expect(await getGymTrends("g1")).toEqual({ data: null, error: null });
  });
});

describe("listGyms last visit", () => {
  it("gives each gym on the page its date, or null when it has no visit", async () => {
    rpc.mockResolvedValue({
      data: [{ gym_id: "g2", last_visit_day: null }, { gym_id: "g1", last_visit_day: "2026-12-04" }],
      error: null,
    });
    const { data } = await listGyms();
    expect(rpc).toHaveBeenCalledWith("gym_last_visits", { p_gym_ids: ["g1", "g2"] });
    expect(data?.rows.map((r) => r.lastVisitDay)).toEqual(["2026-12-04", null]);
  });

  it("still lists the gyms when the dates cannot be read, without claiming there was no visit", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    const { data, error } = await listGyms();
    expect(error).toBeNull();
    expect(data?.rows.map((r) => r.lastVisitDay)).toEqual([undefined, undefined]);
  });
});
