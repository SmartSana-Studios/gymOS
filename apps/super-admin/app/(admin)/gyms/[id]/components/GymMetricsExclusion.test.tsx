import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider, initReactI18next } from "react-i18next";
import { createInstance } from "i18next";

import { RESOURCES } from "@/lib/i18n/get-server-translation";
import commonEn from "@gymos/types/src/locales/en.json";
import frTranslations from "../../../../../locales/fr.json";
import type { GymDetail } from "@/services/gyms";

const changeMock = vi.fn<
  (gymId: string, excluded: unknown) => Promise<{ error: { code: string; message: string } | null }>
>(async () => ({ error: null }));

vi.mock("../../actions", () => ({
  changeGymMetricsExclusion: (gymId: string, excluded: unknown) => changeMock(gymId, excluded),
}));

const { GymMetricsExclusion } = await import("./GymMetricsExclusion");

const ID = "00000000-0000-4000-8000-000000000001";

function renderSwitch(excludedFromMetrics = false, lng: "en" | "fr" = "en", onSaved = vi.fn()) {
  const i18n = createInstance();
  i18n.use(initReactI18next).init({
    lng,
    resources: RESOURCES,
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });
  const tree = (value: boolean) => (
    <I18nextProvider i18n={i18n}>
      <GymMetricsExclusion gym={{ id: ID, excludedFromMetrics: value } as GymDetail} onSaved={onSaved} />
    </I18nextProvider>
  );
  const { rerender } = render(tree(excludedFromMetrics));
  return { onSaved, setProp: (value: boolean) => rerender(tree(value)) };
}

beforeEach(() => {
  changeMock.mockClear();
});

describe("GymMetricsExclusion", () => {
  it("states the effect first and writes only after confirmation", async () => {
    const user = userEvent.setup();
    const { onSaved } = renderSwitch();
    expect(screen.getByText("Counted")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Leave out" }));
    expect(screen.getByText(/removed from every platform total/)).toBeInTheDocument();
    expect(changeMock).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Leave out" }));
    await waitFor(() => expect(changeMock).toHaveBeenCalledWith(ID, true));
    expect(onSaved).toHaveBeenCalled();
    expect(await screen.findByText("Left out")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Platform metrics setting updated.");
  });

  it("turns a left-out gym back on", async () => {
    const user = userEvent.setup();
    renderSwitch(true);
    await user.click(screen.getByRole("button", { name: "Count again" }));
    await user.click(screen.getByRole("button", { name: "Count again" }));
    await waitFor(() => expect(changeMock).toHaveBeenCalledWith(ID, false));
  });

  it("Cancel writes nothing", async () => {
    const user = userEvent.setup();
    renderSwitch();
    await user.click(screen.getByRole("button", { name: "Leave out" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(changeMock).not.toHaveBeenCalled();
    expect(screen.getByText("Counted")).toBeInTheDocument();
  });

  it("shows a refusal inline and keeps the stored state", async () => {
    changeMock.mockResolvedValueOnce({ error: { code: "unknown", message: "Not allowed" } });
    const user = userEvent.setup();
    const { onSaved } = renderSwitch();
    await user.click(screen.getByRole("button", { name: "Leave out" }));
    await user.click(screen.getByRole("button", { name: "Leave out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Not allowed");
    expect(screen.getByText("Counted")).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("shows the generic error and re-enables when the action rejects", async () => {
    changeMock.mockRejectedValueOnce(new Error("network"));
    const user = userEvent.setup();
    const { onSaved } = renderSwitch();
    await user.click(screen.getByRole("button", { name: "Leave out" }));
    await user.click(screen.getByRole("button", { name: "Leave out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(commonEn.common.somethingWentWrong);
    expect(screen.getByRole("button", { name: "Leave out" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("follows a new server value after a save, with the live region always mounted", async () => {
    const user = userEvent.setup();
    const { setProp } = renderSwitch();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    await user.click(screen.getByRole("button", { name: "Leave out" }));
    await user.click(screen.getByRole("button", { name: "Leave out" }));
    expect(await screen.findByText("Left out")).toBeInTheDocument();

    setProp(true);
    expect(screen.getByText("Left out")).toBeInTheDocument();
    setProp(false);
    expect(screen.getByText("Counted")).toBeInTheDocument();
  });

  it("is labelled in French", () => {
    renderSwitch(true, "fr");
    expect(screen.getByText(frTranslations.gyms.detail.metrics.leftOut)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: frTranslations.gyms.detail.metrics.countAgain }),
    ).toBeInTheDocument();
  });
});
