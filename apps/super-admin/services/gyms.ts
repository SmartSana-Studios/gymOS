import { createClient } from "@/lib/supabase/server";
import { gymIdSchema, mapSupabaseError, parsePageSize, type AppError } from "@gymos/types";
import { getRequestLocale } from "@/lib/i18n/get-request-locale";
import { getServerTranslation } from "@/lib/i18n/get-server-translation";
import type { Locale } from "@/lib/i18n/config";

/**
 * `mapSupabaseError` is a pure mapping utility in `packages/types` (no
 * console/logging -- that package targets ES2022 only, no DOM/Node lib, and
 * is consumed by non-Node environments too). Application code is
 * responsible for logging the original error when it maps to the generic
 * "unknown" fallback, since otherwise the original error is lost and
 * production failures become undebuggable.
 *
 * Async since Story 1.10: resolves the caller's locale (`getRequestLocale`)
 * once here rather than threading a `locale` parameter through every
 * Server Action/service function call chain in the app -- every existing
 * call site just gains an `await`.
 */
/** Shared by every "gym row not found" branch below (Review finding: these
 * were hardcoded English literals, invisible to both the ESLint gate -- a
 * plain object literal in a .ts file, not JSX -- and AC #3). */
async function gymNotFoundError(): Promise<AppError> {
  const { t } = await getServerTranslation(await getRequestLocale());
  return { code: "not_found", message: t("gyms.errors.gymNotFound") };
}

export async function mapAndLog(rawError: unknown): Promise<AppError> {
  const locale = await getRequestLocale();
  const mapped = mapSupabaseError(rawError, locale);
  if (mapped.code === "unknown") {
    console.error("[mapSupabaseError] unmapped error", rawError);
  }
  return mapped;
}

export interface GymListRow {
  id: string;
  name: string;
  status: string;
  category: string;
  createdAt: string;
  tierName: string;
  ownerName: string | null;
  ownerPhone: string | null;
  /** Story 39.4: `YYYY-MM-DD`; `null` when no member has ever visited, absent when it could not be read. */
  lastVisitDay?: string | null;
  /** Story 39.1: left out of every platform figure. */
  excludedFromMetrics?: boolean;
}

export interface TierOption {
  id: string;
  name: string;
}

const GYM_LIST_PAGE_SIZE = 5;

export interface ListGymsParams {
  page?: number; // 1-indexed
  pageSize?: number; // validated against PAGE_SIZE_OPTIONS, else GYM_LIST_PAGE_SIZE
  search?: string;
  status?: "active" | "suspended" | "deactivated";
}

