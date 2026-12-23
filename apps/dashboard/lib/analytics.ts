import { after } from "next/server";
import { PostHog } from "posthog-node";
import type { AnalyticsEventName, AnalyticsEventProperties } from "@gymos/types";
import { resolveAnalyticsEnvironment } from "./analytics-environment";
import { staffFromClaims } from "./analytics-session";
import { createClient } from "./supabase/server";

/** AD-10 does not apply to PostHog (scoped only to payments/OTP/messaging) --
 * a direct SDK wrapper is the correct amount of structure here, not a
 * swappable provider interface. */

export { resolveAnalyticsEnvironment };

// Module-scope singleton is correct here -- unlike lib/supabase/proxy.ts's
// per-request Supabase client (which is cookie/request-bound under Fluid
// compute), the PostHog Node client holds no per-request state, so a shared
// instance is the SDK's own recommended pattern for connection reuse.
let posthogNodeClient: PostHog | null = null;

function getPosthogNodeClient(): PostHog | null {
  const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!apiKey) {
    return null;
  }
  if (!posthogNodeClient) {
    posthogNodeClient = new PostHog(apiKey, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      // Story 41.1 (checked against posthog-node 5.49.2): no location from the network address, no exception capture.
      disableGeoip: true,
      enableExceptionAutocapture: false,
      // The caller awaits the flush: an unreachable host must cost a moment, not the SDK's 10 s with three retries.
      requestTimeout: 2000,
      fetchRetryCount: 0,
    });
  }
  return posthogNodeClient;
}

/** The signed-in staff session, or null when nothing may be sent: GymOS Support, or a session that cannot be read (Story 41.2). */
async function readStaffSession(): Promise<{ gymId: string; role: string } | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  return error ? null : staffFromClaims(data?.claims);
}

/** Runs once the response has gone, so a slow or unreachable PostHog never delays an action (`after` also keeps the serverless
 * function alive until it ends). Outside a request it runs detached. */
function afterResponse(task: () => Promise<void>): void {
  try {
    after(task);
  } catch {
    void task();
  }
}

/** Never throws: an analytics failure must never fail the underlying user-facing operation. */
function sendForStaff<E extends AnalyticsEventName>(
  event: E,
  build: (staff: { gymId: string; role: string }) => AnalyticsEventProperties[E],
): void {
  // Without a key: a silent no-op that does not even read the session.
  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  afterResponse(async () => {
    try {
      const staff = await readStaffSession();
      if (!staff) return;
      const client = getPosthogNodeClient();
      if (!client) return;
      client.capture({
        // Story 41.1: no person identifier; a user id is a record id. Story 41.3 adds a pseudonymous one.
        distinctId: "server",
        event,
        // $process_person_profile: "server" is not a person, so no profile is built for it.
        properties: { ...build(staff), environment: resolveAnalyticsEnvironment(), $process_person_profile: false },
      });
      await client.flush();
    } catch (err) {
      console.error(`[analytics] failed to capture server event "${event}"`, err);
    }
  });
}

/** A server-side event with its own payload (`AnalyticsEventProperties` keeps it a closed shape). Sent only for a staff session
 * that is not Support; returns at once. */
export function captureServerEvent<E extends AnalyticsEventName>(event: E, properties: AnalyticsEventProperties[E]): void {
  sendForStaff(event, () => properties);
}

type StaffEventName = "member_added" | "roster_imported" | "manual_payment_recorded" | "front_desk_alert_acted_on";
type StaffExtra<E extends StaffEventName> = Omit<AnalyticsEventProperties[E], "gymId" | "role">;

/** A staff journey event: the gym and role come from the session, plus the event's own counts. */
export function captureStaffEvent<E extends StaffEventName>(
  event: E,
  ...[extra]: keyof StaffExtra<E> extends never ? [] : [StaffExtra<E>]
): void {
  sendForStaff(event, (staff) => ({ ...extra, ...staff }) as unknown as AnalyticsEventProperties[E]);
}
