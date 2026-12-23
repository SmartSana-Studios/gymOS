"use server";

import {
  ANALYTICS_EVENT,
  flagPaymentSchema,
  initiatePaymentSchema,
  initiateRegistrationFeePaymentSchema,
  recordManualPaymentSchema,
  recordRefundSchema,
  recordRegistrationFeeSchema,
  recordSessionPaymentSchema,
  voidRegistrationFeeSchema,
  waiveRegistrationFeeSchema,
  type AppError,
} from "@gymos/types";
import {
  cancelPendingPayment,
  flagPayment,
  getPendingMobileMoneyPayment,
  getPendingRegistrationFeePayment,
  initiatePayment,
  initiateRegistrationFeePayment,
  listRefundEligiblePayments,
  logPaymentChange,
  logRefundChange,
  recordManualPayment,
  recordRefund,
  recordRegistrationFee,
  recordSessionPayment,
  getSessionPaymentPreview,
  exportPaymentsCsv,
  type ExportPaymentsCsvResult,
  searchMembersForPayment,
  verifyPayment,
  voidRegistrationFeePayment,
  waiveRegistrationFee,
  type MemberPaymentSearchRow,
  type RefundEligiblePaymentRow,
  type SessionPaymentPreview,
} from "@/services/payments";
import {
  isLiveSupportSession,
  isWellFormedSupportCode,
  issueSupportStepUp,
  supportStepUpError,
  type SupportGrantAction,
} from "@/services/support-stepup";
import { listMemberGuestSessions, type MemberGuestSession } from "@/services/guestSessions";
import { getDashboardShellContext } from "@/services/session";
import { getMemberRegistrationFeeState, type MemberRegistrationFeeState } from "@/services/members";
import { captureStaffEvent } from "@/lib/analytics";
import { getRequestLocale } from "@/lib/i18n/get-request-locale";
import { getServerTranslation } from "@/lib/i18n/get-server-translation";
import { getMobileMoneyAvailability } from "@/lib/featureFlags";

/** AC #1, #4: Record Payment. Same `audit_log_failed`-code-means-"saved but
 * log the warning" pattern as `createMember`/`deactivateMember` -- the
 * payment row is not rolled back if only the audit write fails. */
export async function recordPayment(
  input: unknown,
): Promise<{ data: { id: string } | null; error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());
  const parsed = recordManualPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { data: null, error: { code: "validation_error", message: t("common.invalidInput") } };
  }

  const { data, error } = await recordManualPayment(parsed.data);
  if (error || !data) {
    return { data: null, error };
  }

  captureStaffEvent(ANALYTICS_EVENT.MANUAL_PAYMENT_RECORDED);

  const { error: auditError } = await logPaymentChange("manual_payment_recorded", data.id, {
    member_id: parsed.data.memberId,
    amount: parsed.data.amount,
    method: parsed.data.method,
    reason: parsed.data.reason,
  });
  if (auditError) {
    return {
      data: { id: data.id },
      error: { code: "audit_log_failed", message: t("payments.errors.auditLogFailedRecord") },
    };
  }

  return { data: { id: data.id }, error: null };
}

/** AC #3, #4: Verify. Audit metadata comes from `verifyPayment`'s own
 * authoritative read of the row at UPDATE time, not a client-supplied
 * `context` object -- a stale or fabricated client value must never land in
 * the audit trail, even though the actual mutation is already RLS-gated. */
export async function verifyPaymentAction(paymentId: string): Promise<{ error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());
  const { data, error } = await verifyPayment(paymentId);
  if (error || !data) {
    return { error };
  }

  const { error: auditError } = await logPaymentChange("payment_verified", paymentId, {
    member_id: data.memberId,
    amount: data.amount,
    method: data.method,
    reason: data.reason,
  });
  if (auditError) {
    return { error: { code: "audit_log_failed", message: t("payments.errors.auditLogFailedVerify") } };
  }

  return { error: null };
}

/** AC #3, #4: Flag for Review. Audit metadata (other than the flag reason
 * itself) comes from `flagPayment`'s own authoritative read of the row, same
 * rationale as `verifyPaymentAction` above. */
