"use client";

import { useTranslation } from "react-i18next";

/** Shown in place of the Support screens while two-step sign-in is off: not a failure, so no "something went wrong". */
export function SupportOffNote() {
  const { t } = useTranslation();
  return <p className="rounded-md border bg-card p-4 text-sm text-muted-foreground">{t("support.switchedOff")}</p>;
}
