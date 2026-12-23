/** Story 41.1: what an address may look like once it leaves the browser. Pure and dependency-free.
 *
 * A path keeps only the segments that a route of this app names literally. Everything else (a record id, a token, a slug, whatever
 * someone typed) becomes `:id`, so a new dynamic route or a mistyped link is safe without anyone remembering it. The query and the
 * fragment are always dropped. `analytics-address.test.ts` fails when a page under `app/` is missing from this list. */
export const APP_ROUTES = [
  "/",
  "/attendance",
  "/audit",
  "/auth/confirm",
  "/auth/error",
  "/auth/forgot-password",
  "/auth/login",
  "/auth/mfa",
  "/auth/update-password",
  "/classes",
  "/coach",
  "/coach/classes",
  "/coach/overview",
  "/coach/:id",
  "/guest-sessions",
  "/insights",
  "/members",
  "/payments",
  "/plans",
  "/privacy",
  "/settings",
  "/settings/landing-page",
  "/settings/landing-page/publish",
  "/settings/staff",
  "/subscriptions",
  "/support-gym",
  "/support-invite",
  "/support-recertification",
  "/support-reset-cancel",
] as const;

const KNOWN_PREFIXES = new Set(
  APP_ROUTES.flatMap((route) => {
    const segments = route.split("/").filter(Boolean);
    return segments.map((_, i) => `/${segments.slice(0, i + 1).join("/")}`);
  }),
);

export function cleanPath(pathname: string): string {
  let cleaned = "";
  for (const segment of pathname.split("/").filter(Boolean)) {
    const literal = `${cleaned}/${segment}`;
    cleaned = segment !== ":id" && KNOWN_PREFIXES.has(literal) ? literal : `${cleaned}/:id`;
  }
  return cleaned || "/";
}

/** Cleans an absolute http(s) address or a path starting with `/`. An address of another site is cut to its origin, because its path
 * is not ours to judge. Returns undefined for anything else: the caller drops it rather than sending it raw. */
export function cleanAddress(value: string, ownOrigin: string): string | undefined {
  const isPath = value.startsWith("/") && !value.startsWith("//");
  if (!isPath && !/^https?:\/\//i.test(value)) return undefined;
  try {
    const url = new URL(value, ownOrigin);
    if (url.origin !== new URL(ownOrigin).origin) return `${url.origin}/`;
    return `${url.origin}${cleanPath(url.pathname)}`;
  } catch {
    return undefined;
  }
}