export async function flagPaymentAction(
  paymentId: string,
  flagReason: unknown,
): Promise<{ error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());
  const parsed = flagPaymentSchema.safeParse(flagReason);
  if (!parsed.success) {
    return {
      error: { code: "validation_error", message: parsed.error.issues[0]?.message ?? t("common.invalidInput") },
    };
  }

  const { data, error } = await flagPayment(paymentId);
  if (error || !data) {
    return { error };
  }

  const { error: auditError } = await logPaymentChange("payment_flagged", paymentId, {
    member_id: data.memberId,
    amount: data.amount,
    method: data.method,
    flag_reason: parsed.data.reason,
  });
  if (auditError) {
    return { error: { code: "audit_log_failed", message: t("payments.errors.auditLogFailedFlag") } };
  }

  return { error: null };
}

/** Thin wrapper -- a bare search string, nothing else to validate (same
 * rationale as `checkOutMemberAction`). */
export async function searchMembersForPaymentAction(
  query: string,
): Promise<{ data: MemberPaymentSearchRow[] | null; error: AppError | null }> {
  return searchMembersForPayment(query);
}

/** Thin wrapper, same shape as `searchMembersForPaymentAction`. */
export async function listRefundEligiblePaymentsAction(
  memberId: string,
): Promise<{ data: RefundEligiblePaymentRow[] | null; error: AppError | null }> {
  return listRefundEligiblePayments(memberId);
}

/**
 * Story 23-6c: a live support session must present a fresh authenticator code for a refund, a fee waiver or staff creation. The code
 * is verified server side and turned into a single-use grant bound to (action, subject); the write consumes it. The database decides
 * whether this is a live support session. Returns the error to show, or null when nothing is needed or the grant was issued.
 */
async function requireSupportGrant(
  action: SupportGrantAction,
  subjectId: string,
  input: unknown,
  t: (key: string) => string,
): Promise<AppError | null> {
  if (!(await isLiveSupportSession())) return null;
  const code = (input as { authCode?: unknown } | null)?.authCode;
  if (!isWellFormedSupportCode(code)) return supportStepUpError("code_required", t);
  const result = await issueSupportStepUp({ action, subjectId, code: code as string });
  return result === "issued" ? null : supportStepUpError(result, t);
}

/** AC #1: Record Refund. Same `audit_log_failed`-code-means-"saved but log
 * the warning" pattern as `recordPayment`/`verifyPaymentAction`/
 * `flagPaymentAction` -- the refund row is not rolled back if only the
 * audit write fails. */
export async function recordRefundAction(
  input: unknown,
): Promise<{
  data: { id: string; sessionOutcome: "cancelled" | "used" | "kept" | null } | null;
  error: AppError | null;
}> {
  const { t } = await getServerTranslation(await getRequestLocale());
  const parsed = recordRefundSchema.safeParse(input);
  if (!parsed.success) {
    return { data: null, error: { code: "validation_error", message: t("common.invalidInput") } };
  }

  const stepUpError = await requireSupportGrant("support_refund", parsed.data.paymentId, input, t);
  if (stepUpError) return { data: null, error: stepUpError };

  const { data, error } = await recordRefund(parsed.data);
  if (error || !data) {
    return { data: null, error };
  }

  const { error: auditError } = await logRefundChange(data.id, {
    payment_id: parsed.data.paymentId,
    member_id: data.memberId,
    amount: parsed.data.amount,
    reason: parsed.data.reason,
  });
  if (auditError) {
    return {
      data: { id: data.id, sessionOutcome: data.sessionOutcome },
      error: { code: "audit_log_failed", message: t("payments.errors.auditLogFailedRefund") },
    };
  }

  return { data: { id: data.id, sessionOutcome: data.sessionOutcome }, error: null };
}

/**
 * Story 4.12 (AC #1): the first real UI-reachable caller of
 * `initiatePayment()` (`services/payments.ts`, built since Story 4.2 but
 * never wired to any dashboard screen until now). Inserts a `processing`
 * `payments` row and triggers a real Tara Money USSD prompt on the member's
 * phone -- the caller (RenewalModal) must not treat a successful `{ data }`
 * response as a completed renewal; the subscription only actually renews
 * once Tara Money's webhook later confirms via `complete_verified_payment()`
 * (Story 4.2's Decision 2).
 */
