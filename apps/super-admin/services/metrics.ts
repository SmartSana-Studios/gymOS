import { createClient } from "@/lib/supabase/server";
import { type AppError } from "@gymos/types";
import { mapAndLog } from "@/services/gyms";

/** Amounts keyed by currency code. Never added across currencies. */
export type AmountByCurrency = Record<string, number>;

export interface RecordedMoney {
  cash: number;
  mobileMoney: number;
  bankTransfer: number;
}

export interface PlatformMetrics {
  totalGyms: number;
  totalMembers: number;
  /** All-time verified, non-voided payments per currency; `null` when there is no money at all. */
  totalPaymentsProcessed: AmountByCurrency | null;
  activeGyms: number;
  suspendedGyms: number;
  deactivatedGyms: number;
  totalStaff: number;
  /** Gyms left out of every figure above (Story 39.1). */
  excludedGyms: number;
}

/** SA-05 Platform Metrics. Calls the platform_metrics() SECURITY DEFINER
 * RPC (0011 migration) rather than querying gyms/members/payments
 * directly -- that function is the one place aggregate-only access to
 * every gym's data is granted without broadening any row-level SELECT
 * policy (see migration comments). */
export async function getPlatformMetrics(): Promise<{
  data: PlatformMetrics | null;
  error: AppError | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("platform_metrics").maybeSingle();

  if (error || !data) {
    return { data: null, error: await mapAndLog(error) };
  }

  // The Supabase client factories in this app aren't parameterized with the
  // generated `Database` type (established convention -- see the same
  // `as unknown as` casts in services/gyms.ts for embedded-select shapes),
  // so `rpc()`'s return type doesn't resolve to platform_metrics()'s real
  // column shape without an explicit cast here.
  const row = data as unknown as {
    total_gyms: number;
    total_members: number;
    total_payments_processed: AmountByCurrency | null;
    active_gyms: number;
    suspended_gyms: number;
    deactivated_gyms: number;
    total_staff: number;
    excluded_gyms: number;
  };

  return {
    data: {
      totalGyms: Number(row.total_gyms),
      totalMembers: Number(row.total_members),
      // A database still on the old single total returns a number: no currency to name.
      totalPaymentsProcessed:
        row.total_payments_processed && typeof row.total_payments_processed === "object" ? row.total_payments_processed : null,
      activeGyms: Number(row.active_gyms),
      suspendedGyms: Number(row.suspended_gyms),
      deactivatedGyms: Number(row.deactivated_gyms),
      totalStaff: Number(row.total_staff),
      excludedGyms: Number(row.excluded_gyms),
    },
    error: null,
  };
}

export interface JobFailure {
  id: string;
  jobName: string;
  startedAt: string;
  finishedAt: string | null;
  // Named `errorMessage`, not `error` -- this sits inside the `data` array of
  // a `{ data, error }` result tuple; a same-named `error` field one level
  // down from the tuple's own `error: AppError | null` is a readability trap
  // for a caller doing `const { error } = await getRecentJobFailures()`.
  errorMessage: string | null;
}

/** Story 3.1: recent pg_cron job failures, for the metrics page's
 * job-failure alert (AC #4). Calls the super_admin_job_failures()
 * SECURITY DEFINER RPC (0021 migration) -- same pattern as
 * getPlatformMetrics() above, since job_runs itself stays RLS-deny-all
 * with zero policies (Story 1.4). */
export async function getRecentJobFailures(): Promise<{
  data: JobFailure[] | null;
  error: AppError | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("super_admin_job_failures");

  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }

  const rows = (data ?? []) as unknown as {
    id: string;
    job_name: string;
    started_at: string;
    finished_at: string | null;
    error: string | null;
  }[];

  return {
    data: rows.map((row) => ({
      id: row.id,
      jobName: row.job_name,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      errorMessage: row.error,
    })),
    error: null,
  };
}

/** The figures that exist for a single gym as well as for the platform (Story 39.4). */
export type GymMonth = Pick<
  MonthlyUsage,
  | "month"
  | "inProgress"
  | "weeklyTrainingMembers"
  | "visitsPerActiveMember"
  | "membersAdded"
  | "staffAdded"
  | "memberRetention"
  | "subscriptionPayments"
  | "moneyRecorded"
  | "refunds"
>;

