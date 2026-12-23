import { afterAll, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

/** The sub-tab in the address bar. */
let view = "usage";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/gyms/g1",
  useSearchParams: () => new URLSearchParams(`tab=trends&view=${view}`),
}));
const getGymTrends = vi.fn();
vi.mock("@/services/metrics", () => ({ getGymTrends: (id: string) => getGymTrends(id) }));
vi.mock("@/lib/i18n/get-request-locale", () => ({ getRequestLocale: async () => "en" }));
// An async server component, which jsdom cannot render.
vi.mock("@/components/load-error", () => ({ LoadError: () => <p data-testid="load-error" /> }));

import { GymTrends } from "./GymTrends";

// West of UTC, a plain date formatted in local time shows the day before.
const zone = process.env.TZ;
process.env.TZ = "America/New_York";
afterAll(() => {
  process.env.TZ = zone;
});

const month = (m: string, over: Record<string, unknown> = {}) => ({
  month: m,
  inProgress: false,
  weeklyTrainingMembers: null,
  visitsPerActiveMember: null,
  membersAdded: null,
  staffAdded: null,
  memberRetention: null,
  subscriptionPayments: null,
  moneyRecorded: null,
  refunds: null,
  ...over,
});
const months = [
  ...["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11"].map((m) => month(`2026-${m}-01`)),
  month("2026-12-01", {
    inProgress: true,
    membersAdded: 4,
    moneyRecorded: { XAF: { cash: 5000, mobileMoney: 0, bankTransfer: 0 } },
  }),
];

async function renderTrends(data: unknown, excludedFromMetrics = false, error: unknown = null, open = "usage") {
  view = open;
  getGymTrends.mockResolvedValue({ data, error });
  render(await GymTrends({ gymId: "g1", excludedFromMetrics }));
}

const trends = { months, daysToFirstVisit: 3, lastVisitDay: "2026-12-04" };

describe("one gym's trends (Story 39.4)", () => {
  it("shows that gym's figures, its last visit and days to first check-in, and no platform-only figure", async () => {
    await renderTrends(trends);
    expect(getGymTrends).toHaveBeenCalledWith("g1");
    expect(screen.getByText("Last visit").nextElementSibling).toHaveTextContent("December 4, 2026");
    expect(screen.getByText("Days from gym creation to first check-in").nextElementSibling).toHaveTextContent("3");
    expect(screen.getAllByText("Member retention").length).toBeGreaterThan(0);
    expect(screen.queryByText("Cash recorded (XAF)")).not.toBeInTheDocument();
    expect(screen.getByText("These figures are computed when this tab is opened.")).toBeInTheDocument();
    for (const absent of [/Recorded for gyms/, /reach/i, /Gym retention/, /Active gyms/, /Cities/, /city not set/, /Gyms with no check-in/, /Figures as of/]) {
      expect(screen.queryByText(absent)).not.toBeInTheDocument();
    }
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("keeps money on its own tab", async () => {
    await renderTrends(trends, false, null, "money");
    expect(screen.getAllByText("Cash recorded (XAF)").length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Money" })).toBeInTheDocument();
    expect(screen.queryByText("Member retention")).not.toBeInTheDocument();
    for (const absent of [/Recorded for gyms/, /reach/i, /Cities/, /city not set/]) {
      expect(screen.queryByText(absent)).not.toBeInTheDocument();
    }
  });

  it("notes that a left-out gym is left out, and still shows its figures", async () => {
    await renderTrends(trends, true);
    expect(screen.getByRole("note")).toHaveTextContent("left out of platform metrics");
    expect(screen.getAllByText("Members added").length).toBeGreaterThan(0);
  });

  it("says when no member has ever visited", async () => {
    await renderTrends({ months, daysToFirstVisit: null, lastVisitDay: null });
    expect(screen.getByText("Last visit").nextElementSibling).toHaveTextContent("No visit yet");
    expect(screen.getByText("Days from gym creation to first check-in").nextElementSibling).toHaveTextContent("No data");
  });

  it("shows only an error in its own block when the figures cannot be read", async () => {
    await renderTrends(null, false, { code: "unknown" });
    expect(screen.getByTestId("load-error")).toBeInTheDocument();
  });
});
