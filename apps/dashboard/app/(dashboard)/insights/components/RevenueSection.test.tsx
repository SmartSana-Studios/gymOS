/** Story 40.3: the revenue charts, table and comparison line. */
import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { TFunction } from "i18next";

import type { RevenueMonth } from "@/services/insights";
import { RevenueSection } from "./RevenueSection";

const t = ((key: string, options?: { amount?: string }) =>
  options?.amount ? `${key} ${options.amount}` : key) as unknown as TFunction;

const figures = {
  memberships: 10000,
  registrationFees: 2000,
  sessions: 1500,
  revenue: 13500,
  refunds: 500,
  net: 13000,
  payingMembers: 2,
  perPayingMember: 6750,
};
const none = {
  memberships: null,
  registrationFees: null,
  sessions: null,
  revenue: null,
  refunds: null,
  net: null,
  payingMembers: null,
  perPayingMember: null,
};
const row = (month: string, over: Partial<RevenueMonth> = {}): RevenueMonth => ({
  month,
  currency: "XAF",
  inProgress: false,
  toDay: null,
  previousToDay: null,
  previousNet: null,
  ...figures,
  ...over,
});
const current = (previousNet: number | null, over: Partial<RevenueMonth> = {}) =>
  row("2026-12-01", { inProgress: true, toDay: "2026-12-31", previousToDay: "2026-11-30", previousNet, ...over });

const show = (rows: RevenueMonth[]) => render(<RevenueSection rows={rows} locale="en" t={t} />);

describe("revenue section", () => {
  it("lists newest first, naming the currency on every amount, with no data apart from zero", () => {
    show([
      row("2026-10-01", none),
      row("2026-11-01", { memberships: 0, registrationFees: 0, sessions: 0, revenue: 0, refunds: 0, net: 0, payingMembers: 0, perPayingMember: null }),
      current(8000),
    ]);

    const rows = screen.getAllByRole("row").map((r) => r.textContent);
    expect(rows[1]).toBe(
      "December 2026insights.revenue.runningXAF 10,000XAF 2,000XAF 1,500XAF 13,500XAF 500XAF 13,0002XAF 6,750",
    );
    expect(rows[2]).toBe("November 2026" + "XAF 0".repeat(6) + "0insights.noData");
    expect(rows[3]).toBe("October 2026" + "insights.noData".repeat(8));
  });

  it("charts the total, its three parts, the refunds and the amount per paying member", () => {
    show([current(8000)]);

    expect(screen.getAllByRole("figure").map((f) => f.querySelector("figcaption")?.textContent)).toEqual(
      ["revenue", "memberships", "registrationFees", "sessions", "refunds", "perPayingMember"].map(
        (key) => `insights.revenue.${key} (XAF)`,
      ),
    );
    expect(screen.getAllByRole("listitem")[0]).toHaveAttribute("title", "December 2026: XAF 13,500 (insights.revenue.running)");
  });

  it("compares with the same days of last month", () => {
    show([current(10000)]);

    expect(screen.getByText(/December 1\s*–\s*31/)).toBeInTheDocument();
    expect(screen.getByText(/November 1\s*–\s*30/)).toBeInTheDocument();
    expect(screen.getByText("insights.revenue.up XAF 3,000 (+30%)")).toBeInTheDocument();
  });

  it("says down or unchanged, and gives no percentage against zero or nothing", () => {
    const { unmount } = show([current(26000)]);
    expect(screen.getByText("insights.revenue.down XAF 13,000 (-50%)")).toBeInTheDocument();
    unmount();

    const zero = show([current(0)]);
    expect(screen.getByText("insights.revenue.up XAF 13,000")).toBeInTheDocument();
    zero.unmount();

    show([current(null)]);
    expect(screen.queryByText(/insights\.revenue\.(up|down|same)/)).toBeNull();
    expect(screen.getByText("insights.noData")).toBeInTheDocument();
  });

  it("says unchanged, and drops a percentage that rounds to zero", () => {
    const same = show([current(13000)]);
    expect(screen.getByText("insights.revenue.same XAF 0")).toBeInTheDocument();
    same.unmount();

    show([current(12990)]);
    expect(screen.getByText("insights.revenue.up XAF 10")).toBeInTheDocument();
  });

  it("gives no percentage against a negative month", () => {
    show([current(-500)]);

    expect(screen.getByText("XAF -500")).toBeInTheDocument();
    expect(screen.getByText("insights.revenue.up XAF 13,500")).toBeInTheDocument();
  });

  it("draws the three parts on one scale", () => {
    show([current(0)]);

    const heights = screen
      .getAllByRole("figure")
      .slice(1, 4)
      .map((f) => f.querySelector<HTMLElement>("[data-state=in-progress]")?.style.height);
    expect(heights).toEqual(["100%", "20%", "15%"]);
  });

  it("mentions the Overview card only for one currency with sessions this month", () => {
    const one = show([current(0)]);
    expect(screen.getByText("insights.revenue.cardNote")).toBeInTheDocument();
    one.unmount();

    const none = show([row("2026-11-01"), current(0, { sessions: 0 })]);
    expect(screen.queryByText("insights.revenue.cardNote")).toBeNull();
    none.unmount();

    const two = show([current(0), current(0, { currency: "EUR" })]);
    expect(screen.queryByText("insights.revenue.cardNote")).toBeNull();
    two.unmount();

    // The card always says XAF, so another single currency does not match it.
    show([current(0, { currency: "EUR" })]);
    expect(screen.queryByText("insights.revenue.cardNote")).toBeNull();
  });

  it("keeps each currency apart", () => {
    show([current(0), current(0, { currency: "EUR", net: 20 })]);

    const tables = screen.getAllByRole("table");
    expect(tables.map((table) => table.getAttribute("aria-label"))).toEqual([
      "insights.revenue.title (EUR)",
      "insights.revenue.title (XAF)",
    ]);
    expect(within(tables[0]).queryByText(/XAF/)).toBeNull();
  });
});
