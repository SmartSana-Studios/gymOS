/**
 * Story 17.3 (AC #4, #5, #15). Two things are pinned here:
 *
 *  - Story 5.2 AC#1's role matrix, which had no automated test before this
 *    file: a Coach's sidebar contains the Coach Portal link and NO Payments,
 *    Members, Settings or Audit Log link. The owner case is the positive
 *    control -- an absence assertion that passes because nothing rendered at
 *    all would be worse than no test. Story 29.4 (UX V1.8 sidebar change): the
 *    Coach Portal item (label coach.portal.nav) is also shown to Owner,
 *    Supervisor and Manager, after Classes; never to Receptionist or Support.
 *  - The active-state rule: an exact match wins, otherwise the longest href
 *    the pathname sits under, never "/" by prefix.
 *
 * Rendered with `isMobileOpen={false}`: at `true`, `SidebarContent` renders
 * twice and every `getBy*` link query throws on the duplicate.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { MemberRole } from "@/services/session";

let pathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { signOut: async () => ({ error: null }) } }),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));

// Sidebar.tsx imports GymSwitcher, which pulls a "use server" actions module
// and next/headers into jsdom. availableGyms is empty below, so it never
// renders anyway.
vi.mock("./GymSwitcher", () => ({ GymSwitcher: () => null }));

import { Sidebar } from "./Sidebar";

function renderSidebar(role: MemberRole) {
  return render(
    <Sidebar role={role} gymId="gym-a" gymName="Gym A" availableGyms={[]} isMobileOpen={false} onCloseMobile={() => {}} />,
  );
}

/** The labels (i18n keys, via the mock above) of every link styled active. */
function activeLinkLabels(): string[] {
  return screen
    .getAllByRole("link")
    .filter((link) => link.className.includes("font-bold"))
    .map((link) => link.textContent ?? "");
}

