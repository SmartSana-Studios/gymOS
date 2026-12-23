"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import type { GymDetail } from "@/services/gyms";
import { changeGymMetricsExclusion } from "../../actions";

/** SA-03 `Platform metrics` switch (Story 39.1): whether this gym is in the
 * platform totals. Pressing the button first states the effect; nothing is
 * written until that is confirmed. Audited by
 * set_gym_excluded_from_metrics(). A refusal shows inline. */
export function GymMetricsExclusion({
  gym,
  onSaved,
}: {
  gym: GymDetail;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Kept locally after a save so the old state never sits next to "updated"
  // while router.refresh() is in flight.
  const [savedValue, setSavedValue] = useState<boolean | null>(null);
  const [seenProp, setSeenProp] = useState(gym.excludedFromMetrics);
  const [saved, setSaved] = useState(false);
  // A new value from the server wins over the local one.
  if (seenProp !== gym.excludedFromMetrics) {
    setSeenProp(gym.excludedFromMetrics);
    setSavedValue(null);
  }
  const excluded = savedValue ?? gym.excludedFromMetrics;

  async function handleConfirm() {
    setError(null);
    setSaving(true);
    try {
      const { error: actionError } = await changeGymMetricsExclusion(gym.id, !excluded);
      if (actionError) {
        setError(actionError.message);
        return;
      }
      setSavedValue(!excluded);
      setSaved(true);
      setConfirming(false);
      onSaved();
    } catch {
      setError(t("common.somethingWentWrong"));
    } finally {
      setSaving(false);
    }
  }

  const actionLabel = t(excluded ? "gyms.detail.metrics.countAgain" : "gyms.detail.metrics.leaveOut");

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-semibold">
          {t(excluded ? "gyms.detail.metrics.leftOut" : "gyms.detail.metrics.counted")}
        </span>
        {!confirming && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setError(null);
              setSaved(false);
              setConfirming(true);
            }}
          >
            {actionLabel}
          </Button>
        )}
        <span role="status" className="text-sm text-muted-foreground">
          {saved ? t("gyms.detail.metrics.saved") : ""}
        </span>
      </div>
      {confirming && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {t(excluded ? "gyms.detail.metrics.confirmCountAgain" : "gyms.detail.metrics.confirmLeaveOut")}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={handleConfirm} disabled={saving}>
              {saving ? t("common.saving") : actionLabel}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setError(null);
                setConfirming(false);
              }}
              disabled={saving}
            >
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
