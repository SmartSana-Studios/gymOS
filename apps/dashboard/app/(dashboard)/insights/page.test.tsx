/**
 * Story 40.1: the Insights page's server composition -- the role gate, the URL's month and page, and the default month.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";

vi.mock("@/lib/i18n/get-request-locale", () => ({ getRequestLocale: vi.fn(async () => "en") }));
vi.mock("@/lib/i18n/get-server-translation", () => ({
  getServerTranslation: vi.fn(async () => ({ t: (key: string) => key })),
}));

const redirect = vi.fn((url: string) => {
  throw new Error(`redirect:${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));

const getDashboardShellContext = vi.fn();
vi.mock("@/services/session", () => ({ getDashboardShellContext: () => getDashboardShellContext() }));

const getRenewalMonths = vi.fn();
const getLostMembers = vi.fn();
const getAbsentMembers = vi.fn();
const getAbsentGuests = vi.fn();
const getRevenueMonths = vi.fn();
const getBusyTimes = vi.fn();
vi.mock("@/services/insights", () => ({
  getAbsentMembers: (args: unknown) => getAbsentMembers(args),
  getAbsentGuests: (args: unknown) => getAbsentGuests(args),
  getRenewalMonths: () => getRenewalMonths(),
  getRevenueMonths: () => getRevenueMonths(),
  getBusyTimes: (weeks: number) => getBusyTimes(weeks),
  getLostMembers: (args: unknown) => getLostMembers(args),
}));

// The tabs have their own tests; here every section is on screen, so the page's composition can be checked at once.
vi.mock("@/components/shared/SectionTabs", () => ({
  SectionTabs: ({ tabs }: { tabs: { key: string; content: ReactElement }[] }) => (
    <>
      {tabs.map((tab) => (
        <div key={tab.key}>{tab.content}</div>
      ))}
    </>
  ),
}));

const listProps = vi.fn();
vi.mock("./components/LostMembersList", () => ({
  LostMembersList: (props: Record<string, unknown>) => {
    listProps(props);
    return null;
  },
}));

const absentProps = vi.fn();
vi.mock("./components/AbsentList", () => ({
  AbsentList: (props: Record<string, unknown>) => {
    absentProps(props);
    return null;
  },
}));

const revenueProps = vi.fn();
vi.mock("./components/RevenueSection", () => ({
  RevenueSection: (props: Record<string, unknown>) => {
    revenueProps(props);
    return <h2>{"revenue-section"}</h2>;
  },
}));

const busyProps = vi.fn();
vi.mock("./components/BusyTimesSection", () => ({
  BusyTimesSection: (props: Record<string, unknown>) => {
    busyProps(props);
    return null;
  },
}));

import InsightsPage from "./page";

async function renderPage(search: Record<string, string> = {}) {
  const boundary = InsightsPage({ searchParams: Promise.resolve(search) }) as ReactElement<{ children: ReactElement }>;
  const child = boundary.props.children;
  render((await (child.type as (p: unknown) => Promise<ReactElement>)(child.props)) as ReactElement);
}

const month = (m: string, figures: Partial<Record<"expired" | "renewed" | "lost" | "rate", number>> = {}, provisional = false) => ({
  month: m,
  inProgress: false,
  provisional,
  expired: null,
  renewed: null,
  lost: null,
  rate: null,
  ...figures,
});

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  listProps.mockReset();
  absentProps.mockReset();
  revenueProps.mockReset();
  busyProps.mockReset();
  getBusyTimes.mockReset().mockResolvedValue({ data: { weeks: 4, from: null, to: null, cells: [] }, error: null });
  getRevenueMonths.mockReset().mockResolvedValue({ data: [], error: null });
  getAbsentMembers.mockReset().mockResolvedValue({ data: { rows: [], total: 0 }, error: null });
  getAbsentGuests.mockReset().mockResolvedValue({ data: { rows: [], total: 0 }, error: null });
  redirect.mockClear();
  getDashboardShellContext.mockReset().mockResolvedValue({ data: { role: "manager" }, error: null });
  getRenewalMonths.mockReset().mockResolvedValue({
    data: [
      month("2026-10-01"),
      month("2026-11-01", { expired: 4, renewed: 3, lost: 1, rate: 0.75 }),
      month("2026-12-01", { expired: 2, renewed: 0, lost: 0, rate: 0 }, true),
    ],
    error: null,
  });
  getLostMembers.mockReset().mockResolvedValue({ data: { rows: [], total: 0 }, error: null });
});

describe("insights page", () => {
  it.each(["owner", "supervisor", "manager"])("shows %s the renewal values, with no data apart from zero", async (role) => {
    getDashboardShellContext.mockResolvedValue({ data: { role }, error: null });
    await renderPage();

    const rows = screen.getAllByRole("row").map((r) => r.textContent);
    expect(rows[1]).toBe("December 2026insights.provisional200%0");
    expect(rows[2]).toBe("November 20264375%1");
    expect(rows[3]).toBe("October 2026" + "insights.noData".repeat(4));
  });

  it.each(["receptionist", "coach", "support", "member"])("refuses %s without reading anything", async (role) => {
    getDashboardShellContext.mockResolvedValue({ data: { role }, error: null });
    await renderPage();

    expect(screen.getByText("errors.permissionDenied")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(getRenewalMonths).not.toHaveBeenCalled();
    expect(getLostMembers).not.toHaveBeenCalled();
    expect(getAbsentMembers).not.toHaveBeenCalled();
    expect(getAbsentGuests).not.toHaveBeenCalled();
    expect(getRevenueMonths).not.toHaveBeenCalled();
    expect(getBusyTimes).not.toHaveBeenCalled();
  });

  it("without a month, leaves the choice to the database and labels the latest month with a lost member", async () => {
    await renderPage();

    expect(getLostMembers).toHaveBeenCalledWith({ month: undefined, page: 1, pageSize: 25 });
    expect(listProps).toHaveBeenCalledWith(expect.objectContaining({ month: "2026-11-01" }));
  });

  it("labels the current month when no month has a loss", async () => {
    getRenewalMonths.mockResolvedValue({
      data: [month("2026-11-01", { expired: 4, renewed: 4, lost: 0, rate: 1 }), month("2026-12-01")],
      error: null,
    });
    await renderPage();

    expect(listProps).toHaveBeenCalledWith(expect.objectContaining({ month: "2026-12-01" }));
  });

  it("says so when the lost members cannot be read", async () => {
    getLostMembers.mockResolvedValue({ data: null, error: { message: "boom" } });
    await renderPage();

    expect(screen.getByText("insights.lost.unavailable")).toBeInTheDocument();
    expect(listProps).not.toHaveBeenCalled();
  });

  it("tells both stopped-coming lists when the gym has no check-in yet", async () => {
    getAbsentMembers.mockResolvedValue({ data: { rows: [], total: 0, noCheckIns: true }, error: null });
    await renderPage();

    expect(absentProps).toHaveBeenCalledWith(expect.objectContaining({ kind: "members", noCheckIns: true }));
    expect(absentProps).toHaveBeenCalledWith(expect.objectContaining({ kind: "guests", noCheckIns: true }));
  });

  it("reads the month and page from the URL", async () => {
    getLostMembers.mockResolvedValue({ data: { rows: [{ memberId: "m1" }], total: 11 }, error: null });
    await renderPage({ month: "2026-12", page: "2", size: "10" });

    expect(getLostMembers).toHaveBeenCalledWith({ month: "2026-12-01", page: 2, pageSize: 10 });
    expect(listProps).toHaveBeenCalledWith(expect.objectContaining({ month: "2026-12-01", page: 2, pageSize: 10 }));
  });

  it("goes back to the default for a month outside the twelve shown", async () => {
    await expect(renderPage({ month: "2019-01" })).rejects.toThrow(/^redirect:\/insights$/);
  });

  it("keeps the other lists' pages when it drops an unknown month", async () => {
    await expect(
      renderPage({ month: "2019-01", page: "2", size: "10", absentPage: "3", absentSize: "50", guestPage: "2", guestSize: "5" }),
    ).rejects.toThrow("redirect:/insights?absentPage=3&absentSize=50&guestPage=2&guestSize=5");
  });

  it("goes back to the first page from a page past the end", async () => {
    await expect(renderPage({ month: "2026-11", page: "3", size: "10" })).rejects.toThrow(
      "redirect:/insights?month=2026-11&size=10",
    );
  });

  it("clamps a huge page so the database offset cannot overflow", async () => {
    await expect(renderPage({ page: "999999999999" })).rejects.toThrow("redirect:/insights?size=25");
    expect(getLostMembers).toHaveBeenCalledWith({ month: undefined, page: 1_000_000, pageSize: 25 });
  });

  it("tells the list when the chosen month had nothing to measure", async () => {
    await renderPage({ month: "2026-10" });

    expect(listProps).toHaveBeenCalledWith(expect.objectContaining({ noData: true }));
  });

  it("words each chart column: provisional, no data, normal", async () => {
    await renderPage();

    const items = screen.getAllByRole("listitem").map((li) => li.getAttribute("title"));
    expect(items).toEqual([
      "October 2026: insights.noData",
      "November 2026: 75%",
      "December 2026: 0% (insights.provisional)",
      "October 2026: insights.noData",
      "November 2026: 1",
      "December 2026: 0 (insights.provisional)",
    ]);
  });

  it("shows both stopped-coming lists, each with its own page from the URL", async () => {
    getAbsentMembers.mockResolvedValue({ data: { rows: [{ memberId: "m1" }], total: 40 }, error: null });
    await renderPage({ absentPage: "2", absentSize: "10" });

    expect(getAbsentMembers).toHaveBeenCalledWith({ page: 2, pageSize: 10 });
    expect(getAbsentGuests).toHaveBeenCalledWith({ page: 1, pageSize: 25 });
    expect(absentProps).toHaveBeenCalledWith(expect.objectContaining({ kind: "members", total: 40, page: 2, pageSize: 10 }));
    expect(absentProps).toHaveBeenCalledWith(expect.objectContaining({ kind: "guests", total: 0, page: 1 }));
    expect(screen.getByText("insights.absent.visitsNote")).toBeInTheDocument();
  });

  it("restarts only the list whose page is past the end", async () => {
    await expect(renderPage({ month: "2026-11", guestPage: "9", guestSize: "10", absentSize: "50" })).rejects.toThrow(
      "redirect:/insights?month=2026-11&guestSize=10&absentSize=50",
    );
  });

  it("says so when one stopped-coming list cannot be read", async () => {
    getAbsentGuests.mockResolvedValue({ data: null, error: { message: "boom" } });
    await renderPage();

    expect(screen.getByText("insights.absent.guests.unavailable")).toBeInTheDocument();
    expect(screen.queryByText("insights.absent.members.unavailable")).toBeNull();
  });

  it("hands the revenue rows to their section, above renewals", async () => {
    getRevenueMonths.mockResolvedValue({ data: [{ month: "2026-12-01" }], error: null });
    await renderPage();

    expect(revenueProps).toHaveBeenCalledWith(expect.objectContaining({ rows: [{ month: "2026-12-01" }] }));
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent).slice(0, 2)).toEqual([
      "revenue-section",
      "insights.renewals.title",
    ]);
  });

  it("says so when revenue cannot be read", async () => {
    getRevenueMonths.mockResolvedValue({ data: null, error: { message: "boom" } });
    await renderPage();

    expect(screen.getByText("insights.revenue.unavailable")).toBeInTheDocument();
    expect(revenueProps).not.toHaveBeenCalled();
  });

  it("says so when the figures cannot be read, rather than showing zeros", async () => {
    getRenewalMonths.mockResolvedValue({ data: null, error: { message: "boom" } });
    await renderPage();

    expect(screen.getByText("insights.renewalsUnavailable")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it.each([
    [{}, 4],
    [{ weeks: "12" }, 12],
    [{ weeks: "52" }, 4],
  ])("reads the busy-times period from the URL %j", async (search, weeks) => {
    await renderPage(search as Record<string, string>);

    expect(getBusyTimes).toHaveBeenCalledWith(weeks);
    expect(busyProps).toHaveBeenCalledWith(expect.objectContaining({ asked: weeks, params: search }));
  });

  it("keeps the busy-times period when it drops an unknown month", async () => {
    await expect(renderPage({ month: "2019-01", weeks: "12" })).rejects.toThrow("redirect:/insights?weeks=12");
  });

  it("hands a failed busy-times read to its section as no data to show", async () => {
    getBusyTimes.mockResolvedValue({ data: null, error: { message: "boom" } });
    await renderPage();

    expect(busyProps).toHaveBeenCalledWith(expect.objectContaining({ data: null }));
  });
});
