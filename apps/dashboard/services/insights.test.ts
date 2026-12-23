/** Story 40.1: how the Insights reads call the database and shape its rows. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ rpc }) }));
vi.mock("@/services/session", () => ({ mapAndLog: async () => ({ code: "unknown", message: "failed" }) }));

import { getAbsentGuests, getAbsentMembers, getBusyTimes, getLostMembers, getRenewalMonths, getRevenueMonths } from "./insights";

beforeEach(() => rpc.mockReset());

describe("insights service", () => {
  it("keeps a month with nothing to measure as null, not zero", async () => {
    rpc.mockResolvedValue({
      data: [
        { month: "2026-10-01", in_progress: false, provisional: false, expired_members: null, renewed_members: null, lost_members: null, renewal_rate: null },
      ],
      error: null,
    });

    const { data } = await getRenewalMonths();

    expect(rpc).toHaveBeenCalledWith("gym_renewal_months");
    expect(data).toEqual([
      { month: "2026-10-01", inProgress: false, provisional: false, expired: null, renewed: null, lost: null, rate: null },
    ]);
  });

  it("asks for one database page and takes the total from its rows", async () => {
    rpc.mockResolvedValue({
      data: [{ member_id: "m1", member_name: "ALICE", phone: null, plan_name: "MONTHLY", expiry_date: "2026-11-08", came_back: true, total_count: 1200 }],
      error: null,
    });

    const { data } = await getLostMembers({ month: "2026-11-01", page: 3, pageSize: 25 });

    expect(rpc).toHaveBeenCalledWith("gym_lost_members", { p_month: "2026-11-01", p_limit: 25, p_offset: 50 });
    expect(data?.total).toBe(1200);
    expect(data?.rows[0]).toEqual({ memberId: "m1", name: "ALICE", phone: null, planName: "MONTHLY", expiryDate: "2026-11-08", cameBack: true });
  });

  it("reads one page of each stopped-coming list", async () => {
    rpc.mockResolvedValue({
      data: [{ member_id: "m1", member_name: "ALICE", phone: null, last_visit: null, expiry_date: "2027-01-08", total_count: 30 }],
      error: null,
    });

    const { data } = await getAbsentMembers({ page: 2, pageSize: 25 });

    expect(rpc).toHaveBeenCalledWith("gym_absent_members", { p_limit: 25, p_offset: 25 });
    expect(data).toEqual({ total: 30, noCheckIns: false, rows: [{ memberId: "m1", name: "ALICE", phone: null, lastVisit: null, expiryDate: "2027-01-08" }] });

    rpc.mockResolvedValue({ data: [{ member_id: "g1", member_name: "BOB", phone: null, last_visit: "2026-12-01", total_count: 1 }], error: null });
    const guests = await getAbsentGuests({ page: 1, pageSize: 10 });

    expect(rpc).toHaveBeenLastCalledWith("gym_absent_guests", { p_limit: 10, p_offset: 0 });
    expect(guests.data?.rows[0]).toMatchObject({ lastVisit: "2026-12-01", expiryDate: null });
  });

  it("reads the no-check-in row as nobody listed, and says why", async () => {
    rpc.mockResolvedValue({
      data: [{ member_id: null, member_name: null, phone: null, last_visit: null, expiry_date: null, total_count: null }],
      error: null,
    });

    const { data } = await getAbsentMembers({ page: 1, pageSize: 25 });

    expect(data).toEqual({ rows: [], total: 0, noCheckIns: true });
  });

  it("keeps revenue rows per month and currency, with no data as null", async () => {
    rpc.mockResolvedValue({
      data: [
        { month: "2026-12-01", currency: "XAF", in_progress: true, memberships: 100, registration_fees: 20, sessions: 3, revenue: 123, refunds: 5, net: 118, paying_members: 2, revenue_per_paying_member: 61.5, to_day: "2026-12-23", previous_to_day: "2026-11-23", previous_net: null },
      ],
      error: null,
    });

    const { data } = await getRevenueMonths();

    expect(rpc).toHaveBeenCalledWith("gym_revenue_months");
    expect(data).toEqual([
      { month: "2026-12-01", currency: "XAF", inProgress: true, memberships: 100, registrationFees: 20, sessions: 3, revenue: 123, refunds: 5, net: 118, payingMembers: 2, perPayingMember: 61.5, toDay: "2026-12-23", previousToDay: "2026-11-23", previousNet: null },
    ]);

    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    expect(await getRevenueMonths()).toEqual({ data: null, error: { code: "unknown", message: "failed" } });
  });

  it("keeps the busy-times window apart from its cells", async () => {
    const window = { weeks: 2, from_day: "2026-12-07", to_day: "2026-12-20" };
    rpc.mockResolvedValue({ data: [{ ...window, isodow: 1, hour: 18, average: 1.5 }], error: null });

    expect((await getBusyTimes(12)).data).toEqual({
      weeks: 2, from: "2026-12-07", to: "2026-12-20", cells: [{ day: 1, hour: 18, average: 1.5 }],
    });
    expect(rpc).toHaveBeenCalledWith("gym_busy_times", { p_weeks: 12 });

    rpc.mockResolvedValue({ data: [{ ...window, isodow: null, hour: null, average: null }], error: null });
    expect((await getBusyTimes(4)).data).toEqual({ weeks: 2, from: "2026-12-07", to: "2026-12-20", cells: [] });

    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    expect(await getBusyTimes(4)).toEqual({ data: null, error: { code: "unknown", message: "failed" } });
  });

  it("returns the error instead of an empty list", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });

    expect((await getRenewalMonths()).data).toBeNull();
    expect((await getLostMembers({ page: 1, pageSize: 25 })).error?.message).toBe("failed");
    for (const read of [getAbsentMembers, getAbsentGuests]) {
      expect(await read({ page: 1, pageSize: 25 })).toEqual({ data: null, error: { code: "unknown", message: "failed" } });
    }
  });
});
