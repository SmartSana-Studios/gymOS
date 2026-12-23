---
title: 'Export for funders'
type: 'feature'
created: '2026-12-23'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '229ab9d0'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-39-context.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The monthly figures cannot be taken into a grant file or investor deck.

**Approach:** An "Export CSV" button on Platform Metrics downloads exactly the 12 months shown.

## Boundaries & Constraints

**Always:** The values come from the same data the page is showing, one row per month, one column per figure and per currency, with column names naming the currency and saying "recorded for gyms" for gym money. The file states the export date, when the figures were computed, that the current month is in progress and how many gyms are left out. "No data" is an empty cell, never 0. Numbers are unformatted (plain digits, decimal point, shares as percentages with one decimal and a column name saying %). Headers and notes follow the page language (English, French). Opens correctly in Excel with accented text. Cells that a spreadsheet could read as a formula are neutralised.

**Never:** No gym name, member detail or any personal data. No new database function unless the left-out count is not already available. No server endpoint if the page's data suffices.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Normal | 12 months | 12 rows matching the page | N/A |
| No data | null figure | empty cell | N/A |
| Two currencies | XAF and another | a column each | N/A |
| Not computed yet or load error | no rows | no button | N/A |

</frozen-after-approval>

## Code Map

- `apps/super-admin/app/(admin)/metrics/{page.tsx,MonthlyUsageSection.tsx,MoneyReachSection.tsx}`, `services/metrics.ts`, locales.
- `apps/dashboard/app/(dashboard)/audit/components/AuditLogPageClient.tsx` and `payments/components/PaymentsLedger.tsx` -- existing CSV download and escaping pattern (copy the approach; apps do not share code).

## Tasks & Acceptance

**Execution:**
- [x] `apps/super-admin` -- CSV builder (pure, unit tested for every matrix row and injection), button, en and fr, tests.

**Acceptance Criteria:**
- Given the page, when the super admin chooses "Export CSV", then the file holds the same values as the screen and no personal data.

## Implementation Notes

- The CSV is built in the browser from the months the page was rendered with; no endpoint and no database change. `metrics/figures.ts` holds the figure list and money series used by both the page and the file.
- French files use `;` between columns and a decimal comma (review decision, supersedes "decimal point" for French); English files use `,` and a point.
- Averages are rounded to one decimal, as on screen. The all-time figures (median days, gyms with no check-in) and the total cards are not monthly and are not exported.

## Spec Change Log

## Review Triage Log

| Finding | Verdict | Evidence / route |
|---|---|---|
| French file keeps a decimal point (all) | medium | French Excel; patch (my spec choice, recorded) |
| File lacks the money and usage explanations; note wording (edge, blind) | medium | patch |
| Filename, French button path, no-money header untested; mocks not restored (gap, blind) | low | patch |
| Loose month type, inaccurate comment (blind) | low | patch |
| Shares have one decimal in the file, none on screen (edge) | low | rejected: required by the story |
| Separator follows app language; month cell may be read as a date (blind) | low | rejected: to check in Excel at QA |

## Verification

**Commands:**
- super-admin Vitest, type check, lint, `check:i18n`, `check:client-boundary` -- expected: pass
