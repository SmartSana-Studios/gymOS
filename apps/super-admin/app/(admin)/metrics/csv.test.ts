import { beforeAll, describe, expect, it } from "vitest";
import type { TFunction } from "i18next";

import { getServerTranslation } from "@/lib/i18n/get-server-translation";
import { buildMetricsCsv } from "./csv";
import type { MonthlyUsage } from "@/services/metrics";

let en: TFunction;
let fr: TFunction;
beforeAll(async () => {
  en = (await getServerTranslation("en")).t;
  fr = (await getServerTranslation("fr")).t;
});

const month = (m: string, over: Partial<MonthlyUsage> = {}): MonthlyUsage => ({
  month: m,
  inProgress: false,
  weeklyTrainingMembers: null,
  activeGyms: null,
  visitsPerActiveMember: null,
  membersAdded: null,
  staffAdded: null,
  memberRetention: null,
  gymRetention: null,
  subscriptionPayments: null,
  moneyRecorded: null,
  refunds: null,
  activeCities: null,
  gymsWithoutCity: null,
  medianDaysToFirstVisit: null,
  gymsWithoutVisit: null,
  computedAt: "2026-12-05T10:20:00Z",
  ...over,
});

/** Twelve months, oldest first: no data, then a zero, then the month in progress with two currencies. */
const months: MonthlyUsage[] = [
  ...["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"].map((m) => month(`2026-${m}-01`)),
  month("2026-11-01", { membersAdded: 0, memberRetention: 0, gymRetention: 1 }),
  month("2026-12-01", {
    inProgress: true,
    weeklyTrainingMembers: 1234.56,
    membersAdded: 4000,
    memberRetention: 2 / 3,
    subscriptionPayments: { XAF: 1500000, EUR: 12.5 },
    moneyRecorded: { XAF: { cash: 1000, mobileMoney: 200, bankTransfer: 0 } },
    refunds: { XAF: 400 },
    activeCities: 1,
    gymsWithoutCity: 0,
  }),
];

const build = (over: Partial<Parameters<typeof buildMetricsCsv>[0]> = {}) =>
  // 23:30 UTC is already the next day in Douala.
  buildMetricsCsv({ months, excludedGyms: 1, exportedAt: new Date("2026-12-22T23:30:00Z"), locale: "en", t: en, ...over });

/** Notes, then a blank line, then the header and the month rows. */
function parts(content: string) {
  const lines = content.slice(1).split("\r\n").slice(0, -1);
  const blank = lines.indexOf("");
  return { notes: lines.slice(0, blank), header: lines[blank + 1], rows: lines.slice(blank + 2) };
}

describe("buildMetricsCsv", () => {
  it("writes 12 months newest first with a column per figure and currency", () => {
    const { header, rows } = parts(build().content);
    expect(header).toBe([
      "Month",
      "Weekly training members",
      "Active gyms",
      "Visits per active member",
      "Members added",
      "Staff added",
      "Member retention (%)",
      "Gym retention (%)",
      "Subscription payments received (EUR)",
      "Subscription payments received (XAF)",
      "Recorded for gyms: cash (XAF)",
      "Recorded for gyms: mobile money (XAF)",
      "Recorded for gyms: bank transfer (XAF)",
      "Refunds recorded for gyms (XAF)",
      "Cities with activity",
      '"Gyms with visits, city not set"',
    ].join(","));
    expect(rows).toHaveLength(12);
    expect(rows[0]).toBe("2026-12 (In progress),1234.6,,,4000,,67,,12.5,1500000,1000,200,0,400,1,0");
    expect(rows[11].startsWith("2026-01,")).toBe(true);
  });

  it("leaves no data empty and keeps a zero", () => {
    const { rows } = parts(build().content);
    expect(rows[1]).toBe("2026-11,,,,0,,0,100,,,,,,,,");
    expect(rows[2]).toBe(`2026-10${",".repeat(15)}`);
  });

  it("states the dates, the month in progress, the gyms left out and what the figures mean", () => {
    const { filename, content } = build();
    expect(filename).toBe("gymos-platform-metrics-2026-12-23.csv");
    const { notes } = parts(content);
    expect(notes.slice(0, 5)).toEqual([
      "Exported on 2026-12-23",
      "Figures computed on 2026-12-05 11:20 (Douala time)",
      '"2026-12 was the current month, still in progress, when the figures were computed"',
      '"1 gym was left out when this page was loaded; the monthly figures are as computed on 2026-12-05 11:20"',
      "An empty cell means no data",
    ]);
    expect(notes[5]).toContain("Weekly figures are the average of the finished weeks");
    expect(notes[5]).toContain("Active gyms the number of gyms with at least one member visit in a week");
    expect(notes[5]).toContain("Months before the first counted gym was created");
    expect(notes[5]).toContain("Douala time");
    expect(notes[6]).toContain("not monthly recurring revenue");
    expect(notes[6]).toContain("not GymOS revenue");
    expect(notes[6]).toContain("Refunds are shown apart and not subtracted");
    expect(parts(build({ excludedGyms: 0 }).content).notes[3]).toContain("0 gyms were left out");
  });

  it("names every column, with no currency, when there is no money at all", () => {
    const { header } = parts(build({ months: [month("2026-12-01")] }).content);
    expect(header).toBe(
      [
        "Month",
        "Weekly training members",
        "Active gyms",
        "Visits per active member",
        "Members added",
        "Staff added",
        "Member retention (%)",
        "Gym retention (%)",
        "Subscription payments received",
        "Recorded for gyms: cash",
        "Recorded for gyms: mobile money",
        "Recorded for gyms: bank transfer",
        "Refunds recorded for gyms",
        "Cities with activity",
        '"Gyms with visits, city not set"',
      ].join(","),
    );
  });

  it("follows French, with a byte order mark and semicolons so Excel reads it", () => {
    const { content } = build({ locale: "fr", t: fr });
    expect(content.charCodeAt(0)).toBe(0xfeff);
    const { notes, header, rows } = parts(content);
    expect(notes[0]).toBe("Exporté le 2026-12-23");
    expect(header).toContain(";Membres ajoutés;");
    expect(header).toContain(";Enregistré pour les salles : espèces (XAF);");
    expect(rows[0]).toBe("2026-12 (En cours);1234,6;;;4000;;67;;12,5;1500000;1000;200;0;400;1;0");
    expect(rows[1]).toBe("2026-11;;;;0;;0;100;;;;;;;;");
  });

  it.each(["=", "+", "-", "@", "\t", "\r"])("neutralises a text cell starting with %j", (start) => {
    const t = ((key: string) => (key === "metrics.usage.month" ? `${start}1` : key)) as TFunction;
    const { content } = build({ t });
    const expected = start === "\r" ? `"'\r1",` : `'${start}1,`;
    expect(content).toContain(`\r\n\r\n${expected}`);
  });

  it("neutralises a note that starts like a formula", () => {
    const t = ((key: string) => (key === "metrics.export.exportedOn" ? '=HYPERLINK("x")' : key)) as TFunction;
    expect(build({ t }).content.slice(1).split("\r\n")[0]).toBe(`"'=HYPERLINK(""x"")"`);
  });
});
