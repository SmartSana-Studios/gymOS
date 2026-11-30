import { afterEach, describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { VersionLabel } from "./VersionLabel";

const saved = process.env.NEXT_PUBLIC_APP_VERSION;

afterEach(() => {
  if (saved === undefined) delete process.env.NEXT_PUBLIC_APP_VERSION;
  else process.env.NEXT_PUBLIC_APP_VERSION = saved;
});

describe("VersionLabel", () => {
  it("renders one plain text v1.9 with no link or button role", () => {
    process.env.NEXT_PUBLIC_APP_VERSION = "1.9";
    render(<VersionLabel />);
    expect(screen.getByText("v1.9")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders nothing when the variable is empty or unset", () => {
    process.env.NEXT_PUBLIC_APP_VERSION = "";
    const empty = render(<VersionLabel />);
    expect(empty.container.innerHTML).toBe("");
    delete process.env.NEXT_PUBLIC_APP_VERSION;
    const unset = render(<VersionLabel />);
    expect(unset.container.innerHTML).toBe("");
  });
});
