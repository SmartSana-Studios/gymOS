/** Story 41.3: identify and reset in the browser. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const staff = (sub: string) => ({ sub, app_role: "owner", aal: "aal1", gym_id: "g1" });

function sdk(distinctId = "anon-1") {
  const fake = {
    id: distinctId,
    calls: [] as string[],
    get_distinct_id: () => fake.id,
    identify: vi.fn((id: string) => {
      fake.calls.push(`identify ${id}`);
      fake.id = id;
    }),
    reset: vi.fn(() => {
      fake.calls.push("reset");
      fake.id = "anon-2";
    }),
  };
  return fake;
}

async function load() {
  return (await import("./analytics-identity")).syncIdentity;
}

beforeEach(() => {
  vi.resetModules();
  window.localStorage.clear();
});

describe("syncIdentity", () => {
  it("identifies a signed-in user once, with the identifier only", async () => {
    const sync = await load();
    const posthog = sdk();
    const read = vi.fn(async () => "u_one");
    await sync(posthog, staff("user-1"), read);
    await sync(posthog, staff("user-1"), read);
    expect(read).toHaveBeenCalledTimes(1);
    expect(posthog.identify.mock.calls).toEqual([["u_one"]]);
    expect(posthog.reset).not.toHaveBeenCalled();
  });

  it("resets on sign-out, then identifies the next user", async () => {
    const sync = await load();
    const posthog = sdk();
    await sync(posthog, staff("user-1"), async () => "u_one");
    await sync(posthog, null, async () => "never");
    await sync(posthog, staff("user-2"), async () => "u_two");
    expect(posthog.calls).toEqual(["identify u_one", "reset", "identify u_two"]);
  });

  it("another account with no sign-out seen: reset before the identifier is read", async () => {
    window.localStorage.setItem("gymos.analytics_account", "user-1");
    const sync = await load();
    const posthog = sdk("u_one");
    await sync(posthog, staff("user-2"), async () => {
      posthog.calls.push("read");
      return "u_two";
    });
    expect(posthog.calls).toEqual(["reset", "read", "identify u_two"]);
  });

  it("switch off (null): a stored identity is reset, an anonymous one is left alone", async () => {
    const sync = await load();
    const identified = sdk("u_one");
    await sync(identified, staff("user-1"), async () => null);
    expect(identified.calls).toEqual(["reset"]);

    vi.resetModules();
    const anonymous = sdk();
    await (await load())(anonymous, staff("user-1"), async () => null);
    await (await load())(anonymous, null, async () => null);
    expect(anonymous.calls).toEqual([]);
  });

  it("support gets none and loses a stored one", async () => {
    const sync = await load();
    const posthog = sdk("u_one");
    const read = vi.fn(async () => "u_x");
    await sync(posthog, { sub: "s", app_role: "support", aal: "aal2" }, read);
    expect(read).not.toHaveBeenCalled();
    expect(posthog.calls).toEqual(["reset"]);
  });

  it("an answer arriving after sign-out is ignored", async () => {
    const sync = await load();
    const posthog = sdk();
    let answer: (id: string) => void = () => {};
    const pending = sync(posthog, staff("user-1"), () => new Promise((resolve) => (answer = resolve)));
    await sync(posthog, null, async () => null);
    answer("u_one");
    await pending;
    expect(posthog.identify).not.toHaveBeenCalled();
  });

  it("a failed read leaves the visitor anonymous, never rejects, and is retried later, not at every view", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sync = await load();
    const posthog = sdk();
    await expect(sync(posthog, staff("user-1"), async () => Promise.reject(new Error("offline")))).resolves.toBeUndefined();
    expect(posthog.calls).toEqual([]);
    const read = vi.fn(async () => "u_one");
    await sync(posthog, staff("user-1"), read);
    expect(read).not.toHaveBeenCalled();
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5 * 60_000);
    await sync(posthog, staff("user-1"), read);
    expect(posthog.calls).toEqual(["identify u_one"]);
    vi.restoreAllMocks();
  });

  it("no answer in 3 s: given up, the view is not held longer", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sync = await load();
    const posthog = sdk();
    let settled = false;
    void sync(posthog, staff("user-1"), () => new Promise(() => {})).then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(2999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBe(true);
    expect(posthog.calls).toEqual([]);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("reset by another tab: identified again, not trusted from the cache", async () => {
    const sync = await load();
    const posthog = sdk();
    await sync(posthog, staff("user-1"), async () => "u_one");
    posthog.id = "anon-3";
    await sync(posthog, staff("user-1"), async () => "u_one");
    expect(posthog.calls).toEqual(["identify u_one", "identify u_one"]);
  });

  it("a later load of the same account does not wait for the read, which is still applied", async () => {
    const posthog = sdk();
    await (await load())(posthog, staff("user-1"), async () => "u_one");
    vi.resetModules();
    let answer: (id: null) => void = () => {};
    await (await load())(posthog, staff("user-1"), () => new Promise((resolve) => (answer = resolve)));
    expect(posthog.calls).toEqual(["identify u_one"]);
    answer(null); // switched off since
    await vi.waitFor(() => expect(posthog.calls).toEqual(["identify u_one", "reset"]));
  });
});