export interface GymListPage {
  rows: GymListRow[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * SA-02 Gym List: every gym, its tier, and its owner's name/phone, with
 * search/status filter/pagination (Story 1.5's own code review flagged
 * pagination as a deferred gap, explicitly assigned to this story).
 * `pageSize` (5) is a query default independent of the loading skeleton's
 * 5-row display convention -- those are separate concerns.
 */
export async function listGyms(
  params: ListGymsParams = {},
): Promise<{
  data: GymListPage | null;
  error: AppError | null;
}> {
  const supabase = await createClient();
  const page =
    params.page && Number.isInteger(params.page) && params.page > 0 ? params.page : 1;
  const pageSize = parsePageSize(params.pageSize, GYM_LIST_PAGE_SIZE);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("gyms")
    .select(
      `id, name, status, category, created_at, excluded_from_metrics,
       tiers ( name ),
       members!members_gym_id_fkey ( name, phone, role )`,
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.search) {
    // Escape ilike's wildcard characters ('%', '_') and the escape
    // character itself ('\') -- otherwise a literal backslash in the
    // search term corrupts the pattern instead of matching literally.
    const escaped = params.search.replace(/[\\%_]/g, (char) => `\\${char}`);
    query = query.ilike("name", `%${escaped}%`);
  }
  if (params.status) {
    query = query.eq("status", params.status);
  }

  const { data, error, count } = await query;

  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }

  const rows: GymListRow[] = (data ?? []).map((gym) => {
    // `members` is pre-filtered by the "super_admin_read_owner_members" RLS
    // policy to role='owner' rows only, but select() still returns an array
    // under a to-many relationship -- find the owner explicitly rather than
    // assuming index 0.
    const owner = (
      gym.members as unknown as {
        name: string;
        phone: string | null;
        role: string;
      }[]
    ).find((m) => m.role === "owner");

    return {
      id: gym.id,
      name: gym.name,
      status: gym.status,
      category: gym.category,
      createdAt: gym.created_at,
      tierName:
        (gym.tiers as unknown as { name: string } | null)?.name ?? "—",
      ownerName: owner?.name ?? null,
      ownerPhone: owner?.phone ?? null,
      excludedFromMetrics: gym.excluded_from_metrics,
    };
  });

  // Story 39.4. A failure leaves the column unknown; it never takes the list down.
  if (rows.length > 0) {
    const { data: visits, error: visitsError } = await supabase.rpc("gym_last_visits", {
      p_gym_ids: rows.map((row) => row.id),
    });
    if (visitsError) {
      await mapAndLog(visitsError);
    } else {
      const byGym = new Map(
        ((visits ?? []) as { gym_id: string; last_visit_day: string | null }[]).map((v) => [v.gym_id, v.last_visit_day]),
      );
      for (const row of rows) row.lastVisitDay = byGym.get(row.id);
    }
  }

  return {
    data: { rows, total: count ?? 0, page, pageSize },
    error: null,
  };
}

export interface GymDetail {
  id: string;
  name: string;
  status: string;
  category: string;
  createdAt: string;
  tierId: string;
  tierName: string;
  tierMemberCap: number | null;
  memberCapOverride: number | null;
  ownerName: string | null;
  ownerPhone: string | null;
  memberCount: number;
  /** Story 39.1: left out of every platform figure. */
  excludedFromMetrics: boolean;
}

/**
 * SA-03 Gym Detail. The member count goes through the gym_member_count()
 * RPC (0011 migration), not a direct `SELECT count(*) FROM members` -- the
 * only members SELECT policy for Super Admin is role='owner'-scoped (Story
 * 1.5), so a direct count query would be silently filtered by RLS. The
 * RPC's SECURITY DEFINER is what makes the real count reachable without
 * broadening that policy.
 *
 * `escalated` (Story 1.7) is deliberately NOT computed here -- it used to be
 * a third `Promise.all` branch calling `auth.getUser()` (a network round
 * trip to the Auth server, unlike this app's established `getClaims()`
 * convention) plus its own `audit_log` query. That query duplicated
 * `listGymAuditTrail`'s (page.tsx already fetches the gym's full audit
 * trail separately), swallowed its own error indistinguishably from "not
 * escalated", and an unguarded `getUser()` throw could reject this whole
 * `Promise.all`. Story 1.15 gave the grant a real lifecycle, so the caller
 * now gets it from `getActiveEscalationForCurrentActor()` below -- which
 * keeps every one of those properties (own function, `getClaims()`, error
 * distinguishable from "not escalated") while being able to see expiry and
 * revocation, which an audit-trail derivation structurally cannot.
 */
export async function getGymDetail(gymId: string): Promise<{
  data: GymDetail | null;
  error: AppError | null;
}> {
  if (!gymIdSchema.safeParse(gymId).success) {
    return { data: null, error: null };
  }

  const supabase = await createClient();

  const [{ data: gym, error: gymError }, { data: memberCount, error: countError }] =
    await Promise.all([
      supabase
        .from("gyms")
        .select(
          `id, name, status, category, created_at, tier_id, member_cap_override, excluded_from_metrics,
           tiers ( name, member_cap ),
           members!members_gym_id_fkey ( name, phone, role )`,
        )
        .eq("id", gymId)
        .maybeSingle(),
      supabase.rpc("gym_member_count", { p_gym_id: gymId }),
    ]);

  if (gymError || countError) {
    return { data: null, error: await mapAndLog(gymError ?? countError) };
  }
  if (!gym) {
    return { data: null, error: null };
  }

  const owner = (
    gym.members as unknown as { name: string; phone: string | null; role: string }[]
  ).find((m) => m.role === "owner");
  const tier = gym.tiers as unknown as { name: string; member_cap: number | null } | null;

  return {
    data: {
      id: gym.id,
      name: gym.name,
      status: gym.status,
      category: gym.category,
      createdAt: gym.created_at,
      tierId: gym.tier_id,
      tierName: tier?.name ?? "—",
      tierMemberCap: tier?.member_cap ?? null,
      memberCapOverride: gym.member_cap_override,
      ownerName: owner?.name ?? null,
      ownerPhone: owner?.phone ?? null,
      memberCount: Number(memberCount ?? 0),
      excludedFromMetrics: gym.excluded_from_metrics,
    },
    error: null,
  };
}

export interface AuditTrailEntry {
  id: string;
  actorId: string | null;
  actorDisplayName: string;
  actionType: string;
  /**
   * The subject of the entry, not its author. Selected as of the Story 1.15
   * review: `gym_data_escalation_revoked` rows carry the REVOKED admin here
   * (0085:257), and without it the trail rendered "Revoked a Super Admin's
   * gym data access" with nothing saying whose -- ambiguous by construction
   * once a gym has more than one holder, in a table that can never be
   * corrected (0007:108).
   */
  targetEntityId: string | null;
  targetEntityType: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

const AUDIT_TRAIL_MAX_ROWS = 200;

/**
 * SA-03's "Audit trail" tab: this gym's audit_log history (every action
 * type, not just escalations -- Dev Notes Open Question 2), newest first,
 * capped at `AUDIT_TRAIL_MAX_ROWS`. No date-range/actor filter, unlike Epic
 * 7's fuller AD-12 page. `actorId` is selected (not just
 * `actorDisplayName`) so the caller can tell its own entries apart from
 * other admins' -- it backed Story 1.7's `escalated` derivation (gone as of
 * 1.15, see `getActiveEscalationForCurrentActor`) and still backs page.tsx's
 * redaction of other admins' escalation reasons.
 */
export async function listGymAuditTrail(gymId: string): Promise<{
  data: AuditTrailEntry[] | null;
  error: AppError | null;
}> {
  if (!gymIdSchema.safeParse(gymId).success) {
    return { data: null, error: null };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("audit_log")
    .select(
      "id, actor_id, actor_display_name, action_type, target_entity_id, target_entity_type, metadata, created_at",
    )
    .eq("gym_id", gymId)
    .order("created_at", { ascending: false })
    .limit(AUDIT_TRAIL_MAX_ROWS);

  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }

  const rows: AuditTrailEntry[] = (data ?? []).map((row) => ({
    id: row.id,
    actorId: row.actor_id,
    actorDisplayName: row.actor_display_name,
    actionType: row.action_type,
    targetEntityId: row.target_entity_id,
    targetEntityType: row.target_entity_type,
    metadata: (row.metadata as Record<string, unknown>) ?? {},
    createdAt: row.created_at,
  }));

  return { data: rows, error: null };
}

export interface ActiveEscalation {
  /**
   * ONE ENTRY PER HOLDER, not per grant -- so the holder's id is the identity
   * of the row (and its React key). See `listActiveEscalations` for why.
   */
  actorId: string;
  actorDisplayName: string;
  /**
   * How many separate live grants this holder currently has. Repeat
   * escalation is legitimate (0085:176-182) and revoking takes them all, so
   * the count is shown rather than silently collapsed.
   */
  grantCount: number;
  /** Earliest live grant: when this holder's current run of access began. */
  grantedAt: string;
  /** Latest deadline: when their access actually ends. */
  expiresAt: string;
}

/**
 * SA-03's "Active data access" list (Story 1.15 AC #3): every Super Admin
 * currently holding a live grant on this gym, so any other Super Admin can
 * see who has access and revoke it. Platform-wide by design -- the
 * `super_admin_read_gym_data_escalations` policy (0085) is deliberately not
 * scoped to `actor_id = auth.uid()`, since a list that only ever showed you
 * your own grant could not back a revoke action at all.
 *
 * Goes through the `list_active_gym_data_escalations` RPC (0086) rather than
 * querying the table directly, for two reasons the Story 1.15 review found:
 *
 *  1. THE CLOCK. This filter used `new Date().toISOString()` -- the Next.js
 *     server's clock -- while RLS compares `expires_at` against Postgres
 *     `now()`. Any skew made the list disagree with what RLS actually
 *     permits: a grant omitted here could not be revoked from the UI while it
 *     was still granting reads. The RPC compares on the one clock that
 *     decides.
 *
 *  2. ONE ROW PER HOLDER. Repeat escalation inserts a new grant row every
 *     time (0085:176-182) while `revoke_gym_data_access()` revokes every
 *     active grant for the (gym, actor) pair. A per-grant list therefore
 *     showed one admin as N identical rows where revoking any one silently
 *     revoked all N, and let a single admin's repeat escalations push other
 *     admins' live grants past the row cap and out of reach of the only UI
 *     that can revoke them. The RPC groups by actor.
 *
 * The holder's display name still comes from the grant's audit_log rows, NOT
 * from a join to `public.users`: there is no Super Admin SELECT policy on
 * that table (only 0015's `self_read_own_user`), so a join would silently
 * return null for every holder but yourself. `audit_log.actor_display_name`
 * is denormalized at write time precisely so an identity survives
 * independently (0007). Matched on `actor_id` rather than the grant id,
 * since the list is now per-holder; the newest escalation row wins.
 *
 * The 'Unknown User' fallback is now an i18n key, not a hard-coded English
 * string in a rendered path. Note that it is also no longer the ordinary
 * case: 0086 backfills `users.display_name` for existing Super Admins and
 * `provision-super-admin.mjs` sets it for new ones, so a real name is
 * expected here. Audit rows written BEFORE that backfill keep the literal
 * 'Unknown User' that `log_audit_event()` stored (0007:184) -- audit_log is
 * append-only and is deliberately not rewritten.
 */
export async function listActiveEscalations(gymId: string): Promise<{
  data: ActiveEscalation[] | null;
  error: AppError | null;
}> {
  if (!gymIdSchema.safeParse(gymId).success) {
    return { data: null, error: null };
  }

  const supabase = await createClient();
  // Annotated explicitly: this app's Supabase clients are constructed without
  // the `Database` generic (lib/supabase/server.ts), so a set-returning rpc()
  // yields no row type to infer from. Mirrors 0086's RETURNS TABLE columns.
  const { data: grants, error } = await supabase.rpc("list_active_gym_data_escalations", {
    p_gym_id: gymId,
  });
  const activeGrants = (grants ?? []) as {
    actor_id: string;
    grant_count: number;
    granted_at: string;
    expires_at: string;
  }[];

  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  if (activeGrants.length === 0) {
    return { data: [], error: null };
  }

  const { data: auditRows, error: auditError } = await supabase
    .from("audit_log")
    .select("actor_id, actor_display_name, created_at")
    .eq("gym_id", gymId)
    .eq("action_type", "gym_data_escalation")
    .in(
      "actor_id",
      activeGrants.map((grant) => grant.actor_id),
    )
    .order("created_at", { ascending: false });

  if (auditError) {
    return { data: null, error: await mapAndLog(auditError) };
  }

  // Ordered newest-first above, so the first row seen for an actor is their
  // most recent escalation -- and therefore the freshest name recorded for
  // them. `Map.set` would let older rows overwrite it; this does not.
  const nameByActorId = new Map<string, string>();
  for (const row of auditRows ?? []) {
    if (row.actor_id && !nameByActorId.has(row.actor_id)) {
      nameByActorId.set(row.actor_id, row.actor_display_name);
    }
  }

  const { t } = await getServerTranslation(await getRequestLocale());

  const rows: ActiveEscalation[] = activeGrants.map((grant) => ({
    actorId: grant.actor_id,
    actorDisplayName: nameByActorId.get(grant.actor_id) ?? t("gyms.dataAccess.unknownHolder"),
    grantCount: grant.grant_count,
    grantedAt: grant.granted_at,
    expiresAt: grant.expires_at,
  }));

  return { data: rows, error: null };
}

/**
 * Backs the page's own escalated/not-escalated state and its expiry
 * countdown (Story 1.15). Replaces Story 1.7's audit-trail-derived
 * `escalated` boolean, which could not see expiry or revocation.
 *
 * This is deliberately NOT the deleted `isGymDataAccessEscalated()` coming
 * back (see this file's `getGymDetail` note for why that one went): it
 * queries the grant table rather than `audit_log`, it uses `getClaims()`
 * (a local JWT decode) rather than `getUser()`'s network round trip, and --
 * the reason that function was genuinely unsafe -- it distinguishes a real
 * failure from "not escalated" in its return type instead of collapsing
 * both into `false`. A caller that treats an error as "not escalated" would
 * hide the section behind what looks like a lapsed grant; a caller that
 * treats "not escalated" as an error would break the ordinary first visit.
 */
export async function getActiveEscalationForCurrentActor(gymId: string): Promise<{
  data: { expiresAt: string } | null;
  error: AppError | null;
}> {
  if (!gymIdSchema.safeParse(gymId).success) {
    return { data: null, error: null };
  }

  const supabase = await createClient();

  // Goes through `get_active_escalation_expiry` (0086) rather than filtering
  // here. This used `new Date().toISOString()` -- the Next.js server's clock
  // -- while RLS compares against Postgres `now()`; skew between the two made
  // the "Access granted -- expires {time}" indicator disagree with what RLS
  // actually permits at the boundary, in either direction. The RPC derives
  // the actor from `auth.uid()` on the same clock and in the same place the
  // access decision is made, which also drops the getClaims() round trip.
  //
  // It returns the LATEST deadline, not the latest grant: repeat escalation
  // is allowed (0085 inserts a new row every time), so an actor can hold
  // several live grants at once, and the one that decides when their access
  // actually ends is the one expiring last -- which is what the RLS `exists`
  // predicate effectively agrees with.
  const { data, error } = await supabase.rpc("get_active_escalation_expiry", {
    p_gym_id: gymId,
  });

  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  if (!data) {
    return { data: null, error: null };
  }

  return { data: { expiresAt: data }, error: null };
}

export interface GymMemberRow {
  id: string;
  name: string;
  phone: string | null;
  role: string;
  joinDate: string;
  deactivatedAt: string | null;
}

export interface GymMemberPage {
  rows: GymMemberRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** AD-03's stated page size (EXPERIENCE.md:1100). */
export const GYM_MEMBER_LIST_PAGE_SIZE = 5;

/**
 * Story 1.14 AC #2: every member at every role (not just `owner`), once
 * escalated. This function does NOT check whether the caller is escalated,
 * and must not -- `super_admin_escalated_read_members` (0012, rewritten by
 * 0085/0086) is the sole reason a Super Admin session ever sees a non-owner
 * row here; RLS is the authorization, this is just the query (Dev Notes ->
 * Critical Guardrails #1/#2). The caller (`page.tsx`) decides *whether* to
 * call this at all, as defence in depth for AC #1 -- but RLS is what
 * actually stops the data, so calling this for a non-escalated actor is safe
 * (it returns zero rows), just wasteful.
 *
 * Column allow-list is deliberate (Dev Notes -> Data Minimization): every
 * other `members` column -- `email`, `dob`, `emergency_contact`,
 * `height_cm`, `starting_weight_kg`, `photo_url`, `goal`,
 * `experience_level`, `user_id` -- exists on this table and is equally
 * readable once escalated. FR-072 authorizes support escalation, not a full
 * profile export.
 *
 * `join_date desc, id desc`: `join_date` is a `date`, not a timestamp, so
 * same-day joins would otherwise page non-deterministically -- the `id`
 * tiebreak is required, not decorative.
 *
 * No Actor/display-name column: there is no Super Admin SELECT policy on
 * `public.users` (Dev Notes -> Scope Boundary), so a join would silently
 * return null for every row.
 */
export async function listGymMembers(
  gymId: string,
  { page, pageSize: rawPageSize }: { page: number; pageSize?: number },
): Promise<{
  data: GymMemberPage | null;
  error: AppError | null;
}> {
  if (!gymIdSchema.safeParse(gymId).success) {
    return { data: null, error: null };
  }

  const supabase = await createClient();
  const resolvedPage = Number.isInteger(page) && page > 0 ? page : 1;
  const pageSize = parsePageSize(rawPageSize, GYM_MEMBER_LIST_PAGE_SIZE);
  const from = (resolvedPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } = await supabase
    .from("members")
    .select("id, name, phone, role, join_date, deactivated_at", { count: "exact" })
    .eq("gym_id", gymId)
    .neq("role", "support")
    .order("join_date", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);

  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }

