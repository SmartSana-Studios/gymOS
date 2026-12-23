/** Story 41.1: what instrumentation-client.ts hands to posthog-js. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({ init: vi.fn(), register: vi.fn(), capture: vi.fn() }));

vi.mock("posthog-js", () => ({ default: sdk }));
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
  window.history.pushState({}, "", "/members?q=Jean");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("instrumentation-client", () => {
  it("starts posthog-js with the locked options and records the first page once, then each destination", async () => {
    const { onRouterTransitionStart } = await load("test-key");
    onRouterTransitionStart("/plans", "push"); // before the SDK has arrived
    await vi.advanceTimersByTimeAsync(5000);
    await vi.waitFor(() => expect(sdk.capture).toHaveBeenCalledTimes(2));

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
  });

  it("no key: a silent no-op", async () => {
    const { onRouterTransitionStart } = await load("");
    expect(() => onRouterTransitionStart("/plans", "push")).not.toThrow();
    await vi.advanceTimersByTimeAsync(5000);

    expect(sdk.init).not.toHaveBeenCalled();
    expect(sdk.capture).not.toHaveBeenCalled();
  });
});
