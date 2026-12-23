/** Story 40.2: a stopped-coming list -- total, columns, "never", the link to the member, and its own paging. */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams("month=2026-11&page=3"),
}));
const translate = vi.fn<(key: string, options?: unknown) => string>((key) => key);
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: translate, i18n: { language: "en" } }),
}));

import { AbsentList } from "./AbsentList";

const row = { memberId: "m1", name: "ALICE", phone: "+237680000001", lastVisit: "2026-11-30", expiryDate: "2027-01-08" };

describe("AbsentList", () => {
  it("shows the total, last visit and expiry date, and links to the member", () => {
    render(<AbsentList kind="members" rows={[row, { ...row, memberId: "m2", name: "BOB", lastVisit: null }]} total={2} page={1} pageSize={25} />);

    expect(screen.getByRole("heading").textContent).toBe("insights.absent.members.title (2)");
    expect(screen.getByRole("link", { name: "ALICE" })).toHaveAttribute("href", "/members?memberId=m1");
    const rows = screen.getAllByRole("row").map((r) => r.textContent);
    expect(rows[1]).toBe("ALICE+237680000001Nov 30, 2026Jan 8, 2027");
    expect(rows[2]).toBe("BOB+237680000001insights.absent.neverJan 8, 2027");
  });

  it("has no expiry column for guests", () => {
    render(<AbsentList kind="guests" rows={[{ ...row, expiryDate: null }]} total={1} page={1} pageSize={25} />);

    expect(screen.queryByText("insights.lost.expiryDate")).toBeNull();
    expect(screen.getAllByRole("row")[1]?.textContent).toBe("ALICE+237680000001Nov 30, 2026");
  });

  it("says so when empty", () => {
    render(<AbsentList kind="guests" rows={[]} total={0} page={1} pageSize={25} />);

    expect(screen.getByText("insights.absent.guests.empty")).toBeInTheDocument();
  });

  it("names each section by its heading", () => {
    render(<AbsentList kind="guests" rows={[]} total={0} page={1} pageSize={25} />);

    expect(screen.getByRole("region", { name: "insights.absent.guests.title (0)" })).toBeInTheDocument();
  });

  it.each(["members", "guests"] as const)("gives the %s explanation the rule's values", (kind) => {
    render(<AbsentList kind={kind} rows={[]} total={0} page={1} pageSize={25} />);

    expect(translate).toHaveBeenCalledWith(`insights.absent.${kind}.explanation`, { days: 14, guestVisits: 2, windowDays: 90 });
  });

  it("starts from the first page on a new page size", async () => {
    render(<AbsentList kind="members" rows={[row]} total={60} page={2} pageSize={25} />);

    await userEvent.setup().selectOptions(screen.getByRole("combobox", { name: "pagination.rowsPerPage" }), "50");
    expect(push).toHaveBeenLastCalledWith("/insights?month=2026-11&page=3&absentPage=1&absentSize=50", { scroll: false });
  });

  it.each([
    ["members", "absent"],
    ["guests", "guest"],
  ] as const)("pages the %s list without touching the others", async (kind, prefix) => {
    render(<AbsentList kind={kind} rows={[row]} total={60} page={1} pageSize={25} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "pagination.next" }));
    expect(push).toHaveBeenLastCalledWith(`/insights?month=2026-11&page=3&${prefix}Page=2&${prefix}Size=25`, { scroll: false });
  });
});
