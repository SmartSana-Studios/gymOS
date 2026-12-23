/** Story 41.1: what instrumentation-client.ts hands to posthog-js. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({ init: vi.fn(), register: vi.fn(), capture: vi.fn(), identify: vi.fn(), reset: vi.fn(), get_distinct_id: vi.fn(() => "anon") }));
const rpc = vi.hoisted(() => vi.fn());

const getSession = vi.hoisted(() => vi.fn());

vi.mock("posthog-js", () => ({ default: sdk }));
vi.mock("./lib/supabase/client", () => ({ createClient: () => ({ auth: { getSession }, rpc }) }));
const tokenFor = (claims: object) => ({ data: { session: { access_token: `h.${btoa(JSON.stringify(claims))}.s` } }, error: null });
vi.mock("@sentry/nextjs", () => ({ init: vi.fn(), captureRouterTransitionStart: vi.fn() }));

async function load(key: string) {
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", key);
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_HOST", "https://ph.example.com");
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");
  return import("./instrumentation-client");
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.useFakeTimers();
  getSession.mockResolvedValue({ data: { session: null }, error: null });
  rpc.mockResolvedValue({ data: null, error: null });
  sdk.get_distinct_id.mockReturnValue("anon");
  window.localStorage.clear();
  window.history.pushState({}, "", "/members?q=Jean");
  document.cookie = "sb-auth.0=x; path=/";
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  document.cookie = "sb-auth.0=; path=/; max-age=0";
});

describe("instrumentation-client", () => {
  it("starts posthog-js with the locked options and records the first page once, then each destination", async () => {
    const { onRouterTransitionStart } = await load("test-key");
    onRouterTransitionStart("/plans", "push"); // before the SDK has arrived
    await vi.advanceTimersByTimeAsync(5000);
    // The first run compiles the lazily imported modules, which takes more than the default second on a loaded machine.
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(2), { timeout: 10_000 });

    expect(sdk.init).toHaveBeenCalledTimes(1);
    expect(sdk.init).toHaveBeenCalledWith(
      "test-key",
      expect.objectContaining({
        api_host: "https://ph.example.com",
        autocapture: false,
        capture_pageview: false,
        disable_session_recording: true,
        advanced_disable_flags: true,
        before_send: expect.any(Function),
      }),
    );
    expect(sdk.capture.mock.calls).toEqual([
      ["$pageview", { $current_url: `${window.location.origin}/members?q=Jean`, $pathname: "/members" }],
      ["$pageview", { $current_url: "/plans", $pathname: "/plans" }],
    ]);
  }, 20_000);

  it.each([
    ["a support session", tokenFor({ app_role: "support", aal: "aal2", gym_id: "g1" })],
    ["a session without a role", tokenFor({ aal: "aal1" })],
    ["an unreadable session", { data: { session: null }, error: { message: "boom" } }],
  ])("Story 41.2: %s records no page view", async (_name, result) => {
    getSession.mockResolvedValue(result);
    const { onRouterTransitionStart } = await load("test-key");
    onRouterTransitionStart("/plans", "push");
    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => expect(getSession).toHaveBeenCalled(), { timeout: 4_000 });
    await vi.advanceTimersByTimeAsync(100);

    expect(sdk.capture).not.toHaveBeenCalled();
  });

  it("Story 41.2: a staff session is recorded, a support page never", async () => {
    getSession.mockResolvedValue(tokenFor({ app_role: "owner", aal: "aal1", gym_id: "g1" }));
    const { onRouterTransitionStart } = await load("test-key");
    await vi.advanceTimersByTimeAsync(5000);
    onRouterTransitionStart("/support-gym", "push");
    onRouterTransitionStart("/auth/mfa", "push");
    onRouterTransitionStart("/plans", "push");
    // The first run compiles the lazily imported modules, which takes more than the default second on a loaded machine.
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(2), { timeout: 10_000 });
    await vi.advanceTimersByTimeAsync(100);

    expect(sdk.capture.mock.calls.map((call) => call[1].$pathname)).toEqual(["/members", "/plans"]);
  });

  it("Story 41.2: a signed-out visitor is recorded without loading a session", async () => {
    document.cookie = "sb-auth.0=; path=/; max-age=0";
    await load("test-key");
    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(1), { timeout: 10_000 });

    expect(getSession).not.toHaveBeenCalled();
  }, 20_000);

  it("Story 41.2: support is judged when the page is viewed, not when the SDK has arrived", async () => {
    getSession.mockResolvedValue(tokenFor({ app_role: "support", aal: "aal2", gym_id: "g1" }));
    await load("test-key");
    await vi.waitFor(() => expect(getSession).toHaveBeenCalled(), { timeout: 4_000 });
    // Signed out before the SDK loads: the page was still viewed by Support.
    document.cookie = "sb-auth.0=; path=/; max-age=0";
    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => expect(sdk.init).toHaveBeenCalled(), { timeout: 10_000 });
    await vi.advanceTimersByTimeAsync(100);

    expect(sdk.capture).not.toHaveBeenCalled();
  }, 20_000);

  it("Story 41.3: a signed-in staff user is identified before the first view; signing out resets", async () => {
    getSession.mockResolvedValue(tokenFor({ sub: "user-1", app_role: "owner", aal: "aal1", gym_id: "g1" }));
    rpc.mockResolvedValue({ data: "u_one", error: null });
    sdk.identify.mockImplementation((id: string) => sdk.get_distinct_id.mockReturnValue(id));
    const { onRouterTransitionStart } = await load("test-key");
    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(1), { timeout: 10_000 });

    expect(rpc).toHaveBeenCalledWith("analytics_id");
    expect(sdk.identify.mock.calls).toEqual([["u_one"]]);
    expect(sdk.identify.mock.invocationCallOrder[0]).toBeLessThan(sdk.capture.mock.invocationCallOrder[0]);

    document.cookie = "sb-auth.0=; path=/; max-age=0";
    onRouterTransitionStart("/auth/login", "push");
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(2), { timeout: 10_000 });
    expect(sdk.reset).toHaveBeenCalledTimes(1);
    expect(sdk.reset.mock.invocationCallOrder[0]).toBeLessThan(sdk.capture.mock.invocationCallOrder[1]);
  }, 20_000);

  it("Story 41.3: a front-desk alert identifies the person before it is captured", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-key");
    const { captureFrontDeskAlertActedOn } = await import("./lib/analytics-browser"); // signed out: the landing view asks nothing
    getSession.mockResolvedValue(tokenFor({ sub: "user-1", app_role: "receptionist", aal: "aal1", gym_id: "g1" }));
    rpc.mockResolvedValue({ data: "u_one", error: null });
    sdk.identify.mockImplementation((id: string) => sdk.get_distinct_id.mockReturnValue(id));
    vi.useRealTimers();
    await captureFrontDeskAlertActedOn();

    expect(sdk.identify.mock.calls).toEqual([["u_one"]]);
    const alert = sdk.capture.mock.calls.findIndex((call) => call[0] === "front_desk_alert_acted_on");
    expect(alert).toBeGreaterThanOrEqual(0);
    expect(sdk.identify.mock.invocationCallOrder[0]).toBeLessThan(sdk.capture.mock.invocationCallOrder[alert]);
  }, 20_000);

  it("no key: a silent no-op", async () => {
    const { onRouterTransitionStart } = await load("");
    expect(() => onRouterTransitionStart("/plans", "push")).not.toThrow();
    await vi.advanceTimersByTimeAsync(5000);

    expect(sdk.init).not.toHaveBeenCalled();
    expect(sdk.capture).not.toHaveBeenCalled();
  });
});
