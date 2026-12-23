/**
 * Story 9.5 (Review finding): direct coverage for captureServerEvent()'s
 * real implementation -- previously only exercised via a module mock in
 * services/staff.createStaffMember.test.ts, so its own try/catch and
 * early-return-without-apiKey branches were never actually run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const captureMock = vi.fn();
const flushMock = vi.fn(async () => undefined);

vi.mock("posthog-node", () => ({
  PostHog: vi.fn().mockImplementation(function () {
    return { capture: captureMock, flush: flushMock };
  }),
}));

// Story 41.2: `after` runs the task after the response; here the tasks are collected and awaited.
const tasks: Promise<unknown>[] = [];
vi.mock("next/server", () => ({ after: (task: () => Promise<unknown>) => void tasks.push(task()) }));
const done = () => Promise.all(tasks.splice(0));

const getClaims = vi.fn();
const rpc = vi.fn(async (): Promise<{ data: string | null; error: unknown }> => ({ data: null, error: null }));
vi.mock("./supabase/server", () => ({ createClient: async () => ({ auth: { getClaims: () => getClaims() }, rpc }) }));
const session = (claims: object) => ({ data: { claims }, error: null });
const staff = { gym_id: "g1", app_role: "owner", aal: "aal1" };

const ORIGINAL_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const ORIGINAL_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST;

describe("captureServerEvent", () => {
  beforeEach(() => {
    vi.resetModules();
    captureMock.mockReset();
    getClaims.mockReset().mockResolvedValue(session(staff));
    tasks.length = 0;
    flushMock.mockReset().mockResolvedValue(undefined);
    delete process.env.VERCEL_ENV;
  });

  afterEach(() => {
    if (ORIGINAL_KEY === undefined) {
      delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    } else {
      process.env.NEXT_PUBLIC_POSTHOG_KEY = ORIGINAL_KEY;
    }
    if (ORIGINAL_HOST === undefined) {
      delete process.env.NEXT_PUBLIC_POSTHOG_HOST;
    } else {
      process.env.NEXT_PUBLIC_POSTHOG_HOST = ORIGINAL_HOST;
    }
  });

  it("no API key configured -> no-op, never constructs a client", async () => {
    delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    const { captureServerEvent } = await import("./analytics");

    captureServerEvent("staff_created", { gymId: "g1", role: "coach", isExistingAccount: false });
    await done();
    expect(captureMock).not.toHaveBeenCalled();
    expect(getClaims).not.toHaveBeenCalled();
  });

  it("Story 41.1: switches off location lookup and exception capture", async () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "test-key";
    const { captureServerEvent } = await import("./analytics");
    const { PostHog } = await import("posthog-node");

    captureServerEvent("app_opened", { gymId: null });
    await done();

    expect(PostHog).toHaveBeenLastCalledWith("test-key", expect.objectContaining({ disableGeoip: true, enableExceptionAutocapture: false, requestTimeout: 2000, fetchRetryCount: 0 }));
  });

  it("captures with the resolved environment tag and flushes in the after-response task", async () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "test-key";
    process.env.VERCEL_ENV = "production";
    const { captureServerEvent } = await import("./analytics");

    captureServerEvent("staff_created", { gymId: "g1", role: "coach", isExistingAccount: false });
    await done();

    expect(captureMock).toHaveBeenCalledWith({
      distinctId: "server",
      event: "staff_created",
      properties: { gymId: "g1", role: "coach", isExistingAccount: false, environment: "prod", $process_person_profile: false },
    });
    expect(flushMock).toHaveBeenCalledTimes(1);
  });

  it("sends no person identifier", async () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "test-key";
    const { captureServerEvent } = await import("./analytics");

    captureServerEvent("app_opened", { gymId: null });
    await done();

    expect(captureMock).toHaveBeenCalledWith(expect.objectContaining({ distinctId: "server" }));
  });

  it("a capture()/flush() failure never throws (non-blocking discipline)", async () => {
    process.env.NEXT_PUBLIC_POSTHOG_KEY = "test-key";
    flushMock.mockRejectedValue(new Error("network error"));
    const { captureServerEvent } = await import("./analytics");

    expect(() => captureServerEvent("app_opened", { gymId: null })).not.toThrow();
    await expect(done()).resolves.toBeDefined();
  });
});

describe("captureStaffEvent (Story 41.2)", () => {
  beforeEach(() => {
    vi.resetModules();
    captureMock.mockReset();
    flushMock.mockReset().mockResolvedValue(undefined);
    getClaims.mockReset().mockResolvedValue(session(staff));
    tasks.length = 0;
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-key");
  });
  afterEach(() => vi.unstubAllEnvs());

  const sent = () => captureMock.mock.calls.map((call) => [call[0].event, call[0].properties]);
  const common = { environment: "dev", $process_person_profile: false };

  it("takes the gym and role from the session, plus the event's counts", async () => {
    const { captureStaffEvent } = await import("./analytics");
    captureStaffEvent("member_added");
    await done();
    captureStaffEvent("roster_imported", { memberCount: 12, awaitingCount: 3 });
    await done();
    expect(sent()).toEqual([
      ["member_added", { gymId: "g1", role: "owner", ...common }],
      ["roster_imported", { gymId: "g1", role: "owner", memberCount: 12, awaitingCount: 3, ...common }],
    ]);
  });

  it.each([
    ["a support session", session({ gym_id: "g1", app_role: "support", aal: "aal2" })],
    ["any second-factor session", session({ gym_id: "g1", app_role: "owner", aal: "aal2" })],
    ["a session without a role", session({ aal: "aal1" })],
    ["a member session", session({ gym_id: "g1", app_role: "member", aal: "aal1" })],
    ["no session", { data: null, error: null }],
    ["a session error", { data: null, error: { message: "boom" } }],
  ])("%s sends nothing, the older events included", async (_name, result) => {
    getClaims.mockResolvedValue(result);
    const { captureStaffEvent, captureServerEvent } = await import("./analytics");
    captureStaffEvent("member_added");
    captureServerEvent("staff_created", { gymId: "g1", role: "coach", isExistingAccount: false });
    await done();
    expect(captureMock).not.toHaveBeenCalled();
  });

  it("Story 41.3: with the switch on, the event is the person's, under the pseudonymous identifier", async () => {
    rpc.mockResolvedValueOnce({ data: "u_one", error: null });
    const { captureStaffEvent } = await import("./analytics");
    captureStaffEvent("member_added");
    await done();
    expect(rpc).toHaveBeenCalledWith("analytics_id");
    expect(captureMock.mock.calls[0][0]).toEqual({ distinctId: "u_one", event: "member_added", properties: { gymId: "g1", role: "owner", environment: "dev" } });
  });

  it("Story 41.3: an identifier read with no answer in 3 s falls back to \"server\"", async () => {
    vi.useFakeTimers();
    rpc.mockImplementationOnce(() => new Promise(() => {}));
    const { captureStaffEvent } = await import("./analytics");
    captureStaffEvent("member_added");
    await vi.advanceTimersByTimeAsync(2999);
    expect(captureMock).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await done();
    expect(captureMock.mock.calls[0][0]).toMatchObject({ distinctId: "server", properties: { $process_person_profile: false } });
    vi.useRealTimers();
  });

  it.each([
    ["switch off", async () => ({ data: null, error: null })],
    ["an error", async () => ({ data: null, error: { message: "boom" } })],
    ["a thrown call", async () => Promise.reject(new Error("offline"))],
  ])("Story 41.3: %s sends the event for no person, as before", async (_name, result) => {
    rpc.mockImplementationOnce(result);
    const { captureStaffEvent } = await import("./analytics");
    captureStaffEvent("member_added");
    await done();
    expect(captureMock.mock.calls[0][0]).toMatchObject({ distinctId: "server", properties: { $process_person_profile: false } });
  });

  it("never throws when the session read throws", async () => {
    getClaims.mockRejectedValue(new Error("cookies"));
    const { captureStaffEvent } = await import("./analytics");
    expect(() => captureStaffEvent("member_added")).not.toThrow();
    await done();
    expect(captureMock).not.toHaveBeenCalled();
  });
});
