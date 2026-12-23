# Epic 39 Context: Platform Growth Page (Super Admin)

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The super admin sees how GymOS is used month by month, can leave test gyms out, and can export the figures. The numbers serve product decisions and grant or investor applications, so any figure quoted must hold up. The work extends the existing super-admin Platform Metrics page (`/metrics`). No architecture or UX document was changed for it.

## Stories

- Story 39.1: Trustworthy Totals and Leaving Test Gyms Out
- Story 39.2: Monthly Usage Trends
- Story 39.3: Money and Reach
- Story 39.4: One Gym's Trends
- Story 39.5: Export for Funders

## Requirements & Constraints

**What is delivered**

- A per-gym "left out of metrics" switch for super admins. A gym left out counts in no platform figure, past or present.
- Monthly usage for the last 12 months: weekly training members, visits per active member, members added, staff added, active gyms, member retention, gym retention.
- Monthly money and reach: subscription payments received from gyms, money recorded for gyms, cities with activity, time to first check-in.
- The same figures for a single gym, and a CSV export of the monthly figures.
- No targets are set until the first real figures are in.

**Definitions that apply to every story**

- "Member" is a `members` row with role `member`. Every other gym role is staff: never counted as a member, shown in separate figures. GymOS support counts in neither, and its memberships are excluded from every figure.
- A visit is a non-voided attendance record of a member, on its stored gym-local `visit_day`.
- Months are gym-local. A week runs Monday to Sunday and belongs to the month of its Monday. Only finished weeks count.
- The current month is shown and marked "in progress".
- Money is never summed across currencies. Money recorded for gyms belongs to the gyms and is never labelled as GymOS revenue. Subscription payments received is not monthly recurring revenue.
- Missing data reads "no data", never zero or an error.
- Only SmartSana gym is a test gym. The other gym calls its use a test but is really running, so it counts. Turning SmartSana on as left out happens after release.

**Privacy, access and performance**

- Platform figures are aggregate only, readable by super admins only and enforced in the database, with no anon execute. No member name, phone or id appears in any result. The export also holds no gym name.
- The page loads within 2 s on a test set of 50 gyms and 20,000 members (assumed volume).
- Every label is in English and French.

## Technical Decisions

- Cross-gym aggregates go through `SECURITY DEFINER`, aggregate-only functions that check `private.is_super_admin()` themselves. Never broaden a row-level SELECT policy for this. Row-level access to one gym's data still requires the audit-logged escalation action.
- New functions must explicitly revoke execute from `public` and `anon`. Refusal is proven with pgTAP for anon, member, owner and support.
- The exclusion flag is `gyms.excluded_from_metrics` (boolean, default false). Changes are audit logged with the actor, and no gym-side user can read a control for it or change it. The project convention for audited gym settings is one `SECURITY DEFINER` setter that writes old and new value to the audit log, plus a dedicated BEFORE UPDATE pin trigger per setting that blocks every other writer. Do not add branches to the shared protect-columns trigger function.
- The existing platform metrics function counts every non-support row as a member, deactivated ones included. The corrected total counts only non-deactivated `member` rows, with a separate "total staff" figure for non-deactivated rows of all other roles except `support`. Story 39.1 records the figure before and after.

## UX & Interaction Patterns

- The current page is read-only stat cards (total gyms, total members, total payments) with active, suspended and deactivated gym counts, and no filters. New content extends it.
- Monthly figures are charts running oldest to newest, with the table of values underneath, newest first. The chart approach is chosen when 39.2 is built.
- Single-gym figures live on the gym detail page, which also holds the exclusion switch. A left-out gym still shows its own figures there, with a note. Gym retention is omitted for a single gym.

## Cross-Story Dependencies

- 39.2 depends on 39.1 (exclusion flag and member/staff definitions). 39.3 depends on 39.2. 39.4 and 39.5 depend on 39.3.
- Epic 40 (owner Gym Insights) is built afterwards and reuses this epic's meanings of "member", "visit" and "month" and the chart approach chosen in 39.2, so keep both reusable.
