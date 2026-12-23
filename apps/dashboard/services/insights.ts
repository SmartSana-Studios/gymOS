import type { AppError } from "@gymos/types";

import { createClient } from "@/lib/supabase/server";
import { mapAndLog } from "@/services/session";

// Story 40.1: the Insights page's reads. The rule (who renewed, who is lost, when a month is provisional) lives in the
// database (0202), which also refuses every role but Manager, Supervisor and Owner and scopes to the caller's gym.

export interface RenewalMonth {
  /** First day of the gym-local month, YYYY-MM-DD. */
  month: string;
  inProgress: boolean;
  /** Still running, or one of its grace periods has not ended. */
  provisional: boolean;
  /** The four figures are null together: the month has nothing to measure. */
  expired: number | null;
  renewed: number | null;
  lost: number | null;
  /** Renewed / expired, 0 to 1. */
  rate: number | null;
}

export interface LostMember {
  memberId: string;
  name: string;
  phone: string | null;
  planName: string;
  /** YYYY-MM-DD. */
  expiryDate: string;
  /** Has since taken a later time-based membership; still lost in the month. */
  cameBack: boolean;
}

// The server client is untyped here; these mirror the two functions' rows in packages/types database.ts.
interface RenewalMonthRow {
  month: string;
  in_progress: boolean;
  provisional: boolean;
  expired_members: number | null;
  renewed_members: number | null;
  lost_members: number | null;
  renewal_rate: number | null;
}

interface LostMemberRow {
  member_id: string;
  member_name: string;
  phone: string | null;
  plan_name: string;
  expiry_date: string;
  came_back: boolean;
  total_count: number;
}

/** The last 12 months, oldest first. */
export async function getRenewalMonths(): Promise<{ data: RenewalMonth[] | null; error: AppError | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gym_renewal_months");
  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  return {
    data: ((data ?? []) as RenewalMonthRow[]).map((row) => ({
      month: row.month,
      inProgress: row.in_progress,
      provisional: row.provisional,
      expired: row.expired_members,
      renewed: row.renewed_members,
      lost: row.lost_members,
      rate: row.renewal_rate,
    })),
    error: null,
  };
}

/**
 * One page of the members lost in `month` (YYYY-MM-DD, any day of it); without a month, the latest month with a lost
 * member. A database page, so `max_rows` cannot cut the list silently.
 */
export async function getLostMembers({
  month,
  page,
  pageSize,
}: {
  month?: string;
  page: number;
  pageSize: number;
}): Promise<{ data: { rows: LostMember[]; total: number } | null; error: AppError | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gym_lost_members", {
    p_month: month,
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize,
  });
  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  const rows = (data ?? []) as LostMemberRow[];
  return {
    data: {
      rows: rows.map((row) => ({
        memberId: row.member_id,
        name: row.member_name,
        phone: row.phone,
        planName: row.plan_name,
        expiryDate: row.expiry_date,
        cameBack: row.came_back,
      })),
      total: rows[0]?.total_count ?? 0,
    },
    error: null,
  };
}

// Story 40.2: who stopped coming. The rule lives in the database (0203), behind the same role and gym checks.

export interface AbsentPerson {
  memberId: string;
  name: string;
  phone: string | null;
  /** YYYY-MM-DD; null when never seen. */
  lastVisit: string | null;
  /** YYYY-MM-DD; null for a pay-per-session guest, who has none. */
  expiryDate: string | null;
}

interface AbsentRow {
  /** Null on the one row that says the gym has no check-in yet. */
  member_id: string | null;
  member_name: string;
  phone: string | null;
  last_visit: string | null;
  expiry_date?: string;
  total_count: number;
}

type AbsentPage = Promise<{
  /** `noCheckIns`: the gym has no recorded member check-in, so nobody can be listed. */
  data: { rows: AbsentPerson[]; total: number; noCheckIns: boolean } | null;
  error: AppError | null;
}>;

async function getAbsentPage(
  fn: "gym_absent_members" | "gym_absent_guests",
  { page, pageSize }: { page: number; pageSize: number },
): AbsentPage {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, { p_limit: pageSize, p_offset: (page - 1) * pageSize });
  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  const all = (data ?? []) as AbsentRow[];
  const rows = all.filter((row): row is AbsentRow & { member_id: string } => row.member_id !== null);
  return {
    data: {
      noCheckIns: rows.length < all.length,
      rows: rows.map((row) => ({
        memberId: row.member_id,
        name: row.member_name,
        phone: row.phone,
        lastVisit: row.last_visit,
        expiryDate: row.expiry_date ?? null,
      })),
      total: rows[0]?.total_count ?? 0,
    },
    error: null,
  };
}

