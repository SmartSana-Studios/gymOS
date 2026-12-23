import { PostHog } from "posthog-node";
import type { AnalyticsEventName, AnalyticsEventProperties } from "@gymos/types";
import { resolveAnalyticsEnvironment } from "./analytics-environment";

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

/** Captures a server-side event and flushes before returning -- Vercel
 * serverless functions can end before a background-timer flush fires, and
 * this codebase's Server Actions are always awaited to completion by their
 * caller, so an explicit await-flush here is sufficient (no waitUntil()
 * needed). Never throws: an analytics failure must never fail the
 * underlying user-facing operation, matching sendEvolutionApiMessage's own
 * non-blocking-side-effect discipline elsewhere in this codebase.
 *
 * `properties` is typed per `event` via `AnalyticsEventProperties` (review
 * finding: previously a generic `Record<string, unknown>`, which meant the
 * closed payload interfaces in packages/types/src/analytics.ts were defined
 * but never enforced at the one place that matters). */
export async function captureServerEvent<E extends AnalyticsEventName>(
  event: E,
  properties: AnalyticsEventProperties[E],
): Promise<void> {
  try {
    const client = getPosthogNodeClient();
    if (!client) {
      return;
    }
    client.capture({
      // Story 41.1: no person identifier; a user id is a record id. Story 41.3 adds a pseudonymous one.
      distinctId: "server",
      event,
      // $process_person_profile: "server" is not a person, so no profile is built for it.
      properties: { ...properties, environment: resolveAnalyticsEnvironment(), $process_person_profile: false },
    });
    await client.flush();
  } catch (err) {
    console.error(`[analytics] failed to capture server event "${event}"`, err);
  }
}
