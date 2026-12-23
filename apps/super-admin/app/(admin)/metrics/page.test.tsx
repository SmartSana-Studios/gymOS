import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { I18nClientProvider } from "@/lib/i18n/client-provider";

const metrics = {
  totalGyms: 3,
  totalMembers: 40,
  totalPaymentsProcessed: { XAF: 9000, EUR: 12 } as Record<string, number> | null,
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
  subscriptionPayments: null,
  moneyRecorded: null,
  refunds: null,
  activeCities: null,
  gymsWithoutCity: null,
  medianDaysToFirstVisit: 7,
  gymsWithoutVisit: 2,
  ...over,
});
/** Twelve months, oldest first: no data, then a zero, then the month in progress. */
const months = [
  ...["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"].map((m) => month(`2026-${m}-01`)),
  month("2026-11-01", { membersAdded: 0, memberRetention: 0.25 }),
  month("2026-12-01", { membersAdded: 4, weeklyTrainingMembers: 2.5, inProgress: true }),
];

/** The tab in the address bar, which decides which section is on screen. */
let openTab = "usage";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/metrics",
  useSearchParams: () => new URLSearchParams(`tab=${openTab}`),
}));
vi.mock("@/services/metrics", () => ({
  getPlatformMetrics: () => getPlatformMetrics(),
  getMonthlyUsage: () => getMonthlyUsage(),
  getRecentJobFailures: async () => ({ data: [], error: null }),
}));
vi.mock("@/lib/i18n/get-request-locale", () => ({ getRequestLocale: async () => "en" }));
// An async server component, which jsdom cannot render.
vi.mock("@/components/load-error", () => ({ LoadError: () => <p data-testid="load-error" /> }));

import MetricsPage from "./page";

const provide = (page: ReactElement, locale: "en" | "fr" = "en") => (
  <I18nClientProvider locale={locale}>{page}</I18nClientProvider>
);

