/**
 * 0196: a Tara attempt nobody approved must not trap the front desk on the waiting
 * screen. `getPendingMobileMoneyPayment()` asks the database to expire attempts
 * older than ten minutes BEFORE it reads what is pending, and returns when the
 * pending one was created; `cancelPendingPayment()` maps the database's two named
 * refusals. Same `createClient()` stub convention as
 * `payments.initiateRegistrationFeePayment.test.ts`.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
let pendingRow: { id: string; created_at: string } | null;
let rpcError: { message: string } | null;

function makeSupabaseStub() {
  const chain: Record<string, unknown> = {};
  chain.select = vi.fn(() => {
    calls.push("select");
    return chain;
  });
  chain.eq = vi.fn(() => chain);
  chain.is = vi.fn(() => chain);
  chain.order = vi.fn(() => chain);
  chain.limit = vi.fn(() => chain);
  chain.maybeSingle = vi.fn(async () => ({ data: pendingRow, error: null }));
  return {
    auth: { getClaims: vi.fn(async () => ({ data: { claims: { gym_id: "gym-1", sub: "user-1" } }, error: null })) },
    from: vi.fn(() => chain),
    rpc: vi.fn(async (name: string, args: unknown) => {
      calls.push(`rpc:${name}:${JSON.stringify(args)}`);
      return { data: null, error: rpcError };
    }),
  };
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => makeSupabaseStub()),
}));

vi.mock("@/services/session", () => ({
  mapAndLog: vi.fn(async (e: unknown) => ({ code: "mapped", message: (e as { message?: string })?.message ?? "mapped error" })),
}));

vi.mock("@/lib/i18n/get-request-locale", () => ({
  getRequestLocale: vi.fn(async () => "en"),
}));

vi.mock("@/lib/i18n/get-server-translation", () => ({
  getServerTranslation: vi.fn(async () => ({ t: (key: string) => key })),
}));

beforeEach(() => {
  calls.length = 0;
  pendingRow = null;
  rpcError = null;
});

describe("getPendingMobileMoneyPayment", () => {
  it("expires stale attempts before it reads what is pending", async () => {
    const { getPendingMobileMoneyPayment } = await import("./payments");
    await getPendingMobileMoneyPayment("member-1");

    expect(calls[0]).toBe('rpc:expire_stale_member_payments:{"p_member_id":"member-1"}');
    expect(calls.indexOf("select")).toBeGreaterThan(0);
  });

  it("returns the pending attempt with its creation time", async () => {
    pendingRow = { id: "payment-1", created_at: "2026-12-16T04:49:16.311881+00:00" };
    const { getPendingMobileMoneyPayment } = await import("./payments");

    expect(await getPendingMobileMoneyPayment("member-1")).toEqual({
      data: { paymentId: "payment-1", createdAt: "2026-12-16T04:49:16.311881+00:00" },
      error: null,
    });
  });

  it("returns nothing pending once the stale attempt has been expired", async () => {
    const { getPendingMobileMoneyPayment } = await import("./payments");

    expect(await getPendingMobileMoneyPayment("member-1")).toEqual({ data: null, error: null });
  });

  it("a failed expiry is logged but never hides the real pending read", async () => {
    rpcError = { message: "boom" };
    pendingRow = { id: "payment-1", created_at: "2026-12-16T04:49:16+00:00" };
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const { getPendingMobileMoneyPayment } = await import("./payments");

    const result = await getPendingMobileMoneyPayment("member-1");

    expect(result.data?.paymentId).toBe("payment-1");
    expect(result.error).toBeNull();
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});

describe("cancelPendingPayment", () => {
  it("calls the database with the payment id and reports success", async () => {
    const { cancelPendingPayment } = await import("./payments");

    expect(await cancelPendingPayment("payment-1")).toEqual({ error: null });
    expect(calls).toContain('rpc:cancel_pending_payment:{"p_payment_id":"payment-1"}');
  });

  it("maps payment_too_recent and payment_not_pending to their own codes", async () => {
    const { cancelPendingPayment } = await import("./payments");

    rpcError = { message: "cancel_pending_payment: payment_too_recent for payment x" };
    expect((await cancelPendingPayment("payment-1")).error?.code).toBe("payment_too_recent");

    rpcError = { message: "cancel_pending_payment: payment_not_pending for payment x" };
    expect((await cancelPendingPayment("payment-1")).error?.code).toBe("payment_not_pending");
  });

  it("any other refusal goes through the shared error mapping", async () => {
    rpcError = { message: "permission denied" };
    const { cancelPendingPayment } = await import("./payments");

    expect((await cancelPendingPayment("payment-1")).error?.code).toBe("mapped");
  });
});