describe("Sidebar", () => {
  it("after a successful sign-out the logout dialog is closed and re-armed for the next account", async () => {
    // jsdom has no showModal; mimic the browser, which throws if already open.
    const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
    const original = { showModal: proto.showModal, close: proto.close };
    proto.showModal = function (this: HTMLDialogElement) {
      if (this.open) throw new DOMException("already open", "InvalidStateError");
      this.setAttribute("open", "");
    };
    proto.close = function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    };
    try {
      render(
        <Sidebar role="owner" gymId="gym-a" gymName="Gym A" availableGyms={[]} isMobileOpen={false} onCloseMobile={() => {}} />,
      );
      const user = userEvent.setup();
      await user.click(screen.getAllByRole("button", { name: "sidebar.logout" })[0]!);
      const dialog = document.querySelector("dialog")!;
      expect(dialog.hasAttribute("open")).toBe(true);

      await user.click(screen.getAllByRole("button", { name: "sidebar.logout" }).at(-1)!);

      await waitFor(() => expect(dialog.hasAttribute("open")).toBe(false));
      // Not stuck in the "logging out" state for the next login.
      expect(screen.getAllByRole("button", { name: "sidebar.logout" }).every((b) => !(b as HTMLButtonElement).disabled)).toBe(true);
      // A second login/logout cycle on the same footer must not throw.
      await user.click(screen.getAllByRole("button", { name: "sidebar.logout" })[0]!);
      expect(dialog.hasAttribute("open")).toBe(true);
    } finally {
      proto.showModal = original.showModal;
      proto.close = original.close;
    }
  });

  describe("role matrix (Story 5.2 AC#1)", () => {
    it("renders only the Coach Portal link for a Coach", () => {
      pathname = "/coach";
      renderSidebar("coach");

      expect(screen.getByRole("link", { name: "coach.portal.nav" })).toHaveAttribute("href", "/coach");
      for (const absent of ["nav.payments", "nav.members", "nav.settings", "nav.auditLog"]) {
        expect(screen.queryByRole("link", { name: absent }), absent).toBeNull();
      }
      expect(screen.getAllByRole("link")).toHaveLength(1);
    });

    it("renders those same items for an Owner (positive control)", () => {
      renderSidebar("owner");

      for (const present of ["nav.payments", "nav.members", "nav.settings", "nav.auditLog"]) {
        expect(screen.getByRole("link", { name: present }), present).toBeInTheDocument();
      }
      expect(screen.getByRole("link", { name: "coach.portal.nav" })).toHaveAttribute("href", "/coach");
    });

    it("Story 23-6b: GymOS Support sees exactly what the allow-list covers, nothing else", () => {
      renderSidebar("support");

      const hrefs = screen.getAllByRole("link").map((l) => l.getAttribute("href"));
      expect(hrefs).toEqual(["/members", "/settings/staff", "/plans", "/subscriptions", "/payments", "/settings/landing-page", "/settings"]);
      for (const absent of ["nav.overview", "nav.attendance", "nav.classes", "nav.auditLog", "coach.portal.nav"]) {
        expect(screen.queryByRole("link", { name: absent }), absent).toBeNull();
      }
    });
  });

  describe("Coach Portal (Story 29.4: the picker for the three admin roles, the Coach's own portal for the Coach)", () => {
    it.each(["owner", "supervisor", "manager", "coach"] as const)("%s sees it, as a link to /coach", (role) => {
      pathname = "/";
      renderSidebar(role);
      expect(screen.getByRole("link", { name: "coach.portal.nav" })).toHaveAttribute("href", "/coach");
    });

    it.each(["receptionist", "support"] as const)("%s never sees it: absent from the DOM", (role) => {
      pathname = "/";
      renderSidebar(role);
      expect(screen.queryByRole("link", { name: "coach.portal.nav" })).toBeNull();
      expect(screen.queryByText("coach.portal.nav")).toBeNull();
      expect(document.querySelector('a[href="/coach"]')).toBeNull();
    });

    it.each(["owner", "supervisor", "manager"] as const)("%s: it sits after Classes and before the Audit Log", (role) => {
      pathname = "/";
      renderSidebar(role);
      const labels = screen.getAllByRole("link").map((l) => l.textContent);
      const i = labels.indexOf("coach.portal.nav");
      expect(labels[i - 1]).toBe("nav.classes");
      expect(labels[i + 1]).toBe("nav.auditLog");
    });

    it("the Coach still sees only that one link", () => {
      pathname = "/coach";
      renderSidebar("coach");
      expect(screen.getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual(["/coach"]);
    });
  });

  describe("Insights (Story 40.1: the gym-health cards' roles only)", () => {
    it.each(["owner", "supervisor", "manager"] as const)("%s sees it, just after Overview", (role) => {
      pathname = "/";
      renderSidebar(role);
      const hrefs = screen.getAllByRole("link").map((l) => l.getAttribute("href"));
      expect(hrefs.slice(0, 2)).toEqual(["/", "/insights"]);
    });

    it.each(["receptionist", "coach", "support"] as const)("%s has no entry", (role) => {
      pathname = "/";
      renderSidebar(role);
      expect(document.querySelector('a[href="/insights"]')).toBeNull();
    });
  });

  describe("My Website (Mon Siteweb)", () => {
    it.each(["owner", "supervisor", "support"] as const)("%s sees it, as a link to the landing page editor, placed just above Settings", (role) => {
      pathname = "/";
      renderSidebar(role);
      const labels = screen.getAllByRole("link").map((l) => l.textContent);
      const i = labels.indexOf("nav.myWebsite");
      expect(i).toBeGreaterThan(-1);
      expect(labels[i + 1]).toBe("nav.settings");
      expect(screen.getByRole("link", { name: "nav.myWebsite" })).toHaveAttribute("href", "/settings/landing-page");
    });

    it.each(["manager", "receptionist", "coach"] as const)("%s does not get it (the Landing page is not theirs)", (role) => {
      pathname = "/";
      renderSidebar(role);
      expect(screen.queryByRole("link", { name: "nav.myWebsite" })).toBeNull();
    });

    it("has its own background color, and the other rows do not", () => {
      pathname = "/";
      renderSidebar("owner");
      expect(screen.getByRole("link", { name: "nav.myWebsite" }).className).toContain("bg-accent/25");
      for (const other of ["nav.members", "nav.settings", "nav.plans"]) {
        expect(screen.getByRole("link", { name: other }).className, other).not.toContain("bg-accent");
      }
    });

    it("keeps a distinct background while it is the active page", () => {
      pathname = "/settings/landing-page";
      renderSidebar("owner");
      const cls = screen.getByRole("link", { name: "nav.myWebsite" }).className;
      expect(cls).toContain("bg-accent/40");
      expect(cls).not.toContain("bg-sidebar-foreground/10");
    });
  });

  describe("active state", () => {
    it.each([
      ["/", ["nav.overview"]],
      ["/members", ["nav.members"]],
      ["/members/new", ["nav.members"]],
      // The one place one href prefixes another: exact match must win.
      ["/settings/staff", ["nav.staff"]],
      ["/settings", ["nav.settings"]],
      // My Website lights on the editor and its publish screen, and Settings does not (the longer href wins).
      ["/settings/landing-page", ["nav.myWebsite"]],
      ["/settings/landing-page/publish", ["nav.myWebsite"]],
      ["/settings/staff/some-id", ["nav.staff"]],
      // A shared string prefix is not a child route.
      ["/membersarchive", []],
      ["/nowhere", []],
    ])("owner on %s lights %j", (path, expected) => {
      pathname = path;
      renderSidebar("owner");

      expect(activeLinkLabels()).toEqual(expected);
    });

    it.each(["/coach", "/coach/overview", "/coach/classes", "/coach/3f2b8c1e-5d4a-4e7b-9c1d-2a6f8e0b7d35"])(
      "coach on %s keeps Coach Portal lit",
      (path) => {
        pathname = path;
        renderSidebar("coach");

        expect(activeLinkLabels()).toEqual(["coach.portal.nav"]);
      },
    );

    it.each(["/coach", "/coach/classes", "/coach/overview", "/coach/3f2b8c1e-5d4a-4e7b-9c1d-2a6f8e0b7d35"])(
      "manager on %s keeps Coach Portal lit (the picker's tabs and member page)",
      (path) => {
        pathname = path;
        renderSidebar("manager");

        expect(activeLinkLabels()).toEqual(["coach.portal.nav"]);
      },
    );
  });

  // Story 33.3 (Epic 33 review): the quiet version label sits in the sidebar footer, is plain text, and is hidden in the 64 px icon rail.
  describe("version label", () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("shows v1.9 in the footer as plain text, hidden in the icon rail", () => {
      vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "1.9");
      renderSidebar("owner");

      const label = screen.getByText("v1.9");
      expect(label.closest("a")).toBeNull();
      expect(label.closest("button")).toBeNull();
      expect(label.className).toContain("hidden");
      expect(label.className).toContain("lg:block");
    });

    it("renders nothing when the build had no version", () => {
      vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "");
      renderSidebar("owner");

      expect(screen.queryByText(/^v\d/)).toBeNull();
    });
  });
});