export async function initiatePaymentAction(
  input: unknown,
): Promise<{ data: { paymentId: string } | null; error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());

  // Story 4.13 review fix: routed through the shared
  // `getMobileMoneyAvailability()` helper (same one `canOfferMobileMoneyPayment()`
  // uses) instead of re-checking the kill switch and connection status
  // inline -- still surfaces the 3 distinct outcomes this action needs
  // ("feature disabled" / "connect Tara Money in Settings" / a real
  // backend error mean different things to an Owner deciding what to do
  // next), but a real RPC failure no longer gets misreported as "not
  // connected."
  const availability = await getMobileMoneyAvailability();
  if (!availability.available) {
    if (availability.reason === "disabled") {
      return { data: null, error: { code: "not_found", message: t("renewalPanel.errors.mobileMoneyDisabled") } };
    }
    if (availability.reason === "not_connected") {
      return { data: null, error: { code: "not_found", message: t("renewalPanel.errors.mobileMoneyNotConnected") } };
    }
    return { data: null, error: availability.error };
  }

  const parsed = initiatePaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { data: null, error: { code: "validation_error", message: t("common.invalidInput") } };
  }

  return initiatePayment(parsed.data);
}

/**
 * Review finding (Story 4.12): lets `RenewalModal` discover an existing
 * `processing` mobile_money payment for this member on open, so it can
 * resume watching it instead of allowing a second, duplicate initiation.
 * Not kill-switch-gated -- this is a read of existing state, not a new
 * initiation, so it must still resolve even if the flag is currently off.
 */
export async function getPendingMobileMoneyPaymentAction(
  memberId: string,
): Promise<{ data: { paymentId: string; createdAt: string } | null; error: AppError | null }> {
  return getPendingMobileMoneyPayment(memberId);
}

/**
 * 0196: the waiting screen's "Cancel this request and use another number".
 * Not kill-switch-gated: it ends an attempt, it never starts one. The database
 * refuses it before the fifth minute and for anyone who may not manage the
 * payment; the two named refusals get their own wording.
 */
export async function cancelPendingPaymentAction(paymentId: string): Promise<{ error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paymentId)) {
    return { error: { code: "validation_error", message: t("common.invalidInput") } };
  }

  const { error } = await cancelPendingPayment(paymentId);
  if (!error) {
    return { error: null };
  }
  if (error.code === "payment_too_recent") {
    return { error: { code: "payment_too_recent", message: t("renewalPanel.pending.cancelTooRecent") } };
  }
  if (error.code === "payment_not_pending") {
    // The attempt already left `processing` (approved, declined or expired): the
    // dialog re-reads the real state instead of showing a cancel error.
    return { error };
  }
  return { error: { ...error, message: error.message || t("renewalPanel.pending.cancelFailed") } };
}

/**
 * Story 18.3: staff-initiated Tara Money collection of a member's registration
 * fee. Same availability gate as `initiatePaymentAction`, but both "disabled"
 * and "not connected" surface as `no_active_provider` (the code the RPC raises
 * for the same situation) with the matching Settings/manual-method copy. A
 * successful `{ data }` is NOT a settled fee: the member is only settled when
 * Tara Money's webhook confirms. The screens that call this are Story 18.6.
 */
export async function initiateRegistrationFeePaymentAction(
  input: unknown,
): Promise<{ data: { paymentId: string } | null; error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());

  const availability = await getMobileMoneyAvailability();
  if (!availability.available) {
    if (availability.reason === "disabled") {
      return { data: null, error: { code: "no_active_provider", message: t("renewalPanel.errors.mobileMoneyDisabled") } };
    }
    if (availability.reason === "not_connected") {
      return { data: null, error: { code: "no_active_provider", message: t("renewalPanel.errors.mobileMoneyNotConnected") } };
    }
    return { data: null, error: availability.error };
  }

  const parsed = initiateRegistrationFeePaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { data: null, error: { code: "validation_error", message: t("common.invalidInput") } };
  }

  return initiateRegistrationFeePayment(parsed.data);
}

/**
 * Story 18.3: lets the collection modal resume watching a registration-fee
 * payment still `processing`. Not availability-gated: it reads existing state.
 */
export async function getPendingRegistrationFeePaymentAction(
  memberId: string,
): Promise<{ data: { paymentId: string; createdAt: string } | null; error: AppError | null }> {
  return getPendingRegistrationFeePayment(memberId);
}