  const rows: GymMemberRow[] = (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    role: row.role,
    joinDate: row.join_date,
    deactivatedAt: row.deactivated_at,
  }));

  return {
    data: { rows, total: count ?? 0, page: resolvedPage, pageSize },
    error: null,
  };
}

export interface GymPaymentRow {
  id: string;
  amount: number;
  currency: string;
  method: string;
  status: string;
  createdAt: string;
  reason: string | null;
  memberName: string | null;
}

export interface GymPaymentPage {
  rows: GymPaymentRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** AD-09's stated page size (EXPERIENCE.md:1314). */
export const GYM_PAYMENT_LIST_PAGE_SIZE = 5;

/**
 * Story 1.14 AC #3, same posture as `listGymMembers` above: no escalation
 * check here, RLS (`super_admin_escalated_read_payments`) is the real gate.
 *
 * The member's name comes via a nested `members ( name )` embed -- the FK
 * `payments.member_id -> members.id` makes this one round trip rather than a
 * second query, and `members` is readable under the same escalation grant.
 * PostgREST returns this as a single object (payments.member_id -> exactly
 * one member), the same shape `getGymDetail`'s `tiers ( name )` embed
 * already uses (`:214`), not an array.
 *
 * No Actor column, no `actor_id` selected: resolving it to a display name
 * needs a `public.users` read, and there is no Super Admin SELECT policy on
 * that table -- it would silently return null for every row. AD-09's own
 * Actor column is a gym-admin-side feature backed by different policies.
 *
 * `method` is rendered as the raw stored value, never mapped through a
 * closed enum: `payments.method` is `text`, not an enum (0036 widened it and
 * dropped the `payment_method` enum), so an exhaustive label map would
 * silently go stale the moment a new method value is written.
 */
export async function listGymPayments(
  gymId: string,
  { page, pageSize: rawPageSize }: { page: number; pageSize?: number },
): Promise<{
  data: GymPaymentPage | null;
  error: AppError | null;
}> {
  if (!gymIdSchema.safeParse(gymId).success) {
    return { data: null, error: null };
  }

  const supabase = await createClient();
  const resolvedPage = Number.isInteger(page) && page > 0 ? page : 1;
  const pageSize = parsePageSize(rawPageSize, GYM_PAYMENT_LIST_PAGE_SIZE);
  const from = (resolvedPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error, count } = await supabase
    .from("payments")
    .select("id, amount, currency, method, status, created_at, reason, members ( name )", {
      count: "exact",
    })
    .eq("gym_id", gymId)
    // A voided registration fee is a record kept for audit that never counted as
    // money (0101); the list, its total and the revenue figures must agree.
    .is("voided_at", null)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);

  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }

  const rows: GymPaymentRow[] = (data ?? []).map((row) => ({
    id: row.id,
    amount: row.amount,
    currency: row.currency,
    method: row.method,
    status: row.status,
    createdAt: row.created_at,
    reason: row.reason,
    memberName: (row.members as unknown as { name: string } | null)?.name ?? null,
  }));

  return {
    data: {
      rows,
      total: count ?? 0,
      page: resolvedPage,
      pageSize,
    },
    error: null,
  };
}

