# Epics 39-41: decisions for the owner to review at QA

The owner's instruction (2026-12-23): build all three without stopping; on a gap, take the best decision and record it here. The owner has the final say at QA.

Order: 39, 40, 41. One release for all three.

| # | Story | Gap | Decision | Why |
|---|---|---|---|---|
| 1 | 41.3 | `epics.md` marked it on hold | Build it (owner's order). Release it only with a privacy policy and store answers that match | Declarations must be true |
| 2 | 39.1 | A gym owner can select their own gym row, so the new column is technically readable | No gym-side screen shows it; only a super admin can change it | The acceptance criterion is about a control; hiding one column would need a separate table |
| 3 | 39.1 | Do the gym status counts and "total gyms" include left-out gyms? | No. The page says how many gyms are left out | FR-271: counts in no platform figure |
| 4 | 39.1 | A gym's own staff can read its audit rows, including "left out of metrics" | Keep the row visible, with a plain English and French label | The record stays honest and in one place |
| 5 | 39.1 | Do members of a deactivated gym still count? | Yes, unless the gym is left out | The story counts non-deactivated member rows; say if you want deactivated gyms dropped too |
| 6 | all | A second, four-layer code review per story or per epic? | Once per epic, over the whole epic diff; each story keeps its three-layer review | Saves a long pass on each of 12 stories |

## To do at or after release

- 39.1: record the member and staff figures before release; then turn "Leave out of metrics" on for SmartSana gym and record the figures after.
- 41: PostHog project key, region and personal API key (owner).
- 39.1: apply migration 0198 before deploying the super-admin app (gym detail breaks otherwise).
