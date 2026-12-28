/** Front desk actions on the Members page: renew from the row, and send the app invite. */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { sendMemberInvite } = vi.hoisted(() => ({ sendMemberInvite: vi.fn() }));
vi.mock("../actions", () => ({ sendMemberInvite, exportMembersCsv: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/members",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) => (vars?.name ? `${key}:${vars.name}` : key),
    i18n: { language: "en" },
  }),
}));
vi.mock("./MemberModal", () => ({ MemberModal: () => null }));
vi.mock("@/components/shared/RenewalModal", () => ({
  RenewalModal: ({ memberId, originalExpiryDate }: { memberId: string; originalExpiryDate?: string }) => (
    <div data-testid="renewal-modal">{`${memberId}|${originalExpiryDate ?? "none"}`}</div>
  ),
}));

type Status = "active" | "expiring_soon" | "grace_period" | "expired";
type Role = "receptionist" | "manager" | "supervisor" | "owner" | "support" | "coach";

async function renderPage(status: Status, role: Role = "receptionist", deactivatedAt: string | null = null) {
  const { MembersPageClient } = await import("./MembersPageClient");
  render(
    <MembersPageClient
      initialMembers={[
        {
          id: "member-1",
          name: "Alice",
          phone: "+237680811041",
          email: null,
          dob: null,
          photoUrl: null,
          emergencyContact: null,
          birthYear: null,
          profession: null,
          neighborhood: null,
          planId: null,
          planName: "Monthly",
          planType: "recurring",
          status,
          expiryDate: "2026-03-01",
          joinDate: "2026-01-01",
          deactivatedAt,
          registrationFeeSettledAt: "2026-01-01T00:00:00Z",
        },
      ]}
      total={1}
      page={1}
      pageSize={25}
      search=""
      status=""
      role={role}
      plans={[]}
      coaches={[]}
      gymName="Iron Gym"
    />,
  );
}

const renewButton = () => screen.queryByRole("button", { name: "members.actions.renewFor:Alice" });

describe("MembersPageClient - front desk", () => {
  it.each([
    ["expired", "member-1|2026-03-01"],
    ["grace_period", "member-1|2026-03-01"],
    // Back-dating is only for lapsed subscriptions.
    ["expiring_soon", "member-1|none"],
  ] as const)("renews a %s member", async (status, opened) => {
    const user = userEvent.setup();
    await renderPage(status);
    await user.click(renewButton()!);
    expect(await screen.findByTestId("renewal-modal")).toHaveTextContent(opened);
  });

  it.each(["manager", "supervisor", "owner", "support"] as const)("offers Renew to %s", async (role) => {
    await renderPage("expired", role);
    expect(renewButton()).toBeInTheDocument();
  });

  it.each([
    ["an active member", "active", "receptionist", null],
    ["a deactivated member", "expired", "receptionist", "2026-04-01T00:00:00Z"],
    ["a coach", "expired", "coach", null],
  ] as const)("offers no Renew for %s", async (_label, status, role, deactivatedAt) => {
    await renderPage(status, role, deactivatedAt);
    expect(renewButton()).not.toBeInTheDocument();
  });

  it("lets a receptionist send the invite, but not edit or deactivate", async () => {
    const user = userEvent.setup();
    sendMemberInvite.mockResolvedValue({ data: { sent: true }, error: null });
    await renderPage("active");
    await user.click(screen.getByRole("button", { name: "members.actions.menu:Alice" }));
    const invite = await screen.findByRole("menuitem", { name: "members.actions.invite" });
    expect(screen.queryByRole("menuitem", { name: "members.actions.edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "members.actions.deactivate" })).not.toBeInTheDocument();
    await user.click(invite);
    expect(sendMemberInvite).toHaveBeenCalledWith("member-1");
  });
});
