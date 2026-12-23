import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const replace = vi.fn();
let query = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/insights",
  useSearchParams: () => new URLSearchParams(query),
}));

import { SectionTabs } from "./SectionTabs";

const tabs = [
  { key: "one", label: "One", content: <p>{"first content"}</p> },
  { key: "two", label: "Two", content: <p>{"second content"}</p> },
];

describe("SectionTabs", () => {
  beforeEach(() => {
    replace.mockReset();
    query = "";
  });

  it.each(["", "tab=nonsense"])("opens the first tab for %j", (search) => {
    query = search;
    render(<SectionTabs param="tab" tabs={tabs} />);
    expect(screen.getByText("first content")).toBeInTheDocument();
    expect(screen.queryByText("second content")).not.toBeInTheDocument();
  });

  it("opens the tab named in the address", () => {
    query = "tab=two";
    render(<SectionTabs param="tab" tabs={tabs} />);
    expect(screen.getByText("second content")).toBeInTheDocument();
  });

  it("records the chosen tab and keeps the rest of the address", () => {
    query = "weeks=12";
    render(<SectionTabs param="tab" tabs={tabs} />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Two" }), { button: 0 });
    expect(screen.getByText("second content")).toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith("/insights?weeks=12&tab=two", { scroll: false });
  });
});