/**
 * Story 1.7 (FR-072), rewritten for Story 1.15: calls
 * `escalate_gym_data_access()`, which inserts the grant row AND writes its
 * `gym_data_escalation` audit entry in one transaction. Before 1.15 this
 * called `log_audit_event()` directly, because the audit row itself WAS the
 * grant (0012's design note); 0085 moved the grant to its own table so it
 * could carry a TTL and be revoked.
 *
 * Its "never report success if the write failed" contract is now even more
 * load-bearing than it was: a swallowed error here means the caller shows
 * "Access granted" over a grant that does not exist, and RLS then correctly
 * returns nothing -- which reads as a data bug rather than a failed action.
 */
export async function logGymDataEscalation(
  gymId: string,
  reason: string,
): Promise<{ error: AppError | null }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("escalate_gym_data_access", {
    p_gym_id: gymId,
    p_reason: reason,
  });

  if (error) {
    console.error(`[logGymDataEscalation] escalation write failed for gym ${gymId}`, error);
    return { error: await mapAndLog(error) };
  }
  return { error: null };
}

/**
 * Story 1.15 AC #4: revokes every active grant held by `actorId` on this
 * gym and audit-logs the revocation with the *revoking* admin's identity.
 * Returns the number of grants actually revoked -- 0 is a legitimate
 * outcome (the grant expired, or another Super Admin revoked it moments
 * earlier), not an error, so the caller can word its confirmation honestly
 * instead of claiming to have stopped access that had already stopped.
 */