/**
 * Story 18.6: collect a registration fee by cash, bank transfer or manual mobile
 * money. The schema has no amount: the RPC reads the gym's fee itself. The RPC
 * writes its own audit row, so there is no `audit_log_failed` branch here.
 */
export async function recordRegistrationFeeAction(
  input: unknown,
): Promise<{ data: { paymentId: string } | null; error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());
  const parsed = recordRegistrationFeeSchema.safeParse(input);
  if (!parsed.success) {
    return { data: null, error: { code: "validation_error", message: t("common.invalidInput") } };
  }
  const result = await recordRegistrationFee(parsed.data);
  if (result.data) captureStaffEvent(ANALYTICS_EVENT.MANUAL_PAYMENT_RECORDED);
  return result;
}

/** Story 18.6: waive the fee (manager, supervisor, owner -- enforced by the RPC). */
export async function waiveRegistrationFeeAction(input: unknown): Promise<{ error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());
  const parsed = waiveRegistrationFeeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: { code: "validation_error", message: t("common.invalidInput") } };
  }
  const stepUpError = await requireSupportGrant("support_waive_registration_fee", parsed.data.memberId, input, t);
  if (stepUpError) return { error: stepUpError };
  return waiveRegistrationFee(parsed.data);
}

/** Story 18.6: void a manually recorded fee (owner, supervisor -- enforced by the RPC). */
export async function voidRegistrationFeeAction(input: unknown): Promise<{ error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());
  const parsed = voidRegistrationFeeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: { code: "validation_error", message: t("common.invalidInput") } };
  }
  return voidRegistrationFeePayment(parsed.data);
}

/** Story 18.6: the member detail's fee line and the void dialog's read of the fee
 * payment. A read of existing state; always loaded for one member on demand. */
export async function getMemberRegistrationFeeStateAction(
  memberId: string,
): Promise<{ data: MemberRegistrationFeeState | null; error: AppError | null }> {
  return getMemberRegistrationFeeState(memberId);
}

/**
 * Story 19.9b: the desk session payment. The RPC reads the price, enforces the
 * role set (Bank Transfer is manager and above) and writes its own audit row,
 * so there is no audit call here. Each refusal comes back with its own code
 * and EN/FR message (services/payments.ts).
 */
export async function recordSessionPaymentAction(
  input: unknown,
): Promise<{ data: { sessionId: string } | null; error: AppError | null }> {
  const { t } = await getServerTranslation(await getRequestLocale());
  const parsed = recordSessionPaymentSchema.safeParse(input);
  if (!parsed.success) {
    return { data: null, error: { code: "validation_error", message: t("common.invalidInput") } };
  }
  const result = await recordSessionPayment(parsed.data);
  if (result.data) captureStaffEvent(ANALYTICS_EVENT.MANUAL_PAYMENT_RECORDED);
  return result;
}

/** The Record Session Payment panel's read-only context: the plan price and
 * the signed-in staff name for the Recorded by line. */
export async function getSessionPaymentPanelContextAction(memberId: string): Promise<{
  data: (SessionPaymentPreview & { recordedByName: string }) | null;
  error: AppError | null;
}> {
  const [{ data: preview, error }, { data: shell }] = await Promise.all([
    getSessionPaymentPreview(memberId),
    getDashboardShellContext(),
  ]);
  if (error || !preview) {
    return { data: null, error };
  }
  return { data: { ...preview, recordedByName: shell?.memberName ?? "" }, error: null };
}

/** Story 19.9b: the member modal's Sessions section. A read of existing state. */
export async function listMemberGuestSessionsAction(
  memberId: string,
): Promise<{ data: MemberGuestSession[] | null; error: AppError | null }> {
  return listMemberGuestSessions(memberId);
}

/** Story 19.9c: the All Payments ledger's CSV export, honouring the current
 * purpose/member filter. All logic (role gate, 1,000-row ceiling) lives in
 * `exportPaymentsCsv`; this is a pure passthrough. */
export async function exportPaymentsCsvAction(params: {
  purpose?: string;
  memberId?: string;
}): Promise<ExportPaymentsCsvResult> {
  return exportPaymentsCsv(params);
}
