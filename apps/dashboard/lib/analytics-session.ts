/** Story 41.2: who the signed-in person is, for analytics only, read from the access token's claims. Used by the server
 * (lib/analytics.ts) and the browser (lib/analytics-browser.ts). */

const STAFF_ROLES: ReadonlySet<string> = new Set(["owner", "supervisor", "manager", "receptionist", "coach"]);

type Claims = Record<string, unknown> | null | undefined;

/** True unless the claims positively say this is not GymOS Support. Only Support holds an authenticator on this app (aal2); below
 * it, a support account carries no role at all, so a session without a role is unknown and treated as support. */
export function mayBeSupport(claims: Claims): boolean {
  return !claims || claims.aal === "aal2" || typeof claims.app_role !== "string" || claims.app_role === "support";
}

/** The gym and staff role of a normal staff session, or null when no staff event may be sent. */
export function staffFromClaims(claims: Claims): { gymId: string; role: string } | null {
  if (mayBeSupport(claims)) return null;
  const { gym_id: gymId, app_role: role } = claims as { gym_id?: unknown; app_role: string };
  return typeof gymId === "string" && STAFF_ROLES.has(role) ? { gymId, role } : null;
}