export async function revokeGymDataAccess(
  gymId: string,
  actorId: string,
  reason: string,
): Promise<{ data: { revokedCount: number } | null; error: AppError | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("revoke_gym_data_access", {
    p_gym_id: gymId,
    p_actor_id: actorId,
    p_reason: reason,
  });

  if (error) {
    console.error(
      `[revokeGymDataAccess] revocation failed for gym ${gymId}, actor ${actorId}`,
      error,
    );
    return { data: null, error: await mapAndLog(error) };
  }
  return { data: { revokedCount: Number(data ?? 0) }, error: null };
}

/**
 * Reads the gym's current `status` before updating so the caller can (a)
 * detect a no-op transition and (b) record `previous_status` in the audit
 * entry. Chains `.select("id").maybeSingle()` on the UPDATE itself so a
 * stale/nonexistent `gymId` (0 rows matched) surfaces as `not_found` instead
 * of a false-success.
 */
export async function updateGymStatus(
  gymId: string,
  status: "active" | "suspended" | "deactivated",
): Promise<
  { data: { previousStatus: string }; error: null } | { data: null; error: AppError }
> {
  const supabase = await createClient();

  const { data: before, error: beforeError } = await supabase
    .from("gyms")
    .select("status")
    .eq("id", gymId)
    .maybeSingle();
  if (beforeError) {
    return { data: null, error: await mapAndLog(beforeError) };
  }
  if (!before) {
    return { data: null, error: await gymNotFoundError() };
  }

  const { data: updated, error } = await supabase
    .from("gyms")
    .update({ status })
    .eq("id", gymId)
    .select("id")
    .maybeSingle();
  if (error) {
    // Migration 0193: a gym whose billing is due cannot be reactivated by status alone; a billing credit or a payment lifts it (they set the billing status too).
    // The raise reads `gym_reactivation_requires_payment: <due date>`.
    if (error.message?.includes("gym_reactivation_requires_payment")) {
      const { t } = await getServerTranslation(await getRequestLocale());
      const date = /(\d{4}-\d{2}-\d{2})/.exec(error.message)?.[1];
      return {
        data: null,
        error: {
          code: "billing_unpaid",
          message: date ? t("gyms.errors.reactivationRequiresPayment", { date }) : t("gyms.errors.reactivationRequiresPaymentNoDate"),
        },
      };
    }
    return { data: null, error: await mapAndLog(error) };
  }
  if (!updated) {
    return { data: null, error: await gymNotFoundError() };
  }

  return { data: { previousStatus: before.status }, error: null };
}

