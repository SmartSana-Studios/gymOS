/** Back-dating is only offered when confirm_renewal would accept it: old expiry + plan length is today or later. */
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const getRenewalPreviewAction = vi.hoisted(() => vi.fn());
vi.mock("@/app/(dashboard)/subscriptions/actions", () => ({ getRenewalPreviewAction, confirmRenewalAction: vi.fn() }));
vi.mock("@/app/(dashboard)/payments/actions", () => ({
  cancelPendingPaymentAction: vi.fn(),
  getPendingMobileMoneyPaymentAction: vi.fn(),
  initiatePaymentAction: vi.fn(),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

async function renderPanel(expiredDaysAgo: number) {
  getRenewalPreviewAction.mockResolvedValue({
    data: { planName: "Monthly", price: 10000, currency: "XAF", memberPhone: null, planType: "monthly", durationDays: 30, billingInterval: "monthly" },
    error: null,
  });
  const { RenewalPanel } = await import("./RenewalModal");
  render(
    <RenewalPanel
      memberId="member-1"
      memberName="Alice"
      originalExpiryDate={daysAgo(expiredDaysAgo)}
      mobileMoneyEnabled={false}
      onClose={vi.fn()}
      onRenewed={vi.fn()}
    />,
  );
}

describe("RenewalPanel - back-dating", () => {
  it.each([1, 30])("is offered %i days after expiry on a 30 day plan", async (days) => {
    await renderPanel(days);
    expect(await screen.findByRole("checkbox")).toBeInTheDocument();
    expect(screen.queryByText("renewalPanel.backdateUnavailable")).not.toBeInTheDocument();
  });

  it("is replaced by a reason once that period would be over", async () => {
    await renderPanel(31);
    expect(await screen.findByText("renewalPanel.backdateUnavailable")).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});
