"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import type { MemberRole } from "@/services/session";
import {
  CalendarDays,
  ChartColumn,
  ClipboardList,
  CreditCard,
  Dumbbell,
  Globe,
  LayoutDashboard,
  ScrollText,
  Settings,
  Tag,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { GymSwitcher } from "./GymSwitcher";
import { VersionLabel } from "./VersionLabel";

// Story 23-6b: "support" (GymOS Support) sees only what the database allow-list covers (members, staff creation, plans, subscriptions,
// payments, settings); Overview, Attendance, Classes and the Audit Log are not on it.
// Role visibility matrix (EXPERIENCE.md, Admin Dashboard -- Sidebar). Kept
// as a flat, explicit table -- no derived "role level" abstraction that
// isn't in the spec. A Coach session matches only the Coach Portal row. `labelKey`
// (not a literal label) since the translated string can only be looked up
// inside the component via useTranslation().
const NAV_ITEMS: {
  labelKey: string;
  href: string;
  icon: typeof LayoutDashboard;
  roles: MemberRole[];
  /** A call-to-action row: it carries its own background color so it stands out from the plain items. */
  highlight?: boolean;
}[] = [
  { labelKey: "nav.overview", href: "/", icon: LayoutDashboard, roles: ["receptionist", "manager", "supervisor", "owner"] },
  // Story 40.1: the same people as the Overview's gym-health cards; the page and the database functions refuse everyone else.
  { labelKey: "nav.insights", href: "/insights", icon: ChartColumn, roles: ["manager", "supervisor", "owner"] },
  { labelKey: "nav.members", href: "/members", icon: Users, roles: ["receptionist", "manager", "supervisor", "owner", "support"] },
  { labelKey: "nav.staff", href: "/settings/staff", icon: UserCog, roles: ["owner", "supervisor", "support"] },
  { labelKey: "nav.plans", href: "/plans", icon: Tag, roles: ["manager", "supervisor", "owner", "support"] },
  { labelKey: "nav.subscriptions", href: "/subscriptions", icon: CreditCard, roles: ["manager", "supervisor", "owner", "support"] },
  { labelKey: "nav.payments", href: "/payments", icon: Wallet, roles: ["receptionist", "manager", "supervisor", "owner", "support"] },
  { labelKey: "nav.attendance", href: "/attendance", icon: ClipboardList, roles: ["receptionist", "manager", "supervisor", "owner"] },
  // Story 12.3 widened this one item to include supervisor. The gap it noted
  // ("scoped to only this nav item, not nav.attendance above") is now closed:
  // every Manager item above carries supervisor, per EXPERIENCE.md:206's
  // "Manager-plus" definition, alongside migration 0093's RLS/RPC widening.
  { labelKey: "nav.classes", href: "/classes", icon: CalendarDays, roles: ["receptionist", "manager", "owner", "supervisor"] },
  // Story 29.4 (EXPERIENCE.md, V1.8 sidebar change): the Coach Portal is the Coach's own portal, and for Owner, Supervisor and Manager the coach picker. It sits after
  // Classes. Receptionist and GymOS Support never see it (the route answers them with the permission message).
  { labelKey: "coach.portal.nav", href: "/coach", icon: Dumbbell, roles: ["coach", "manager", "supervisor", "owner"] },
  { labelKey: "nav.auditLog", href: "/audit", icon: ScrollText, roles: ["manager", "supervisor", "owner"] },
  // The gym's public website: same people as the Landing page row of Settings (Owner, Supervisor, assigned support). Highlighted, placed above
  // Settings. /settings/landing-page is longer than /settings, so resolveActiveHref lights this row (and not Settings) on the editor and publish screens.
  { labelKey: "nav.myWebsite", href: "/settings/landing-page", icon: Globe, roles: ["owner", "supervisor", "support"], highlight: true },
  { labelKey: "nav.settings", href: "/settings", icon: Settings, roles: ["owner", "supervisor", "support"] },
];

/**
 * Story 17.3: which nav item is lit. An exact match wins; otherwise the item
 * whose href the pathname sits under (followed by "/"), longest first -- so
 * Coach Portal stays lit on /coach/overview and /coach/[memberId], and
 * /settings/staff lights Staff rather than both Staff and Settings. "/" is
 * never a prefix: it would light Overview on every route. Chosen once over
 * the whole list, because "longest wins" is not a per-item predicate.
 */
function resolveActiveHref(hrefs: string[], pathname: string): string | null {
  if (hrefs.includes(pathname)) return pathname;
  let active: string | null = null;
  for (const href of hrefs) {
    if (href !== "/" && pathname.startsWith(`${href}/`) && href.length > (active?.length ?? 0)) {
      active = href;
    }
  }
  return active;
}

/**
 * Rendered twice: once inside the fixed `<aside>` (which becomes a 64px
 * icon-only rail at 768-1023px -- `railAware` hides labels below the `lg`
 * breakpoint there), and once inside the <768px overlay (`railAware=false`
 * -- an opened overlay is always the *full* sidebar per EXPERIENCE.md,
 * never a rail, regardless of viewport width).
 */
function SidebarContent({
  role,
  gymId,
  gymName,
  availableGyms,
  railAware,
  onNavigate,
}: {
  role: MemberRole;
  gymId: string;
  gymName: string;
  availableGyms: { gymId: string; gymName: string; role: MemberRole }[];
  railAware: boolean;
  onNavigate: () => void;
}) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const activeHref = resolveActiveHref(
    items.map((item) => item.href),
    pathname,
  );
  const labelClass = railAware ? "hidden truncate lg:inline" : "truncate";

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex flex-col gap-1 border-b border-sidebar-foreground/10 p-4">
        <span className={cn("text-lg font-semibold", railAware && "hidden lg:inline")}>GymOS</span>
        {availableGyms.length > 1 ? (
          <GymSwitcher
            currentGymId={gymId}
            currentGymName={gymName}
            availableGyms={availableGyms}
            railAware={railAware}
            onNavigate={onNavigate}
          />
        ) : (
          <span
            className={cn(
              "max-w-[200px] truncate text-sm text-sidebar-foreground/70",
              railAware && "hidden lg:inline",
            )}
            title={gymName}
          >
            {gymName}
          </span>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
        {items.map((item) => {
          const isActive = item.href === activeHref;
          const Icon = item.icon;
          const label = t(item.labelKey);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              title={label}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground",
                item.highlight && "bg-accent/25 font-medium text-sidebar-foreground hover:bg-accent/35",
                isActive &&
                  (item.highlight
                    ? "border-l-[3px] border-accent bg-accent/40 pl-[9px] font-bold text-sidebar-foreground"
                    : "border-l-[3px] border-accent bg-sidebar-foreground/10 pl-[9px] font-bold text-sidebar-foreground"),
              )}
            >
              <Icon size={18} className="shrink-0" />
              <span className={labelClass}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <SidebarFooter railAware={railAware} />
    </div>
  );
}

export function Sidebar({
  role,
  gymId,
  gymName,
  availableGyms,
  isMobileOpen,
  onCloseMobile,
}: {
  role: MemberRole;
  gymId: string;
  gymName: string;
  availableGyms: { gymId: string; gymName: string; role: MemberRole }[];
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { t } = useTranslation();

  // Escape dismisses the mobile overlay, matching the native <dialog>
  // elements elsewhere in this codebase (Review finding: this overlay had
  // no keyboard dismissal path at all).
  useEffect(() => {
    if (!isMobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onCloseMobile();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  return (
    <>
      {/* >=1024px: fixed 240px sidebar. 768-1023px: 64px icon rail. Sticky +
          h-screen keeps it pinned to the viewport instead of stretching to
          match (and scrolling away with) the main content column's height. */}
      <aside className="sticky top-0 hidden h-screen shrink-0 md:block md:w-16 lg:w-60">
        <SidebarContent
          role={role}
          gymId={gymId}
          gymName={gymName}
          availableGyms={availableGyms}
          railAware
          onNavigate={onCloseMobile}
        />
      </aside>

      {/* <768px: hidden unless opened, rendered as a left overlay with backdrop. */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t("sidebar.navigationMenu")}
        >
          <div className="absolute inset-0 bg-black/50" onClick={onCloseMobile} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 w-60">
            <SidebarContent
              role={role}
              gymId={gymId}
              gymName={gymName}
              availableGyms={availableGyms}
              railAware={false}
              onNavigate={onCloseMobile}
            />
          </aside>
        </div>
      )}
    </>
  );
}

function SidebarFooter({ railAware }: { railAware: boolean }) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    // Guard on `open`: when the layout is kept alive across a logout and the next
    // login (cache components hide/show it), this effect re-runs with the dialog
    // already open and showModal() would throw InvalidStateError.
    const dialog = dialogRef.current;
    if (confirming && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [confirming]);

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      // Surface the failure and keep the dialog open (Review finding: this
      // previously had no error handling at all -- on rejection, nothing
      // was shown and the dialog never closed).
      setLogoutError(t("common.somethingWentWrong"));
      setLoggingOut(false);
      return;
    }
    // This footer can outlive the session (the layout is kept alive), so leave it
    // in its initial state for the next account that signs in.
    dialogRef.current?.close();
    setConfirming(false);
    setLoggingOut(false);
    router.push("/auth/login");
  }

  // Identity (name, role) and the language/theme switches moved to the
  // TopBar, which is now persistent at every width. Log out stays here on
  // purpose: it is destructive and confirmation-gated, so it does not belong
  // in a row of one-tap switches.
  return (
    <div className="flex flex-col gap-3 border-t border-sidebar-foreground/10 p-4">
      <Button
        type="button"
        variant="outline"
        size="sm"
        title={t("sidebar.logout")}
        className={cn(
          "bg-transparent text-sidebar-foreground hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground",
          railAware && "lg:w-full",
        )}
        onClick={() => setConfirming(true)}
      >
        <span className={railAware ? "hidden lg:inline" : undefined}>{t("sidebar.logout")}</span>
      </Button>

      {/* Story 33.3: hidden in the 64 px icon rail, shown in the full sidebar and the mobile overlay. */}
      <VersionLabel className={cn("text-sidebar-foreground/70", railAware && "hidden lg:block")} />

      <dialog
        ref={dialogRef}
        onClose={() => {
          setConfirming(false);
          setLogoutError(null);
        }}
        onCancel={(e) => {
          if (loggingOut) e.preventDefault();
        }}
        className="w-full max-w-[360px] rounded-md border bg-background p-0 text-foreground backdrop:bg-black/50"
      >
        <div className="space-y-4 p-6">
          <h2 className="text-lg font-semibold">{t("sidebar.logoutConfirmTitle")}</h2>
          {logoutError && <p className="text-sm text-destructive">{logoutError}</p>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={loggingOut}
              onClick={() => dialogRef.current?.close()}
            >
              {t("common.cancel")}
            </Button>
            <Button type="button" variant="destructive" disabled={loggingOut} onClick={handleLogout}>
              {loggingOut ? t("sidebar.loggingOut") : t("sidebar.logout")}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