/** SA-03 "Change" tier. Reassignment only affects new gym assignments --
 * existing members are never automatically reclassified (AC #1); this is
 * purely an UPDATE of gyms.tier_id, no cascading member/subscription
 * changes. Same before-read / rows-affected pattern as updateGymStatus. */
/** No proration on a mid-cycle tier change (Story 11.2 AC #2, OQ-15):
 * deliberate by construction, not a gap -- this is a bare tier_id UPDATE
 * with no price caching. run_saas_billing_lifecycle_job() itself never
 * resolves a price (it's purely a clock, driven only by
 * saas_billing_anchor_date); it's whichever future payment-initiation code
 * (Story 11.3) actually charges a gym that must resolve
 * gyms.tier_id -> tiers.monthly_price/annual_price live at billing time
 * rather than snapshotting a price ahead of time, so a change here simply
 * takes effect at the *next* read of that join. */
export async function updateGymTier(
  gymId: string,
  tierId: string,
): Promise<
  | { data: { previousTierId: string; tiers: TierSnapshot[] }; error: null }
  | { data: null; error: AppError }
> {
  const supabase = await createClient();

  const { data: before, error: beforeError } = await supabase
    .from("gyms")
    .select("tier_id")
    .eq("id", gymId)
    .maybeSingle();
  if (beforeError) {
    return { data: null, error: await mapAndLog(beforeError) };
  }
  if (!before) {
    return { data: null, error: await gymNotFoundError() };
  }

  const { data: updated, error } = await supabase
    .from("gyms")
    .update({ tier_id: tierId })
    .eq("id", gymId)
    .select("id")
    .maybeSingle();
  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  if (!updated) {
    return { data: null, error: await gymNotFoundError() };
  }

  // Best effort: the audit entry should say what the tiers were NAMED and
  // PRICED at the time, since tiers can later be edited or deleted. A failed
  // read only costs the extra detail, never the tier change itself.
  const { data: tierRows } = await supabase
    .from("tiers")
    .select("id, name, member_cap, monthly_price, annual_price")
    .in("id", [before.tier_id, tierId]);
  const tiers: TierSnapshot[] = (tierRows ?? []).map((tier) => ({
    id: tier.id,
    name: tier.name,
    memberCap: tier.member_cap,
    monthlyPrice: tier.monthly_price,
    annualPrice: tier.annual_price,
  }));

  return { data: { previousTierId: before.tier_id, tiers }, error: null };
}

/** A tier as it stood when a gym was moved to or from it. */
export type TierSnapshot = {
  id: string;
  name: string;
  memberCap: number | null;
  monthlyPrice: number;
  annualPrice: number;
};

/** Flat audit metadata for one side of a tier change (empty if unreadable). */
export function tierAuditFields(
  prefix: "previous_tier" | "new_tier",
  tier: TierSnapshot | undefined,
): Record<string, unknown> {
  if (!tier) return {};
  return {
    [`${prefix}_name`]: tier.name,
    [`${prefix}_member_cap`]: tier.memberCap,
    [`${prefix}_monthly_price`]: tier.monthlyPrice,
    [`${prefix}_annual_price`]: tier.annualPrice,
  };
}

/** SA-03 "Change" category (Story 21.1). Goes through set_gym_category()
 * (0123), the only write path: the column is pinned against direct UPDATE, the
 * RPC writes its own audit row, and an unchanged value is a silent no-op. */
