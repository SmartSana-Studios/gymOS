import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Gym detail: the gym card stays on top; audit trail, support and the data tables are tabs, the
// two tables sit together in one tab, and the selected tab lives in the URL.
const replace = vi.fn();
const refresh = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, replace }),
  usePathname: () => "/gyms/g1",
  useSearchParams: () => new URLSearchParams(search),
}));
vi.mock("../../actions", () => ({ deactivateGym: vi.fn(), reinstateGym: vi.fn(), suspendGym: vi.fn() }));
vi.mock("../../components/GymLifecycleDialog", () => ({ GymLifecycleDialog: () => null }));
vi.mock("./ChangeTierDialog", () => ({ ChangeTierDialog: () => null }));
vi.mock("./CapOverrideEditor", () => ({ CapOverrideEditor: () => null }));
vi.mock("./GymCategoryEditor", () => ({ GymCategoryEditor: () => null }));
vi.mock("./GymMetricsExclusion", () => ({ GymMetricsExclusion: ({ gym, onSaved }: { gym: { id: string }; onSaved: () => void }) => <button onClick={onSaved}>{`EXCLUSION ${gym.id}`}</button> }));
vi.mock("./EscalateAccessDialog", () => ({ EscalateAccessDialog: () => null }));
vi.mock("./ActiveAccessList", () => ({ ActiveAccessList: () => <div>ACCESS-LIST</div> }));
vi.mock("./AuditTrailTab", () => ({ AuditTrailTab: () => <div>AUDIT-PANEL</div> }));
vi.mock("../../../support/components/GymSupportPanel", () => ({ GymSupportPanel: () => <div>SUPPORT-PANEL</div> }));
vi.mock("./GymMembersTable", () => ({ GymMembersTable: ({ members }: { members: unknown }) => (members ? <div>MEMBERS-TABLE</div> : null) }));
vi.mock("./GymPageBlock", () => ({ GymPageBlock: ({ gymId, data }: { gymId: string; data: { state: string } | null }) => <div data-testid="page-block">{`PAGE-BLOCK ${gymId} ${data ? data.state : "unloaded"}`}</div> }));
vi.mock("./GymPaymentsTable", () => ({ GymPaymentsTable: ({ payments }: { payments: unknown }) => (payments ? <div>PAYMENTS-TABLE</div> : null) }));

import { GymDetailPageClient } from "./GymDetailPageClient";
import { renderWithI18n } from "../../../support/components/support-test-utils";

const GYM = { id: "g1", name: "Gym A", status: "active", tierName: "Starter", tierId: "t1", tierMemberCap: 50, memberCap: 50, memberCapOverride: null, memberCount: 3, ownerName: "Pat", ownerPhone: "+237670000000", category: "gym" };

function renderPage(over: Record<string, unknown> = {}) {
  const props = {
    gym: GYM, tiers: [], auditTrail: [], expiresAt: null, activeEscalations: [], currentActorId: null,
    members: null, payments: null, supportAssignments: [], supportAccounts: [], ...over,
  };
  renderWithI18n(<GymDetailPageClient {...(props as unknown as React.ComponentProps<typeof GymDetailPageClient>)} />);
}

beforeEach(() => {
  vi.clearAllMocks();
  search = "";
});

describe("GymDetailPageClient Page block (SA-03)", () => {
  it("mounts the Page block with the gym id and the loaded panel", () => {
    renderPage({ pagePanel: { state: "taken_down", reason: "privacy", appeal: null, pageName: "gym-a" } });
    expect(screen.getByTestId("page-block").textContent).toBe("PAGE-BLOCK g1 taken_down");
  });
  it("mounts it with no data when the panel could not be loaded, and not at all when none was asked for", () => {
    renderPage({ pagePanel: null });
    expect(screen.getByTestId("page-block").textContent).toBe("PAGE-BLOCK g1 unloaded");
  });
  it("shows no Page block for a caller that passes no panel", () => {
    renderPage();
    expect(screen.queryByTestId("page-block")).toBeNull();
  });
});

describe("GymDetailPageClient metrics switch", () => {
  it("renders the switch for the gym and refreshes on save", async () => {
    renderPage();
    await userEvent.setup().click(screen.getByRole("button", { name: "EXCLUSION g1" }));
    expect(refresh).toHaveBeenCalledOnce();
  });
});

describe("GymDetailPageClient tabs", () => {
  it("renders the trends content on the Trends tab only", () => {
    renderPage({ trends: <div>TRENDS-PANEL</div> });
    expect(screen.queryByText("TRENDS-PANEL")).toBeNull();
    cleanup();
    search = "tab=trends";
    renderPage({ trends: <div>TRENDS-PANEL</div> });
    expect(screen.getByRole("tab", { name: "Trends" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("TRENDS-PANEL")).toBeInTheDocument();
    expect(screen.queryByText("AUDIT-PANEL")).toBeNull();
  });

  it("opens on the audit trail and hides the other panels", () => {
    renderPage();
    expect(screen.getByText("AUDIT-PANEL")).toBeInTheDocument();
    expect(screen.queryByText("SUPPORT-PANEL")).toBeNull();
    expect(screen.getByText("ACCESS-LIST")).toBeInTheDocument();
  });

  it("opens on the tab named in the URL, with members and payments as separate tabs", () => {
    search = "tab=members&mpage=2";
    renderPage({ members: {}, payments: {} });
    expect(screen.getByText("MEMBERS-TABLE")).toBeInTheDocument();
    expect(screen.queryByText("PAYMENTS-TABLE")).toBeNull();
    expect(screen.queryByText("AUDIT-PANEL")).toBeNull();
  });

  it("offers no Members or Payments register tab until access is granted, and a ?tab=data link falls back to the first tab", () => {
    search = "tab=members";
    renderPage();
    expect(screen.queryByRole("tab", { name: "Members" })).toBeNull();
    expect(screen.queryByRole("tab", { name: "Payments register" })).toBeNull();
    expect(screen.getByText("AUDIT-PANEL")).toBeInTheDocument();
  });

  it("adds the Members and Payments register tabs once access is granted", () => {
    renderPage({ members: {}, payments: {} });
    expect(screen.getByRole("tab", { name: "Members" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Payments register" })).toBeInTheDocument();
  });

  it("writes the selected tab to the URL and keeps the other parameters", async () => {
    search = "ppage=3";
    renderPage();
    await userEvent.setup().click(screen.getByRole("tab", { name: "GymOS support" }));
    expect(replace).toHaveBeenCalledWith("/gyms/g1?ppage=3&tab=support", { scroll: false });
    expect(screen.getByText("SUPPORT-PANEL")).toBeInTheDocument();
  });
});
