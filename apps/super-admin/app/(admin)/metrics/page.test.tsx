import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";

const metrics = {
  totalGyms: 3,
  totalMembers: 40,
  totalPaymentsProcessed: 9000,
  activeGyms: 3,
  suspendedGyms: 0,
  deactivatedGyms: 0,
  totalStaff: 7,
  excludedGyms: 1,
};
const getPlatformMetrics = vi.fn();
const getMonthlyUsage = vi.fn(async () => ({ data: months, error: null as { code: string } | null }));
const month = (m: string, over: Record<string, unknown> = {}) => ({
  month: m,
  inProgress: false,
  weeklyTrainingMembers: null,
  activeGyms: null,
  visitsPerActiveMember: null,
  membersAdded: null,
  staffAdded: null,
  memberRetention: null,
  gymRetention: null,
  computedAt: "2026-12-05T10:20:00Z",
  ...over,
});
/** Twelve months, oldest first: no data, then a zero, then the month in progress. */
const months = [
  ...["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"].map((m) => month(`2026-${m}-01`)),
  month("2026-11-01", { membersAdded: 0, memberRetention: 0.25 }),
  month("2026-12-01", { membersAdded: 4, weeklyTrainingMembers: 2.5, inProgress: true }),
];

vi.mock("@/services/metrics", () => ({
  getPlatformMetrics: () => getPlatformMetrics(),
  getMonthlyUsage: () => getMonthlyUsage(),
  getRecentJobFailures: async () => ({ data: [], error: null }),
}));
vi.mock("@/lib/i18n/get-request-locale", () => ({ getRequestLocale: async () => "en" }));
// An async server component, which jsdom cannot render.
vi.mock("@/components/load-error", () => ({ LoadError: () => <p data-testid="load-error" /> }));

import MetricsPage from "./page";

/** The page is a Suspense wrapper around an async server component: resolve that child and render what it returns. */
async function renderPage(excludedGyms: number) {
  getPlatformMetrics.mockResolvedValue({ data: { ...metrics, excludedGyms }, error: null });
  const child = (MetricsPage() as ReactElement<{ children: ReactElement }>).props.children;
  render(await (child.type as () => Promise<ReactElement>)());
}

describe("Platform Metrics page", () => {
  it("shows the staff card and the singular left-out note", async () => {
    await renderPage(1);
    expect(screen.getByText("Total Staff").nextElementSibling).toHaveTextContent("7");
    expect(screen.getByText("1 gym is left out of these figures.")).toBeInTheDocument();
  });

  it("shows no note when no gym is left out", async () => {
    await renderPage(0);
    expect(screen.queryByText(/left out of these figures/)).not.toBeInTheDocument();
  });
});

describe("Monthly usage", () => {
  it("lists 12 months newest first and marks the current one", async () => {
    await renderPage(0);
    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(12);
    expect(rows[0]).toHaveTextContent("December 2026In progress");
    expect(rows[1]).toHaveTextContent("November 2026");
    expect(rows[11]).toHaveTextContent("January 2026");
    expect(within(rows[1]).getAllByRole("cell").map((c) => c.textContent)).toEqual([
      "No data", "No data", "No data", "0", "No data", "25%", "No data",
    ]);
  });

  it("says when the figures were computed, on Douala time", async () => {
    await renderPage(0);
    expect(screen.getByText(/Figures as of Dec 5, 2026, 11:20/)).toBeInTheDocument();
  });

  it("says so when nothing has been computed yet", async () => {
    getMonthlyUsage.mockResolvedValueOnce({ data: [], error: null });
    await renderPage(0);
    expect(screen.getByText("Monthly usage has not been computed yet.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("charts each figure oldest to newest, with no data apart from zero", async () => {
    await renderPage(0);
    expect(screen.getAllByRole("figure")).toHaveLength(7);
    const chart = screen.getByText("Members added", { selector: "figcaption" }).closest("figure") as HTMLElement;
    const columns = within(chart).getAllByRole("listitem");
    expect(columns).toHaveLength(12);
    expect(columns[0]).toHaveTextContent("January 2026: No data");
    expect(columns[10]).toHaveTextContent("November 2026: 0");
    expect(columns[11]).toHaveTextContent("December 2026: 4 (In progress)");
    expect(columns[0].querySelector('[data-state="no-data"]')).not.toBeNull();
    expect(columns[10].querySelector('[data-state="no-data"]')).toBeNull();
    expect(columns[10].querySelector('[data-state="value"]')).toHaveStyle({ height: "0%" });
    expect(columns[11].querySelector('[data-state="in-progress"]')).not.toBeNull();
  });

  it("draws columns to scale: shares against 100%, counts against the largest", async () => {
    await renderPage(0);
    const column = (title: string, i: number) => {
      const chart = screen.getByText(title, { selector: "figcaption" }).closest("figure") as HTMLElement;
      return within(chart).getAllByRole("listitem")[i].querySelector("[data-state]");
    };
    expect(column("Member retention", 10)).toHaveStyle({ height: "25%" });
    expect(column("Members added", 11)).toHaveStyle({ height: "100%" });
  });

  it("keeps the totals when the monthly figures fail to load", async () => {
    getMonthlyUsage.mockResolvedValueOnce({ data: null as never, error: { code: "x" } });
    await renderPage(0);
    expect(screen.getByText("Total Staff")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByTestId("load-error")).toBeInTheDocument();
  });
});
