/** Story 41.1: everything posthog-js is allowed to do in the browser. Every option here was checked against posthog-js 1.418.6; a
 * setting in the PostHog project must never be able to widen it. */
import type { BeforeSendFn, CaptureResult, PostHogConfig } from "posthog-js";
import { ANALYTICS_EVENT } from "@gymos/types";
import { cleanAddress, cleanPath } from "./analytics-address";

/** The only events that may leave the browser. Anything the SDK raises on its own is dropped. */
const ALLOWED_EVENTS: ReadonlySet<string> = new Set(["$pageview", ...Object.values(ANALYTICS_EVENT)]);

// `$current_url`, `$pathname`, `$referrer`, and their `$initial_`, `$session_entry_` and `$prev_pageview_` forms.
const ADDRESS_KEY = /(url|href|pathname|referrer)$/i;
// The page title, what the SDK copies out of a query string (campaign tags, ad click ids, search keywords), and its figures on the
// previous page, which are wrong when a view is captured at transition start.
const DROPPED_KEY =
  /^\$prev_pageview_|^(\$initial_|\$session_entry_)?(\$?title|utm_.*|gad_source|mc_cid|gclid|gclsrc|dclid|gbraid|wbraid|fbclid|msclkid|twclid|li_fat_id|igshid|ttclid|rdt_cid|epik|qclid|sccid|irclid|_kx|ph_keyword)$/;

/** Person properties, and the ids that would join what was sent before sign-in, or by the next account on this computer, to a
 * person: `$device_id` survives reset(). */
const PERSON_KEYS = ["$set", "$set_once", "$anon_distinct_id", "$device_id"];

function cleanValue(key: string, value: unknown, ownOrigin: string): unknown {
  if (typeof value === "string") {
    if (key === "token") return value; // the project key, which ingestion needs
    if (ADDRESS_KEY.test(key)) {
      if (value === "$direct") return value;
      if (!/pathname$/i.test(key)) return cleanAddress(value, ownOrigin);
      return value.startsWith("/") ? cleanPath(value.split(/[?#]/)[0]) : undefined;
    }
    // An address under a name we do not know is cleaned too.
    if (/^(https?:\/\/|\/)/i.test(value)) return cleanAddress(value, ownOrigin);
    return value;
  }
  if (Array.isArray(value)) return value.map((item) => cleanValue(key, item, ownOrigin));
  if (value && Object.getPrototypeOf(value) === Object.prototype) return cleanProperties(value as Record<string, unknown>, ownOrigin);
  return value;
}

export function cleanProperties(properties: Record<string, unknown>, ownOrigin: string): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (DROPPED_KEY.test(key)) continue;
    const next = cleanValue(key, value, ownOrigin);
    if (next !== undefined) cleaned[key] = next;
  }
  return cleaned;
}

/** A throw in here makes posthog-js drop the event, so a failure never sends the raw one. */
function createBeforeSend(environment: string): BeforeSendFn {
  return (event) => {
    if (!event || !ALLOWED_EVENTS.has(event.event)) return null;
    const origin = window.location.origin;
    const cleaned: CaptureResult = {
      ...event,
      // $geoip_disable: no location is derived from the network address, matching the server and mobile SDKs.
      properties: { ...cleanProperties(event.properties, origin), environment, $geoip_disable: true },
    };
    // Story 41.3: no person property is ever sent. posthog-js adds the first address and referrer as $set_once once identified.
    delete cleaned.$set;
    delete cleaned.$set_once;
    for (const key of PERSON_KEYS) delete cleaned.properties[key];
    return cleaned;
  };
}

export function posthogBrowserConfig(apiHost: string | undefined, environment: string): Partial<PostHogConfig> {
  return {
    api_host: apiHost,
    before_send: createBeforeSend(environment),
    // App Router client-side navigations don't re-trigger PostHog's default pageview capture: captured manually in
    // instrumentation-client.ts.
    capture_pageview: false,
    capture_pageleave: false,
    // No click, form or touch autocapture: it reads DOM text, such as a member's name in a clicked row (Story 9.5).
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    enable_heatmaps: false,
    capture_performance: false,
    capture_exceptions: false,
    logs: { captureConsoleLogs: false },
    disable_scroll_properties: true,
    disable_session_recording: true,
    disable_surveys: true,
    disable_surveys_automatic_display: true,
    disable_conversations: true,
    disable_product_tours: true,
    disable_web_experiments: true,
    opt_in_site_apps: false,
    // No remote config and no feature flags, so project settings are never read; no script is loaded from PostHog.
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    person_profiles: "identified_only",
    // The SDK keeps the raw first address of a visit on the device. No cookie, so it never travels to a server of ours.
    persistence: "localStorage",
    disable_capture_url_hashes: true,
    mask_personal_data_properties: true,
    custom_personal_data_properties: ["t", "token_hash", "code", "next", "q", "access_token", "memberId"],
    save_campaign_params: false,
  };
}
