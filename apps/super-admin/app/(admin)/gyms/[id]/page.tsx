import { Suspense } from "react";
import { LoadError } from "@/components/load-error";
import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import {
  getActiveEscalationForCurrentActor,
  getGymDetail,
  listActiveEscalations,
  listGymAuditTrail,
  listGymMembers,
  listGymPayments,
  listTiers,
  type AuditTrailEntry,
} from "@/services/gyms";
import { listRealActors, listSupportAccounts, listSupportAssignments } from "../../support/actions";
import { getGymPagePanel } from "../../pages/actions";
import { supportSwitchedOff } from "@/lib/support-switch";
import { GymDetailPageClient } from "./components/GymDetailPageClient";
import { GymTrends } from "./components/GymTrends";
import GymDetailLoading from "./loading";

// SA-03 Gym Detail. Same Server Component + explicit <Suspense> pattern as
// gyms/page.tsx (Story 1.5's cacheComponents: true requirement). Story 1.7
// adds the "Access gym data" escalation and the Audit trail tab (FR-072);
// Story 1.15 adds the grant's 24-hour expiry and the Active data access
// list; Story 1.14 adds the escalated Member/Payment records sections
// (AC #2, #3) -- the feature 1.7 explicitly deferred ("the RLS policies this
// story adds make that data reachable once escalated, for whichever future
// feature needs it," 1-7-...md:75-77). Every read below stays inside this
// <Suspense> boundary -- all of them are cookie-dependent, and hoisting one
// out would trip cacheComponents.
//
// `searchParams` carries `tab` (the trends are computed only for `trends`) and `mpage`/`ppage`: two independent tables on one
// route need two independent page params, since a shared `page` would move
// both at once. Forwarded unawaited into GymDetailData, where it is awaited
// alongside `params` -- exactly gyms/page.tsx's own shape (:20-35). Awaiting
// it here, in the outer component, would pull dynamic data outside the
// Suspense boundary and trip cacheComponents.
export default function GymDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; mpage?: string; msize?: string; ppage?: string; psize?: string }>;
}) {
  return (
    <Suspense fallback={<GymDetailLoading />}>
      <GymDetailData params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function GymDetailData({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; mpage?: string; msize?: string; ppage?: string; psize?: string }>;
}) {
  const { id } = await params;
  const { tab, mpage, msize, ppage, psize } = await searchParams;
  const memberPage = mpage ? Number(mpage) : 1;
  const paymentPage = ppage ? Number(ppage) : 1;

  // With Support switched off its functions refuse every call, so they are not called at all.
  const supportOff = await supportSwitchedOff();
  const noSupport = { data: null, error: null };

  const supabase = await createClient();
  const [
    { data: gym, error: gymError },
    { data: tiers, error: tiersError },
    { data: auditTrail, error: auditTrailError },
    { data: ownEscalation, error: ownEscalationError },
    { data: supportAssignments, error: supportAssignmentsError },
    { data: supportAccounts, error: supportAccountsError },
    { data: activeEscalations, error: activeEscalationsError },
    { data: claimsData },
    { data: pagePanel },
  ] = await Promise.all([
    getGymDetail(id),
    listTiers(),
    listGymAuditTrail(id),
    // Story 1.15: the current actor's own live grant, if any. Replaces the
    // audit-trail-derived `escalated` boolean this page used to compute --
    // that derivation could not see expiry or revocation, so it would have
    // rendered "Access granted" over a lapsed grant while RLS correctly
    // returned nothing.
    getActiveEscalationForCurrentActor(id),
    supportOff ? noSupport : listSupportAssignments({ gymId: id }),
    supportOff ? noSupport : listSupportAccounts(),
    // Every Super Admin currently holding access to this gym (AC #3), which
    // is what makes another admin's grant revocable at all.
    listActiveEscalations(id),
    // getClaims() (local JWT decode) rather than getUser() (a network round
    // trip to the Auth server) -- matches this app's established convention
    // ((admin)/layout.tsx) for reading the current actor's identity.
    supabase.auth.getClaims(),
    // Story 24.11: the Page block. A failure only hides the block's data ("could not be loaded"); it never blocks the gym page.
    getGymPagePanel(id),
  ]);

  if (
    gymError ||
    tiersError ||
    auditTrailError ||
    ownEscalationError ||
    activeEscalationsError
  ) {
    return <LoadError />;
  }

  if (!gym) {
    notFound();
  }

  // GymOS Support is one tab: its failure must not take the whole gym page down.
  const supportProblem = supportOff ? "off" : supportAssignmentsError || supportAccountsError ? "failed" : null;

  // Story 1.14 AC #1: the Member/Payment records fetches are conditional on
  // `escalated` and issued ONLY after it resolves -- they deliberately do
  // NOT join the Promise.all above, which runs before `escalated` is known.
  // When `escalated` is false, `members`/`payments` stay `null` and
  // GymMembersTable/GymPaymentsTable render nothing at all: the server never
  // even attempts to send this data to a non-escalated actor's browser. This
  // is defence in depth, not the primary control -- RLS's
  // `super_admin_escalated_read_members`/`_payments` policies (0012,
  // rewritten by 0085/0086) already return zero rows for a non-escalated
  // actor on their own. Do not "simplify" this into an unconditional fetch
  // on the theory that RLS makes it safe either way; AC #1 requires that the
  // rendered HTML / RSC payload itself carry no such rows, which an
  // unconditional fetch (even one RLS filters to empty) would still satisfy
  // technically but the intent here is belt-and-braces, stated explicitly so
  // a later reader does not remove it as redundant.
  const escalated = ownEscalation !== null;

  type MembersResult = Awaited<ReturnType<typeof listGymMembers>>;
  type PaymentsResult = Awaited<ReturnType<typeof listGymPayments>>;

  const [membersResult, paymentsResult]: [MembersResult, PaymentsResult] = escalated
    ? await Promise.all([
        listGymMembers(id, { page: memberPage, pageSize: msize ? Number(msize) : undefined }),
        listGymPayments(id, { page: paymentPage, pageSize: psize ? Number(psize) : undefined }),
      ])
    : [
        { data: null, error: null },
        { data: null, error: null },
      ];

  const { data: membersPage, error: membersError } = membersResult;
  const { data: paymentsPage, error: paymentsError } = paymentsResult;

  // A second, separate check rather than folded into the block above: these
  // two results don't exist until after `escalated` is known, which itself
  // depends on the first batch having come back clean. Same rendering as
  // the first check either way -- a failed member/payment read must not
  // render a half-page.
  if (membersError || paymentsError) {
    return <LoadError />;
  }

  const currentActorId = claimsData?.claims?.sub ?? null;
  const entries = auditTrail ?? [];

  // Redact other Super Admins' escalation reasons before this data ever
  // reaches the client -- the platform-wide super_admin_read_audit_log
  // policy grants every Super Admin read access to every audit_log row for
  // accountability, but a free-text `reason` can itself describe individual
  // member/payment detail; only the authoring actor (and non-escalation
  // rows, which don't carry that class of content) keep their reason text.
  //
  // `gym_data_escalation_revoked` is redacted on the same terms as of the
  // Story 1.15 review. Those rows carry a free-text `reason` too (0085:259)
  // and were rendering verbatim to every Super Admin -- an inconsistency in
  // the very control this block exists to apply. Kept as one list so a future
  // reason-carrying action type is an obvious one-line addition here.
  const REDACTED_REASON_ACTION_TYPES = new Set([
    "gym_data_escalation",
    "gym_data_escalation_revoked",
  ]);

  const auditTrailForDisplay: AuditTrailEntry[] = entries.map((entry) => {
    if (REDACTED_REASON_ACTION_TYPES.has(entry.actionType) && entry.actorId !== currentActorId) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- destructured only to drop it from `rest`
      const { reason: _reason, ...rest } = entry.metadata;
      return { ...entry, metadata: rest };
    }
    return entry;
  });

  // Story 23.8: the real person behind each "GymOS Support" entry. Super Admin only; a refusal (for example the flag is off) only
  // hides the names, it does not block the page.
  const supportEntryIds = auditTrailForDisplay.filter((entry) => entry.actorDisplayName === "GymOS Support").map((entry) => entry.id);
  const { data: realActors } = await listRealActors(supportEntryIds);

  return (
    <GymDetailPageClient
      gym={gym}
      tiers={tiers ?? []}
      auditTrail={auditTrailForDisplay}
      realActors={realActors}
      expiresAt={ownEscalation?.expiresAt ?? null}
      activeEscalations={activeEscalations ?? []}
      currentActorId={currentActorId}
      members={membersPage}
      payments={paymentsPage}
      supportAssignments={supportAssignments ?? []}
      supportAccounts={supportAccounts ?? []}
      supportProblem={supportProblem}
      pagePanel={pagePanel}
      // Story 39.4: computed live, so only for its own tab, and streamed so it never holds back the rest of the page.
      trends={
        tab === "trends" ? (
          <Suspense fallback={<div className="h-64 animate-pulse rounded-md border bg-muted/40" />}>
            <GymTrends gymId={gym.id} excludedFromMetrics={gym.excludedFromMetrics} />
          </Suspense>
        ) : null
      }
    />
  );
}