/** The page is a Suspense wrapper around an async server component: resolve that child and render what it returns. */
async function renderPage(excludedGyms: number, clientLocale: "en" | "fr" = "en") {
  getPlatformMetrics.mockResolvedValue({ data: { ...metrics, excludedGyms }, error: null });
  const child = (MetricsPage() as ReactElement<{ children: ReactElement }>).props.children;
  render(provide(await (child.type as () => Promise<ReactElement>)(), clientLocale));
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

const usageSection = () =>
  within(screen.getByRole("heading", { name: "Monthly usage" }).closest("section") as HTMLElement);

describe("Monthly usage", () => {
  it("lists 12 months newest first and marks the current one", async () => {
    await renderPage(0);
    const rows = within(usageSection().getByRole("table")).getAllByRole("row").slice(1);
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
    expect(usageSection().getByText(/Figures as of Dec 5, 2026, 11:20/)).toBeInTheDocument();
  });

  it("says so when nothing has been computed yet", async () => {
    getMonthlyUsage.mockResolvedValueOnce({ data: [], error: null });
    await renderPage(0);
    expect(screen.getByText("Monthly usage has not been computed yet.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("charts each figure oldest to newest, with no data apart from zero", async () => {
    await renderPage(0);
    expect(usageSection().getAllByRole("figure")).toHaveLength(7);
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

const money = () => within(screen.getByRole("region", { name: "Money and reach" }));
const headers = () => money().getAllByRole("columnheader").map((h) => h.textContent);
const cells = (row: number) =>
  within(money().getAllByRole("row")[row]).getAllByRole("cell").map((c) => c.textContent);

describe("Total payments card", () => {
  it("shows one line per currency, never a sum", async () => {
    await renderPage(0);
    const card = screen.getByText("Payments recorded for gyms").parentElement as HTMLElement;
    expect([...card.querySelectorAll("p")].slice(1).map((p) => p.textContent)).toEqual([
      "EUR 12",
      "XAF 9,000",
      "Not GymOS revenue. Refunds are not deducted.",
    ]);
  });

  it("names no currency when there is no money", async () => {
    getPlatformMetrics.mockResolvedValue({ data: { ...metrics, totalPaymentsProcessed: null }, error: null });
    const child = (MetricsPage() as ReactElement<{ children: ReactElement }>).props.children;
    render(provide(await (child.type as () => Promise<ReactElement>)()));
    expect(screen.getByText("Payments recorded for gyms").nextElementSibling).toHaveTextContent(/^No data$/);
  });
});

describe("Money and reach", () => {
  beforeEach(() => {
    openTab = "money";
  });
  afterEach(() => {
    openTab = "usage";
  });

  const withMoney = [
    month("2026-11-01"),
    month("2026-12-01", {
      inProgress: true,
      subscriptionPayments: { XAF: 1500000, USD: 0 },
      moneyRecorded: { XAF: { cash: 1000, mobileMoney: 200, bankTransfer: 0 } },
      refunds: { XAF: 400 },
      activeCities: 1,
      gymsWithoutCity: 1,
    }),
  ];

  it("lists and charts each figure per currency, every amount with its currency", async () => {
    getMonthlyUsage.mockResolvedValueOnce({ data: withMoney, error: null });
    await renderPage(0);
    expect(headers()).toEqual([
      "Month",
      "Subscription payments received (USD)",
      "Subscription payments received (XAF)",
      "Recorded for gyms: cash (XAF)",
      "Recorded for gyms: mobile money (XAF)",
      "Recorded for gyms: bank transfer (XAF)",
      "Refunds (XAF)",
      "Cities with activity",
      "Gyms with visits, city not set",
    ]);
    expect(cells(1)).toEqual(["USD 0", "XAF 1,500,000", "XAF 1,000", "XAF 200", "XAF 0", "XAF 400", "1", "1"]);
    expect(cells(2)).toEqual(Array(8).fill("No data"));
    expect(money().getAllByRole("figure")).toHaveLength(8);
    const chart = money().getByText("Subscription payments received (XAF)", { selector: "figcaption" });
    expect(chart.closest("figure")).toHaveTextContent("December 2026: XAF 1.5M (In progress)");
    expect(money().getByText(/Figures as of Dec 5, 2026, 11:20/)).toBeInTheDocument();
    expect(money().getByText("The two figures below are all-time and leave out left-out gyms.")).toBeInTheDocument();
  });

  it("reads no data, with no currency, when there was never money", async () => {
    await renderPage(0);
    expect(headers()).toEqual([
      "Month",
      "Subscription payments received",
      "Recorded for gyms: cash",
      "Recorded for gyms: mobile money",
      "Recorded for gyms: bank transfer",
      "Refunds",
      "Cities with activity",
      "Gyms with visits, city not set",
    ]);
    expect(cells(1)).toEqual(Array(7).fill("No data"));
  });

  it("summarises the time to first check-in", async () => {
    await renderPage(0);
    const value = (label: string) => money().getByText(label).nextElementSibling;
    expect(value("Median days from gym creation to first check-in")).toHaveTextContent("7");
    expect(value("Gyms with no check-in yet")).toHaveTextContent("2");
  });

  it("reads no data for the median when no gym has a check-in", async () => {
    getMonthlyUsage.mockResolvedValueOnce({
      data: [month("2026-12-01", { medianDaysToFirstVisit: null, gymsWithoutVisit: 3 })],
      error: null,
    });
    await renderPage(0);
    expect(money().getByText("Median days from gym creation to first check-in").nextElementSibling).toHaveTextContent("No data");
  });
});

describe("Export CSV", () => {
  const button = () => screen.queryByRole("button", { name: "Export CSV" });

  const { createObjectURL, revokeObjectURL } = URL;
  afterEach(() => {
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    vi.restoreAllMocks();
  });

  /** Clicks the button and returns what would have been saved. */
  async function download(name: string) {
    const blobs: Blob[] = [];
    const filenames: string[] = [];
    URL.createObjectURL = (b) => (blobs.push(b as Blob), "blob:x");
    URL.revokeObjectURL = () => {};
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      filenames.push(this.download);
    });
    screen.getByRole("button", { name }).click();
    expect(filenames).toHaveLength(1);
    return { filename: filenames[0], text: await blobs[0].text() };
  }

  it("downloads the months on screen", async () => {
    await renderPage(1);
    const { filename, text } = await download("Export CSV");
    expect(filename).toMatch(/^gymos-platform-metrics-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(text).toContain("1 gym was left out");
    expect(text).toContain("\r\n2026-12 (In progress),2.5,,,4,,,");
    expect(text).toContain("\r\n2026-11,,,,0,,25,");
  });

  it("downloads in French with semicolons and a decimal comma", async () => {
    await renderPage(0, "fr");
    const { text } = await download("Exporter en CSV");
    expect(text).toContain(";Membres ajoutés;");
    expect(text).toContain("\r\n2026-12 (En cours);2,5;;;4;;;");
    expect(text).toContain("\r\n2026-11;;;;0;;25;");
  });

  it("has no button before anything is computed", async () => {
    getMonthlyUsage.mockResolvedValueOnce({ data: [], error: null });
    await renderPage(0);
    expect(button()).not.toBeInTheDocument();
  });

  it("has no button when the monthly figures fail to load", async () => {
    getMonthlyUsage.mockResolvedValueOnce({ data: null as never, error: { code: "x" } });
    await renderPage(0);
    expect(button()).not.toBeInTheDocument();
  });
});