/** One month of Story 39.2's usage figures. `null` means "no data", never zero. */
export interface MonthlyUsage {
  /** First day of the month, `YYYY-MM-DD`. */
  month: string;
  inProgress: boolean;
  weeklyTrainingMembers: number | null;
  activeGyms: number | null;
  visitsPerActiveMember: number | null;
  membersAdded: number | null;
  staffAdded: number | null;
  /** Share from 0 to 1. */
  memberRetention: number | null;
  /** Share from 0 to 1. */
  gymRetention: number | null;
  /** Verified subscription payments gyms made to GymOS, by month paid. */
  subscriptionPayments: AmountByCurrency | null;
  /** Payments recorded for gyms: the gyms' money, not GymOS revenue. */
  moneyRecorded: Record<string, RecordedMoney> | null;
  /** Refunds made in the month, not subtracted from the figures above. */
  refunds: AmountByCurrency | null;
  activeCities: number | null;
  /** Gyms with a visit in the month and no city. */
  gymsWithoutCity: number | null;
  /** All-time summary, the same on every month. */
  medianDaysToFirstVisit: number | null;
  /** All-time summary, the same on every month. */
  gymsWithoutVisit: number | null;
  /** When the stored figures were computed. */
  computedAt: string;
}

/** The last 12 months, oldest first, as last stored (hourly), from the
 * platform_monthly_usage() SECURITY DEFINER RPC (0199 migration): aggregates
 * only, super admin only. */
export async function getMonthlyUsage(): Promise<{
  data: MonthlyUsage[] | null;
  error: AppError | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("platform_monthly_usage");

  if (error || !data) {
    return { data: null, error: await mapAndLog(error) };
  }

  const rows = data as unknown as (GymMonthRow & {
    active_gyms: number | null;
    gym_retention: number | null;
    computed_at: string;
    active_cities: number | null;
    gyms_without_city: number | null;
    median_days_to_first_visit: number | null;
    gyms_without_visit: number | null;
  })[];

  return {
    data: rows.map((row) => ({
      ...toGymMonth(row),
      activeGyms: figure(row.active_gyms),
      gymRetention: figure(row.gym_retention),
      computedAt: row.computed_at,
      activeCities: figure(row.active_cities),
      gymsWithoutCity: figure(row.gyms_without_city),
      medianDaysToFirstVisit: figure(row.median_days_to_first_visit),
      gymsWithoutVisit: figure(row.gyms_without_visit),
    })),
    error: null,
  };
}

/** The columns a platform month and a single gym's month share. */
interface GymMonthRow {
  month: string;
  in_progress: boolean;
  weekly_training_members: number | null;
  visits_per_active_member: number | null;
  members_added: number | null;
  staff_added: number | null;
  member_retention: number | null;
  subscription_payments: AmountByCurrency | null;
  money_recorded: Record<string, { cash: number; mobile_money: number; bank_transfer: number }> | null;
  refunds: AmountByCurrency | null;
}

// Number(null) is 0, which would turn "no data" into a figure.
// An older database does not return the newer columns at all.
const figure = (value: number | null | undefined) => (value === null || value === undefined ? null : Number(value));

function toGymMonth(row: GymMonthRow): GymMonth {
  return {
    month: row.month,
    inProgress: row.in_progress,
    weeklyTrainingMembers: figure(row.weekly_training_members),
    visitsPerActiveMember: figure(row.visits_per_active_member),
    membersAdded: figure(row.members_added),
    staffAdded: figure(row.staff_added),
    memberRetention: figure(row.member_retention),
    subscriptionPayments: row.subscription_payments ?? null,
    moneyRecorded: !row.money_recorded
      ? null
      : Object.fromEntries(
        Object.entries(row.money_recorded).map(([currency, m]) => [
          currency,
          { cash: m.cash, mobileMoney: m.mobile_money, bankTransfer: m.bank_transfer },
        ]),
      ),
    refunds: row.refunds ?? null,
  };
}

export interface GymTrends {
  /** Oldest first. */
  months: GymMonth[];
  /** Whole days from the gym's creation to its first member visit. */
  daysToFirstVisit: number | null;
  /** `YYYY-MM-DD`; `null` when no member has ever visited. */
  lastVisitDay: string | null;
}

/** Story 39.4: one gym's last 12 months, computed live by the gym_monthly_trends()
 * SECURITY DEFINER RPC (0201 migration): aggregates only, super admin only.
 * `data` is null for a gym that does not exist. */
export async function getGymTrends(gymId: string): Promise<{
  data: GymTrends | null;
  error: AppError | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gym_monthly_trends", { p_gym_id: gymId });

  if (error || !data) {
    return { data: null, error: await mapAndLog(error) };
  }

  const rows = data as unknown as (GymMonthRow & { days_to_first_visit: number | null; last_visit_day: string | null })[];
  if (rows.length === 0) return { data: null, error: null };

  return {
    data: {
      months: rows.map(toGymMonth),
      daysToFirstVisit: figure(rows[0].days_to_first_visit),
      lastVisitDay: rows[0].last_visit_day,
    },
    error: null,
  };
}
