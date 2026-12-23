/** Story 41.2: one staff event per real outcome, none for a failed action. The support silence and the never-blocking capture live in
 * lib/analytics.test.ts. */
import { beforeEach, describe, expect, it, vi } from "vitest";

const s = vi.hoisted(() => ({
  capture: vi.fn(),
  settings: vi.fn(),
  memberCount: vi.fn(),
  planType: vi.fn(),
  provision: vi.fn(),
  logMember: vi.fn(),
  confirmCsv: vi.fn(),
  manual: vi.fn(),
  fee: vi.fn(),
  sessionPayment: vi.fn(),
  renewal: vi.fn(),
  logPayment: vi.fn(),
}));

vi.mock("@/lib/analytics", () => ({ captureStaffEvent: s.capture }));
vi.mock("@/services/members", () => ({
  getMemberForInvite: vi.fn(async () => ({ data: null, error: null })),
  getPlanTypeForGym: s.planType,
  logMemberChange: s.logMember,
  memberCountForGym: s.memberCount,
  provisionMemberRow: s.provision,
}));
vi.mock("@/services/gym-settings", () => ({ getGymSettings: s.settings }));
vi.mock("@/services/coaches", () => ({}));
vi.mock("@/services/members.correctPlan", () => ({}));
vi.mock("@/services/members.export", () => ({}));
vi.mock("@/services/loyalty", () => ({}));
vi.mock("@/services/csvImport", () => ({
  confirmCsvImport: s.confirmCsv,
  mapCsvRows: vi.fn(async () => ({ data: { rows: [] }, error: null })),
  validateCsvImport: vi.fn(async () => ({ valid: true, rows: [] })),
}));
vi.mock("@/services/payments", () => ({
  recordManualPayment: s.manual,
  recordRegistrationFee: s.fee,
  recordSessionPayment: s.sessionPayment,
  logPaymentChange: s.logPayment,
}));
vi.mock("@/services/guestSessions", () => ({}));
vi.mock("@/services/support-stepup", () => ({}));
vi.mock("@/services/session", () => ({ getDashboardShellContext: vi.fn() }));
vi.mock("@/services/subscriptions", () => ({ confirmRenewal: s.renewal }));
vi.mock("@/lib/featureFlags", () => ({ getMobileMoneyAvailability: vi.fn() }));
vi.mock("@/lib/messaging/EvolutionApiMessageProvider", () => ({ sendEvolutionApiMessage: vi.fn() }));
vi.mock("@/lib/i18n/get-request-locale", () => ({ getRequestLocale: vi.fn(async () => "en") }));
vi.mock("@/lib/i18n/get-server-translation", () => ({ getServerTranslation: vi.fn(async () => ({ t: (key: string) => key })) }));

import { confirmCsvImport, createMember } from "./members/actions";
import { recordPayment, recordRegistrationFeeAction, recordSessionPaymentAction } from "./payments/actions";
import { confirmRenewalAction } from "./subscriptions/actions";

const ID = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
const failed = { data: null, error: { code: "x", message: "x" } };
const awaitingMember = { name: "Jane Doe", phone: "+237680000000", joinDate: "2026-10-01" };

beforeEach(() => {
  vi.clearAllMocks();
  s.settings.mockResolvedValue({ data: { registrationFee: 5000 }, error: null });
  s.memberCount.mockResolvedValue({ count: 1, cap: null, error: null });
  s.provision.mockResolvedValue({ data: { id: ID }, error: null });
  s.logMember.mockResolvedValue({ error: null });
  s.logPayment.mockResolvedValue({ error: null });
});

describe("member_added", () => {
  it("one per member created, also when only the audit entry failed", async () => {
    expect((await createMember(awaitingMember)).data).toEqual({ id: ID });
    s.logMember.mockResolvedValue({ error: { code: "x", message: "x" } });
    expect((await createMember(awaitingMember)).error?.code).toBe("audit_log_failed");
    expect(s.capture.mock.calls).toEqual([["member_added"], ["member_added"]]);
  });

  it("none when the member is not added", async () => {
    s.provision.mockResolvedValue(failed);
    await createMember(awaitingMember);
    await createMember({});
    expect(s.capture).not.toHaveBeenCalled();
  });
});

describe("roster_imported", () => {
  it("counts only", async () => {
    s.confirmCsv.mockResolvedValue({ data: { count: 40, awaiting: 7 }, error: null });
    await confirmCsvImport("name,phone\n");
    expect(s.capture.mock.calls).toEqual([["roster_imported", { memberCount: 40, awaitingCount: 7 }]]);
  });

  it("none when nothing was imported", async () => {
    s.confirmCsv.mockResolvedValue(failed);
    await confirmCsvImport("name,phone\n");
    expect(s.capture).not.toHaveBeenCalled();
  });
});

describe("manual_payment_recorded", () => {
  const paths = [
    ["a payment", s.manual, () => recordPayment({ memberId: ID, amount: 5000, method: "cash", reason: "desk payment" })],
    ["a registration fee", s.fee, () => recordRegistrationFeeAction({ memberId: ID, method: "cash", reason: "desk payment of the fee" })],
    ["a session payment", s.sessionPayment, () => recordSessionPaymentAction({ memberId: ID, method: "cash" })],
    ["a desk renewal", s.renewal, () => confirmRenewalAction({ memberId: ID, method: "cash", reason: "renewal at the desk" })],
  ] as const;

  it("a payment is counted when only the audit write fails", async () => {
    s.manual.mockResolvedValue({ data: { id: ID }, error: null });
    s.logPayment.mockResolvedValue({ error: { code: "x", message: "x" } });
    expect((await paths[0][2]()).error?.code).toBe("audit_log_failed");
    expect(s.capture.mock.calls).toEqual([["manual_payment_recorded"]]);
  });

  it.each(paths)("%s: one event when recorded, none when refused", async (_name, service, act) => {
    service.mockResolvedValue({ data: { id: ID }, error: null });
    await act();
    expect(s.capture.mock.calls).toEqual([["manual_payment_recorded"]]);
    s.capture.mockClear();
    service.mockResolvedValue(failed);
    await act();
    expect(s.capture).not.toHaveBeenCalled();
  });
});
