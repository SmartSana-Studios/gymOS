/** Story 41.2: front_desk_alert_acted_on. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => ({ init: vi.fn(), register: vi.fn(), capture: vi.fn() }));
const db = vi.hoisted(() => ({ result: vi.fn(), getSession: vi.fn() }));

vi.mock("posthog-js", () => ({ default: sdk }));
vi.mock("@/lib/supabase/client", () => {
  const chain: Record<string, unknown> = {};
  for (const name of ["from", "update", "eq", "is"]) chain[name] = () => chain;
  chain.select = () => db.result();
  chain.then = (resolve: (value: unknown) => void) => resolve(db.result());
  chain.auth = { getSession: db.getSession };
  return { createClient: () => chain };
});

const ALERT = "11111111-1111-4111-8111-111111111111";
const tokenFor = (claims: object) => ({ data: { session: { access_token: `h.${btoa(JSON.stringify(claims))}.s` } }, error: null });
const load = () => import("./frontDeskAlerts");

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  sdk.capture.mockReset();
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "test-key");
  document.cookie = "sb-auth.0=x; path=/";
  db.result.mockReturnValue({ data: [{ id: ALERT }], error: null });
  db.getSession.mockResolvedValue(tokenFor({ app_role: "receptionist", aal: "aal1", gym_id: "g1" }));
});
afterEach(() => vi.unstubAllEnvs());

/** The SDK also records the page it was loaded on; only the alert events matter here. */
const alertEvents = () => sdk.capture.mock.calls.filter((call) => call[0] !== "$pageview");
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

describe("front_desk_alert_acted_on", () => {
  it("one event with the gym and role when the dismiss changes a row", async () => {
    const { dismissFrontDeskAlert } = await load();
    expect(await dismissFrontDeskAlert(ALERT)).toEqual({ error: null });
    await vi.waitFor(() => expect(alertEvents()).toEqual([["front_desk_alert_acted_on", { gymId: "g1", role: "receptionist" }]]), { timeout: 4_000 });
  });

  it("nothing for an already-dismissed alert, a failed write or the auto-dismiss", async () => {
    const { dismissFrontDeskAlert, autoDismissFrontDeskAlert } = await load();
    db.result.mockReturnValue({ data: [], error: null });
    await dismissFrontDeskAlert(ALERT);
    db.result.mockReturnValue({ data: null, error: { message: "denied" } });
    await dismissFrontDeskAlert(ALERT);
    db.result.mockReturnValue({ data: null, error: null });
    await autoDismissFrontDeskAlert(ALERT);
    await settle();
    expect(alertEvents()).toEqual([]);
  });

  it("nothing from a support session or an unreadable one", async () => {
    const { dismissFrontDeskAlert } = await load();
    db.getSession.mockResolvedValue(tokenFor({ app_role: "support", aal: "aal2", gym_id: "g1" }));
    await dismissFrontDeskAlert(ALERT);
    db.getSession.mockRejectedValue(new Error("storage"));
    await dismissFrontDeskAlert(ALERT);
    await settle();
    expect(alertEvents()).toEqual([]);
  });

  it("the dismiss behaves the same when capture throws", async () => {
    sdk.capture.mockImplementation(() => {
      throw new Error("analytics");
    });
    const { dismissFrontDeskAlert } = await load();
    expect(await dismissFrontDeskAlert(ALERT)).toEqual({ error: null });
    await settle();
  });
});
