/** Story 40.2: the numbers the page states are the ones the database applies. */
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { ABSENCE_RULE } from "./absence-rule";

describe("absence rule", () => {
  it("matches the latest migration that defines private.gym_absences", () => {
    const dir = resolve(__dirname, "../../../supabase/migrations");
    const sql = readdirSync(dir)
      .sort()
      .map((file) => readFileSync(resolve(dir, file), "utf8"))
      .findLast((text) => /create (or replace )?function private\.gym_absences\b/i.test(text));

    expect(sql).toContain(
      `select ${ABSENCE_RULE.days} as absent_days, ${ABSENCE_RULE.guestVisits} as guest_visits, ${ABSENCE_RULE.windowDays} as window_days`,
    );
  });
});
