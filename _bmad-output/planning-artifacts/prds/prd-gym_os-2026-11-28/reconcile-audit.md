# Reconciliation: 00-current-state-audit.md vs prd.md

Input: `ux-designs/mobile-revamp-2026-11/00-current-state-audit.md` (partial: theme.ts, app-tabs, Card, IconChip, themed-text, Home only).
Do not edit either file from this note; it only lists what the PRD drops or overstates.

## Covered (no action)

Findings 2 to 8 and 10 map to FR-252, 253, 255, 258, 262, 263, 265, 268 and open question 2. Open item "confirm accent on pale/dark gym colours" is FR-260. Per-screen state inventory is FR-256.

## Gaps

1. **Partial coverage stated as fact (overreach).** The audit says only Home and the shared primitives were read; the other ~28 screens are "an inventory, not a finding". PRD section 1 says "one card pattern repeated on every screen" and the audit's route counts (about 30, about 15 stack) are taken as settled in the glossary and FR-256. Where: section 1 and glossary wording; add an assumption or open question that screen count and the "same pattern everywhere" claim are unverified beyond Home, and that FR-256's route list is to be confirmed by the full screen read.

2. **Extraction-first migration order dropped.** Audit finding 9: "plan the migration around extracting presentational components first". FR-257 requires the split and no behaviour change but not that it precede the restyle. Where: FR-257 consequences, or open question 3 (delivery order).

3. **Arabic/RTL must be costed separately.** Audit finding 6: "the proposal must cost it separately". The PRD folds Arabic/RTL into the same scope and metrics with no costing requirement. Where: open question 3 or 5 (epics step), or NFR-035.

4. **Platform-fixed vs per-gym hard-coded colours left undecided and not tracked.** Audit open item: decide which literals (IconChip chip colours, subscription-status, Home `OCCUPANCY_COLORS`) stay platform-fixed and which go per-gym. FR-252 moves them to tokens, and the glossary defines status colours, but whether occupancy colours count as status is not decided or listed. Where: section 9 open questions (new item), tied to FR-252 and FR-260.

5. **Existing typography not recorded.** Audit finding 8: Barlow 500 to 800, heavy uppercase titles, `statNumeral` 32/36. The PRD never names the current family or says whether it is kept; open question 1 only refers to "the Latin one". Where: FR-253 or open question 1 (state Barlow is the current Latin face, and whether keeping it is open).