export async function setGymCategory(
  gymId: string,
  category: string,
): Promise<{ error: AppError | null }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_gym_category", {
    p_gym_id: gymId,
    p_category: category,
  });
  if (error) {
    return { error: await mapAndLog(error) };
  }
  return { error: null };
}

/** SA-03 "Platform metrics" switch (Story 39.1). Goes through
 * set_gym_excluded_from_metrics() (0198), the only write path: the column is
 * pinned, the RPC writes its own audit row, and an unchanged value is a no-op. */
export async function setGymExcludedFromMetrics(
  gymId: string,
  excluded: boolean,
): Promise<{ error: AppError | null }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_gym_excluded_from_metrics", {
    p_gym_id: gymId,
    p_excluded: excluded,
  });
  if (error) {
    return { error: await mapAndLog(error) };
  }
  return { error: null };
}

/** SA-03 "Override cap". `null` clears the override, reverting to the
 * tier's own member_cap. Same before-read / rows-affected pattern as
 * updateGymStatus. */
export async function updateGymCapOverride(
  gymId: string,
  capOverride: number | null,
): Promise<
  | { data: { previousCapOverride: number | null }; error: null }
  | { data: null; error: AppError }
> {
  const supabase = await createClient();

  const { data: before, error: beforeError } = await supabase
    .from("gyms")
    .select("member_cap_override")
    .eq("id", gymId)
    .maybeSingle();
  if (beforeError) {
    return { data: null, error: await mapAndLog(beforeError) };
  }
  if (!before) {
    return { data: null, error: await gymNotFoundError() };
  }

  const { data: updated, error } = await supabase
    .from("gyms")
    .update({ member_cap_override: capOverride })
    .eq("id", gymId)
    .select("id")
    .maybeSingle();
  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  if (!updated) {
    return { data: null, error: await gymNotFoundError() };
  }

  return { data: { previousCapOverride: before.member_cap_override }, error: null };
}

/** Covers every gym-lifecycle/tier/cap-override/escalation audit entry this
 * story and the prior one write -- one small helper instead of near-duplicate
 * functions per action type. Returns the RPC's own error (instead of only
 * console.error-ing it) so the caller can surface "the change saved, but the
 * audit entry failed to write" rather than silently reporting a plain
 * success. `gym_data_escalation` was removed from this union in Story 1.15:
 * escalation no longer writes a bare audit row at all -- it goes through
 * `escalate_gym_data_access()`, which writes the grant and the audit entry
 * together (see `logGymDataEscalation` above). */
export async function logGymLifecycleEvent(
  actionType:
    | "gym_suspended"
    | "gym_deactivated"
    | "gym_reinstated"
    | "gym_tier_changed"
    | "gym_cap_overridden"
    | "gym_renamed"
    | "gym_owner_contact_changed"
    | "gym_owner_invitation_resent"
    | "saas_payment_marked_received"
    | "saas_billing_credit_applied"
    | "saas_billing_retry_triggered",
  gymId: string,
  metadata: Record<string, unknown>,
): Promise<{ error: AppError | null }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("log_audit_event", {
    p_action_type: actionType,
    p_gym_id: gymId,
    p_target_entity_id: gymId,
    p_target_entity_type: "gym",
    p_metadata: metadata,
  });

  if (error) {
    console.error(`[logGymLifecycleEvent] audit log write failed for gym ${gymId}`, error);
    return { error: await mapAndLog(error) };
  }
  return { error: null };
}

/** Tier dropdown source for the Create Gym form (SA-04). */
export async function listTiers(): Promise<{
  data: TierOption[] | null;
  error: AppError | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tiers")
    .select("id, name")
    .order("name");

  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }

  return { data, error: null };
}

/** Best-effort fast-fail pre-check; the real guarantee is the DB's
 * case-insensitive unique index (idx_gyms_name_unique). */
export async function gymNameExists(name: string): Promise<boolean> {
  const supabase = await createClient();
  // Escape ilike's wildcard characters ('%', '_') in the user-supplied name
  // -- otherwise a name like "100% Fitness" is treated as a SQL LIKE pattern
  // instead of a literal string, causing false-positive/negative matches.
  const escaped = name.replace(/[%_]/g, (char) => `\\${char}`);
  const { data } = await supabase
    .from("gyms")
    .select("id")
    .ilike("name", escaped)
    .maybeSingle();
  return data !== null;
}

/** True when another gym (not `excludeGymId`) already uses this name, case-insensitively. Fast-fail only: the real
 * guarantee is the unique index idx_gyms_name_unique. */
export async function gymNameTakenByOther(name: string, excludeGymId: string): Promise<boolean> {
  const supabase = await createClient();
  const escaped = name.replace(/[\\%_]/g, (char) => `\\${char}`);
  const { data } = await supabase
    .from("gyms")
    .select("id")
    .ilike("name", escaped)
    .neq("id", excludeGymId)
    .limit(1);
  return (data ?? []).length > 0;
}

/** SA-03 rename. Before-read for the audit entry's previous name; a unique-index violation (a concurrent rename to the
 * same name) comes back as `gym_name_taken`. */
export async function updateGymName(
  gymId: string,
  name: string,
): Promise<
  { data: { previousName: string }; error: null } | { data: null; error: AppError }
