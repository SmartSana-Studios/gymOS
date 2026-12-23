/** Story 40.1: the lost list -- its columns, the link to the member, and the month choice. */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const push = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), useSearchParams: () => new URLSearchParams(search) }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));

import { LostMembersList } from "./LostMembersList";

const base = { months: ["2026-10-01", "2026-11-01"], month: "2026-11-01", noData: false, page: 1, pageSize: 25 };
const row = { memberId: "m1", name: "ALICE", phone: "+237680000001", planName: "MONTHLY", expiryDate: "2026-11-08", cameBack: false };

describe("LostMembersList", () => {
  it("shows name, phone, plan and expiry date, and links to the member", () => {
    render(
      <LostMembersList
        {...base}
        total={1}
        rows={[row]}
      />,
    );

    expect(screen.getByRole("link", { name: "ALICE" })).toHaveAttribute("href", "/members?memberId=m1");
    expect(screen.getAllByRole("row")[1]?.textContent).toBe("ALICE+237680000001MONTHLYNov 8, 2026");
  });

  it("names the section by its heading", () => {
    render(<LostMembersList {...base} total={0} rows={[]} />);

    expect(screen.getByRole("region", { name: "insights.lost.title" })).toBeInTheDocument();
  });

  it("marks a member who came back", () => {
    render(<LostMembersList {...base} total={1} rows={[{ ...row, cameBack: true }]} />);

    expect(screen.getByText("insights.lost.cameBack")).toBeInTheDocument();
  });

  it("says no data, not no lost members, for a month with nothing to measure", () => {
    render(<LostMembersList {...base} noData total={0} rows={[]} />);

    expect(screen.getByText("insights.noData")).toBeInTheDocument();
    expect(screen.queryByText("insights.lost.empty")).toBeNull();
  });

  it("puts the next page and a new page size in the URL", async () => {
    render(<LostMembersList {...base} total={60} rows={[row]} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "pagination.next" }));
    expect(push).toHaveBeenLastCalledWith("/insights?month=2026-11&page=2&size=25", { scroll: false });
    await user.selectOptions(screen.getByRole("combobox", { name: "pagination.rowsPerPage" }), "50");
    expect(push).toHaveBeenLastCalledWith("/insights?month=2026-11&page=1&size=50", { scroll: false });
  });

  it("keeps the other lists' pages in the URL", async () => {
    search = "absentPage=2&absentSize=10&page=1";
    render(<LostMembersList {...base} total={60} rows={[row]} />);

    await userEvent.setup().click(screen.getByRole("button", { name: "pagination.next" }));
    expect(push).toHaveBeenLastCalledWith("/insights?absentPage=2&absentSize=10&page=2&month=2026-11&size=25", { scroll: false });
    search = "";
  });

  it("offers the months newest first and opens the chosen one from its first page", async () => {
    render(<LostMembersList {...base} total={0} rows={[]} />);

    expect(screen.getByText("insights.lost.empty")).toBeInTheDocument();
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["November 2026", "October 2026"]);
    await userEvent.setup().selectOptions(screen.getByRole("combobox", { name: "insights.renewals.month" }), "2026-10-01");
    expect(push).toHaveBeenCalledWith("/insights?month=2026-10&page=1&size=25", { scroll: false });
  });
});
