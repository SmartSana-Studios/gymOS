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