> {
  const supabase = await createClient();
  const { data: before, error: beforeError } = await supabase
    .from("gyms")
    .select("name")
    .eq("id", gymId)
    .maybeSingle();
  if (beforeError) {
    return { data: null, error: await mapAndLog(beforeError) };
  }
  if (!before) {
    return { data: null, error: await gymNotFoundError() };
  }

  const { data: updated, error } = await supabase
    .from("gyms")
    .update({ name })
    .eq("id", gymId)
    .select("id")
    .maybeSingle();
  if (error) {
    if (error.code === "23505") {
      return { data: null, error: { code: "gym_name_taken", message: "gym_name_taken" } };
    }
    return { data: null, error: await mapAndLog(error) };
  }
  if (!updated) {
    return { data: null, error: await gymNotFoundError() };
  }
  return { data: { previousName: before.name }, error: null };
}

export type OwnerContactResult = {
  ok: boolean;
  code: string;
  owner_user_id: string | null;
  previous_email: string | null;
  previous_phone: string | null;
};

/** SA-03 "Edit owner contact": change_owner_contact() records the new values on the public rows and writes the audit
 * entry; a null email/phone means "keep it". The sign-in account itself is updated by the caller (Admin API). */
export async function rpcChangeOwnerContact(args: {
  gymId: string;
  email: string | null;
  phone: string | null;
  reason: string;
}): Promise<{ data: OwnerContactResult | null; error: AppError | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("change_owner_contact", {
    p_gym_id: args.gymId,
    p_email: args.email as string,
    p_phone: args.phone as string,
    p_reason: args.reason,
  });
  if (error) {
    return { data: null, error: await mapAndLog(error) };
  }
  return { data: ((data ?? [])[0] as OwnerContactResult | undefined) ?? null, error: null };
}

export async function insertGym(input: {
  name: string;
  tierId: string;
  status: string;
  country: string;
  category: string;
}): Promise<{ data: { id: string } | null; error: AppError | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gyms")
    .insert({ name: input.name, tier_id: input.tierId, status: input.status, country: input.country, category: input.category })
    .select("id")
    .single();

  if (error || !data) {
    return { data: null, error: await mapAndLog(error) };
  }
  return { data, error: null };
}

/**
 * Compensating cleanup for `createGym`'s failure paths. Chains `.select()`
 * to confirm the delete actually matched a row -- without the
 * "super_admin_delete_orphaned_gyms" RLS policy (0010 migration), this would
 * previously match 0 rows silently, permanently orphaning the gym. Logs
 * (does not throw) if the delete didn't take effect, since the caller is
 * already on a failure path and has no further recovery action available.
 */
export async function deleteGym(gymId: string): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gyms")
    .delete()
    .eq("id", gymId)
    .select("id");

  if (error || !data || data.length === 0) {
    console.error(
      `[deleteGym] compensating cleanup failed to remove gym ${gymId} -- orphaned row likely remains`,
      error,
    );
  }
}

export async function insertOwnerMember(input: {
  gymId: string;
  userId: string;
  name: string;
  phone: string;
}): Promise<{ error: AppError | null }> {
  const supabase = await createClient();
  // Deliberately not chained with `.select()`: Super Admin's members-SELECT
  // policy only covers role='owner' rows they can already re-derive from the
  // input, and relying on RLS-filtered read-after-write here is unnecessary
  // -- the caller already knows the row's id (generated client-side).
  const { error } = await supabase.from("members").insert({
    gym_id: input.gymId,
    user_id: input.userId,
    role: "owner",
    name: input.name,
    phone: input.phone,
  });

  if (error) {
    return { error: await mapAndLog(error) };
  }
  return { error: null };
}

export async function logGymCreated(
  gymId: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("log_audit_event", {
    p_action_type: "gym_created",
    p_gym_id: gymId,
    p_target_entity_id: gymId,
    p_target_entity_type: "gym",
    p_metadata: metadata,
  });

  if (error) {
    // Doesn't throw -- gym/owner creation already succeeded and must not be
    // rolled back over an audit-log write failure -- but this must not
    // disappear silently either, undermining Story 1.4's append-only trail.
    console.error(`[logGymCreated] audit log write failed for gym ${gymId}`, error);
  }
}

/**
 * Persists the signed-in user's language preference (FR-015, Story 1.10).
 * Relies entirely on the `self_update_own_language` RLS policy + the
 * `protect_self_managed_user_columns` trigger
 * (0015_users_self_service_language_preference.sql) for authorization.
 */
export async function updateLanguagePreference(
  locale: Locale,
): Promise<{ error: AppError | null }> {
  const supabase = await createClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();

  if (claimsError) {
    return { error: await mapAndLog(claimsError) };
  }
  if (!claimsData?.claims?.sub) {
    // No session at all -- must be a real error, not `{error: null}`. A
    // silent "success" here would leave the UI believing the preference
    // saved when the DB was never touched.
    const { t } = await getServerTranslation(await getRequestLocale());
    return { error: { code: "unauthenticated", message: t("common.somethingWentWrong") } };
  }

  const { error } = await supabase
    .from("users")
    .update({ preferred_language: locale })
    .eq("id", claimsData.claims.sub as string);

  if (error) {
    return { error: await mapAndLog(error) };
  }
  return { error: null };
}