/** One page of the paid members who no longer come, longest absent first. */
export async function getAbsentMembers(args: { page: number; pageSize: number }): AbsentPage {
  return getAbsentPage("gym_absent_members", args);
}

/** One page of the pay-per-session guests who stopped coming, longest absent first. */
export async function getAbsentGuests(args: { page: number; pageSize: number }): AbsentPage {
  return getAbsentPage("gym_absent_guests", args);
}

// Story 40.3: revenue by month. The rule (what counts, the refunds, the same days of last month) lives in the database
// (0204), behind the same role and gym checks. Money is one row per month and currency, never summed across them.

export interface RevenueMonth {
  /** First day of the gym-local month, YYYY-MM-DD. */
  month: string;
  currency: string;
  inProgress: boolean;
  /** The figures are null together: the month is before the gym's first record. */
  memberships: number | null;
  registrationFees: number | null;
  sessions: number | null;
  /** Before refunds. */
  revenue: number | null;
  refunds: number | null;
  net: number | null;
  payingMembers: number | null;
  /** Null also when nobody paid in the month. */
  perPayingMember: number | null;
  /** The three comparison fields are set on the running month only. YYYY-MM-DD. */
  toDay: string | null;
  previousToDay: string | null;
  /** Net of the previous month up to `previousToDay`; null when it is before the gym's first record. */
  previousNet: number | null;
}

interface RevenueMonthRow {
  month: string;
  currency: string;
  in_progress: boolean;
  memberships: number | null;
  registration_fees: number | null;
  sessions: number | null;
  revenue: number | null;
  refunds: number | null;
  net: number | null;
  paying_members: number | null;
  revenue_per_paying_member: number | null;
  to_day: string | null;
  previous_to_day: string | null;
  previous_net: number | null;
}

/** The last 12 months, oldest first, one row per month and currency. */
export async function getRevenueMonths(): Promise<{ data: RevenueMonth[] | null; error: AppError | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gym_revenue_months");
  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  return {
    data: ((data ?? []) as RevenueMonthRow[]).map((row) => ({
      month: row.month,
      currency: row.currency,
      inProgress: row.in_progress,
      memberships: row.memberships,
      registrationFees: row.registration_fees,
      sessions: row.sessions,
      revenue: row.revenue,
      refunds: row.refunds,
      net: row.net,
      payingMembers: row.paying_members,
      perPayingMember: row.revenue_per_paying_member,
      toDay: row.to_day,
      previousToDay: row.previous_to_day,
      previousNet: row.previous_net,
    })),
    error: null,
  };
}

// Story 40.4: busy days and hours. The window, the divisor and what counts live in the database (0205), behind the same
// role and gym checks.

export type BusyWeeks = 4 | 12;

export interface BusyTimes {
  /** Finished weeks the averages are divided by; less than asked for a new gym, 0 when none has finished. */
  weeks: number;
  /** First and last day of the window, YYYY-MM-DD; null when `weeks` is 0. */
  from: string | null;
  to: string | null;
  /** Only the weekday and hour pairs with a visit. `day`: 1 is Monday, 7 is Sunday. `hour`: 0 to 23, gym-local. */
  cells: { day: number; hour: number; average: number }[];
}

interface BusyTimesRow {
  weeks: number;
  from_day: string | null;
  to_day: string | null;
  isodow: number | null;
  hour: number | null;
  average: number | null;
}

export async function getBusyTimes(weeks: BusyWeeks): Promise<{ data: BusyTimes | null; error: AppError | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gym_busy_times", { p_weeks: weeks });
  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  // The database always sends the window, on a row of its own when there is no visit.
  const rows = (data ?? []) as BusyTimesRow[];
  return {
    data: {
      weeks: rows[0]?.weeks ?? 0,
      from: rows[0]?.from_day ?? null,
      to: rows[0]?.to_day ?? null,
      cells: rows.flatMap((row) =>
        row.isodow === null || row.hour === null || row.average === null
          ? []
          : [{ day: row.isodow, hour: row.hour, average: row.average }],
      ),
    },
    error: null,
  };
}
