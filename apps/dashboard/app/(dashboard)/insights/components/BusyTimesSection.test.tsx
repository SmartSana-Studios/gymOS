/** Story 40.4: the busy-times grid -- every number readable with its day and hour, the hour range, and "no data". */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";

import en from "@/locales/en.json";
import fr from "@/locales/fr.json";
import type { BusyTimes } from "@/services/insights";

vi.mock("next/link", () => ({
  default: ({ href, children, scroll, ...rest }: { href: string; children: React.ReactNode; scroll?: boolean }) => {
    void scroll;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

import { BusyTimesSection } from "./BusyTimesSection";

async function show(data: BusyTimes | null, asked: 4 | 12 = 4, locale = "en") {
  const i18n = i18next.createInstance();
  await i18n.init({ lng: locale, resources: { en: { translation: en }, fr: { translation: fr } } });
  render(<BusyTimesSection data={data} asked={asked} params={{ month: "2026-11" }} locale={locale} t={i18n.t} />);
}

const times = (over: Partial<BusyTimes> = {}): BusyTimes => ({
  weeks: 4,
  from: "2026-11-23",
  to: "2026-12-20",
  cells: [
    { day: 1, hour: 18, average: 6 },
    { day: 7, hour: 20, average: 0.25 },
  ],
  ...over,
});

describe("busy times", () => {
  it("shows seven days and only the hours from the first visit to the last, each cell with its number, day and hour", async () => {
    await show(times());

    expect(screen.getAllByRole("columnheader")).toHaveLength(8);
    expect(screen.getAllByRole("rowheader").map((h) => h.textContent)).toEqual(["18:00", "19:00", "20:00"]);
    const cells = screen.getAllByRole("cell");
    expect(cells).toHaveLength(21);
    expect(cells[0].textContent).toBe("Monday 18:00: 6");
    expect(cells[7].textContent).toBe("Monday 19:00: 0");
    expect(cells[20].textContent).toBe("Sunday 20:00: 0.3");
    // The busiest is the darkest step, a quiet one the lightest, an empty one unshaded.
    expect([cells[0], cells[20], cells[7]].map((c) => c.getAttribute("data-step"))).toEqual(["4", "1", "0"]);
    expect(screen.getByText("Averaged over 4 weeks, Nov 23, 2026 to Dec 20, 2026.")).toBeInTheDocument();
    expect(screen.getByText("A stronger colour means busier, compared within this grid only.")).toBeInTheDocument();
  });

  it("links both periods, keeping the page's other choices", async () => {
    await show(times(), 12);

    expect(screen.getByRole("link", { name: "Last 4 weeks" })).toHaveAttribute("href", "/insights?month=2026-11&weeks=4");
    const twelve = screen.getByRole("link", { name: "Last 12 weeks" });
    expect(twelve).toHaveAttribute("href", "/insights?month=2026-11&weeks=12");
    expect(twelve).toHaveAttribute("aria-current", "true");
  });

  it("says when the window is shorter than asked", async () => {
    await show(times({ weeks: 1, from: "2026-12-14" }));

    expect(
      screen.getByText("Averaged over 1 week, Dec 14, 2026 to Dec 20, 2026. Weeks before your gym’s first recorded check-in are not counted."),
    ).toBeInTheDocument();
  });

  it("reads no data, with no grid, when the window has no visit", async () => {
    await show(times({ cells: [] }));

    expect(screen.getByText("No data")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText("There is no full week of check-ins yet.")).toBeNull();
  });

  it("reads no data when no week has finished", async () => {
    await show(times({ weeks: 0, from: null, to: null, cells: [] }));

    expect(screen.getByText("No data")).toBeInTheDocument();
    expect(screen.getByText("There is no full week of check-ins yet.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("speaks French, days and decimals included", async () => {
    await show(times(), 4, "fr");

    expect(screen.getByRole("heading", { name: "Jours et heures d’affluence" })).toBeInTheDocument();
    expect(screen.getAllByRole("cell")[20].textContent).toBe("dimanche 20:00: 0,3");
  });

  it("says so when it cannot be read", async () => {
    await show(null);

    expect(screen.getByText("Busy days and hours are unavailable right now.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
