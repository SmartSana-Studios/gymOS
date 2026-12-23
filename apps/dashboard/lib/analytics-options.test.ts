/** Story 41.1: the real posthog-js, started with our options on an address full of ids and tokens, records only clean events and
 * calls nobody for remote config or flags. */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import posthog, { type BeforeSendFn, type CaptureResult } from "posthog-js";
import { posthogBrowserConfig } from "./analytics-options";

const ID = "3f2b8c1e-9d4a-4f6b-8a2e-1c5d7e9f0a1b";
const SECRETS = [ID, "s3cr3t", "Jean", "tok123", "newsletter"];

const sent: CaptureResult[] = [];

// posthog-js keeps its own reference to fetch when it is imported, so the stub has to be in place before that.
const requests = vi.hoisted(() => {
  const seen: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: unknown) => {
    seen.push(String(url));
    return new Response("{}");
  }));
  return seen;
});

beforeAll(() => {
  vi.spyOn(XMLHttpRequest.prototype, "open").mockImplementation((_method: string, url: string | URL) => {
    requests.push(String(url));
  });
  vi.spyOn(XMLHttpRequest.prototype, "send").mockImplementation(() => {});

  window.history.pushState({}, "", `/members/${ID}?q=Jean&t=s3cr3t&utm_source=newsletter#access_token=tok123`);
  Object.defineProperty(document, "referrer", { configurable: true, value: `${window.location.origin}/coach/${ID}?coach=${ID}` });
  document.title = "Jean Dupont";

  const config = posthogBrowserConfig("https://ph.example.com", "prod");
  posthog.init("test-key", {
    ...config,
    request_batching: false,
    before_send: [config.before_send as BeforeSendFn, (event) => {
      if (event) sent.push(event);
      return event;
    }],
  });
  posthog.register({ environment: "prod" });
});

afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("posthog-js with our options", () => {
  it("is locked down", () => {
    expect(posthog.config).toMatchObject({
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      rageclick: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      capture_performance: false,
      capture_exceptions: false,
      disable_session_recording: true,
      disable_surveys: true,
      advanced_disable_flags: true,
      disable_external_dependency_loading: true,
      persistence: "localStorage",
    });
  });

  it("sends a page view with no id, token, query, fragment, name or title anywhere", () => {
    posthog.capture("$pageview", {
      $current_url: `/members/${ID}?q=Jean#x`,
      $pathname: `/members/${ID}`,
      $prev_pageview_pathname: `/coach/${ID}`,
      $prev_pageview_duration: 3,
    });

    expect(sent).toHaveLength(1);
    const [event] = sent;
    const origin = window.location.origin;
    expect(event.properties).toMatchObject({
      $current_url: `${origin}/members/:id`,
      $pathname: "/members/:id",
      $referrer: `${origin}/coach/:id`,
      $session_entry_url: `${origin}/members/:id`,
      environment: "prod",
      $geoip_disable: true,
      token: "test-key",
    });
    expect(Object.keys(event.properties).filter((key) => key.startsWith("$prev_pageview_"))).toEqual([]);
    expect(event.properties).not.toHaveProperty("title");
    const wire = JSON.stringify({ ...event, uuid: undefined });
    for (const secret of SECRETS) expect(wire).not.toContain(secret);
  });

  it("drops every event that is not ours", () => {
    for (const name of ["$autocapture", "$pageleave", "$rageclick", "$exception", "$web_vitals", "$identify", "something_else"]) {
      posthog.capture(name);
    }
    document.body.click();

    expect(sent).toHaveLength(1);
  });

  it("asks PostHog for no remote config, flags or scripts", async () => {
    // Control: an instance left on the defaults does ask, and the stubs see it.
    posthog.init("control-key", { api_host: "https://control.example.com", autocapture: false, capture_pageview: false, disable_external_dependency_loading: true }, "control");
    await vi.waitFor(() => expect(requests.some((url) => url.includes("control.example.com") && url.includes("config"))).toBe(true));

    await vi.waitFor(() => expect(requests.some((url) => url.startsWith("https://ph.example.com"))).toBe(true)); // the page view itself
    const ours = requests.filter((url) => url.includes("ph.example.com"));
    expect(ours.filter((url) => /config|flags|decide|static/.test(url))).toEqual([]);
    expect(document.querySelector('script[src*="ph.example.com"]')).toBeNull();
  });
});

describe("Story 41.3: identified", () => {
  it("carries the identifier with no person property, and drops it after reset", () => {
    sent.length = 0;
    posthog.identify("u_abc");
    expect(sent).toEqual([]); // $identify is not ours: nothing joins the earlier anonymous views to the person

    posthog.capture("$pageview", { $current_url: "/members" });
    const [identified] = sent;
    expect(identified.properties).toMatchObject({ distinct_id: "u_abc", $process_person_profile: true });
    expect(identified.$set).toBeUndefined();
    expect(identified.$set_once).toBeUndefined();
    for (const key of ["$set", "$set_once", "$anon_distinct_id", "$device_id"]) expect(identified.properties).not.toHaveProperty(key);
    const wire = JSON.stringify({ ...identified, uuid: undefined });
    for (const secret of SECRETS) expect(wire).not.toContain(secret);

    posthog.reset();
    posthog.capture("$pageview", { $current_url: "/members" });
    expect(sent[1].properties.distinct_id).not.toBe("u_abc");
    expect(sent[1].properties.$process_person_profile).toBe(false);
    expect(sent[1].properties).not.toHaveProperty("$device_id"); // nothing shared with the account before
  });
});
