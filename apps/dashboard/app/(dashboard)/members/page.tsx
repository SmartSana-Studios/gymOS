import { Suspense } from "react";
import { parsePage, parsePageSize } from "@gymos/types";

import { getMemberListRow, listMembers, MEMBERS_PAGE_SIZE } from "@/services/members";
import { listPlans } from "@/services/plans";
import { listCoaches } from "@/services/coaches";
import { getGymSettings } from "@/services/gym-settings";
import { getDashboardShellContext } from "@/services/session";
import { canOfferMobileMoneyPayment } from "@/lib/featureFlags";
import { MembersPageClient } from "./components/MembersPageClient";
import MembersLoading from "./loading";
import { getRequestLocale } from "@/lib/i18n/get-request-locale";
import { getServerTranslation } from "@/lib/i18n/get-server-translation";

/**
 * AD-03 Members List. Server Component + explicit <Suspense> -- same
 * requirement as plans/page.tsx and apps/super-admin's gyms/page.tsx: the
 * cookie-based Supabase read must sit inside an explicit Suspense boundary
 * under this app's `cacheComponents: true`.
 *
 * No route-level role guard beyond (dashboard)/layout.tsx's existing
 * gym-staff gate (matches settings/page.tsx/plans/page.tsx's documented
 * "Sidebar hides it, RLS is the real enforcement" precedent) -- a
 * Receptionist reaching /members directly gets full read access (AC #5, by
 * design), with create/edit/deactivate UI conditionally hidden by role
 * (resolved here via getDashboardShellContext(), the first page in this app
 * to need role outside the layout), backstopped by this story's own
 * manager/owner-only RLS write policies.
 */
export default function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; size?: string; search?: string; status?: string; memberId?: string }>;
}) {
  return (
    <Suspense fallback={<MembersLoading />}>
      <MembersData searchParams={searchParams} />
    </Suspense>
  );
}

async function MembersData({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; size?: string; search?: string; status?: string; memberId?: string }>;
}) {
  const params = await searchParams;
  // `listMembers` clamps invalid page/size the same way -- parse here so the
  // footer state never desyncs from what was actually fetched.
  const page = parsePage(params.page);
  const pageSize = parsePageSize(params.size, MEMBERS_PAGE_SIZE);

  const [
    { data: membersPage, error: membersError },
    { data: shell, error: shellError },
    { data: plans, error: plansError },
    { data: coaches, error: coachesError },
    { data: gymSettings, error: gymSettingsError },
    { data: deepLinkMember, error: deepLinkError },
    mobileMoneyEnabled,
  ] = await Promise.all([
    listMembers({ page, pageSize, search: params.search, status: params.status }),
    getDashboardShellContext(),
    listPlans(),
    listCoaches(),
    getGymSettings(),
    // Story 19.10: `?memberId=` opens that member's modal on load. A miss or a
    // failure just opens nothing -- the list is what the page is for.
    params.memberId ? getMemberListRow(params.memberId) : Promise.resolve({ data: null, error: null }),
    // Story 18.6: whether the fee collection and renewal dialogs offer Tara Money. Only a
    // UI hint -- initiateRegistrationFeePaymentAction re-checks -- so a failed
    // read means false rather than failing the page.
    canOfferMobileMoneyPayment().catch(() => false),
  ]);

  if (membersError || shellError || !shell || plansError || coachesError) {
    const { t } = await getServerTranslation(await getRequestLocale());
    return <div className="text-sm text-red-600">{t("common.loadError")}</div>;
  }

  if (deepLinkError) {
    console.error("[members] deep-link member read failed; no modal opened", deepLinkError);
  }

  // Story 18.5: only decides which create form the modal shows. The server
  // re-reads the fee in createMember and stays authoritative, so a failed read
  // here falls back to the one-step form (fee 0) and logs; it never fails the page.
  if (gymSettingsError || !gymSettings) {
    console.error("[members] gym settings read failed; registration fee defaulted to 0 for the form", gymSettingsError);
  }
  const registrationFee = gymSettings?.registrationFee ?? 0;

  return (
    <MembersPageClient
      initialMembers={membersPage?.rows ?? []}
      total={membersPage?.total ?? 0}
      page={page}
      pageSize={pageSize}
      search={params.search ?? ""}
      status={params.status ?? ""}
      role={shell.role}
      plans={plans ?? []}
      coaches={coaches ?? []}
      gymName={shell.gymName}
      registrationFee={registrationFee}
      phoneCountry={gymSettings?.country}
      mobileMoneyEnabled={mobileMoneyEnabled}
      chargeGuestsPerSession={gymSettings?.chargeGuestsPerSession ?? false}
      deepLinkMember={deepLinkMember}
    />
  );
}
