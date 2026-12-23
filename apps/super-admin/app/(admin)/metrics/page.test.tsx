import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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

vi.mock("@/services/metrics", () => ({
  getPlatformMetrics: () => getPlatformMetrics(),
  getRecentJobFailures: async () => ({ data: [], error: null }),
}));
vi.mock("@/lib/i18n/get-request-locale", () => ({ getRequestLocale: async () => "en" }));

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
    expect(screen.queryByText(/left out/)).not.toBeInTheDocument();
  });
});
