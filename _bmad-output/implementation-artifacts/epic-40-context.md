# Epic 40 Context: Gym Insights (Owner Dashboard)

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

A gym owner can see whether the gym is doing better than last month, and who to follow up. A new "Insights" page in the owner dashboard shows renewals and lost members, members who stopped coming, revenue month by month, and busy days and hours. It shows who to follow up; GymOS does not track the follow-up.

## Stories

- Story 40.1: Renewals and Lost Members
- Story 40.2: Members Who Stopped Coming
- Story 40.3: Revenue Against Last Month
- Story 40.4: Busy Days and Hours

## Requirements & Constraints

**Access and performance**

- Seen by Manager, Supervisor and Owner, matching who sees the gym-health cards today. Other roles get no navigation entry and no page, and are refused by the database functions.
- A gym sees only its own figures, enforced in the database.
- The page loads within 2 s at the tier's member cap.

**Definitions for every story**

- "Member" is a `members` row with role `member`. Staff are never counted, and GymOS support counts in neither.
- A visit is a counted (non-voided) attendance record of a member, on its stored gym-local `visit_day`. The page states that visit figures count recorded check-ins only.
- Months are in the gym's timezone.
- "This month against last month" compares finished periods, or the same number of days when the month is still running.
- Before the gym's first record a month reads "no data", not zero.
- Monthly figures are shown as a chart with the values under it.
- Every label is in English and French.

**Renewals and lost members (40.1)**

- Scope is time-based memberships (monthly, coach-inclusive, class-only) that expired in the month. Pay-per-session is not counted.
- Renewed means the member has a later-expiring membership at this gym starting no later than the old expiry date plus the grace period. The rest are lost.
- A month is "provisional" until the grace period has ended for all its expiries.
- A plan correction is not a renewal.
- The lost list shows name, phone, plan and expiry date, each linking to the member.

**Stopped coming (40.2)**

- Members: live monthly or coach-inclusive membership started at least 14 days ago, with no visit for 14 days or more. Class-only and pay-per-session are left out.
- Guests, listed apart: pay-per-session members with at least 2 visits in the last 90 days whose last visit is 14 days or more ago.
- Both lists are longest absent first, with last visit date, phone and member link; the member list also shows expiry date.
- The 14, 2 and 90 values are fixed (not configurable).

**Revenue (40.3)**

- Verified, non-voided payments over the last 12 months, split into memberships, registration fees and sessions.
- Revenue per paying member is the month's revenue divided by the distinct members who paid in it.
- Refunds of the month are shown separately.
- The current month's figure must match the Overview revenue card for the same data.
- Money is never summed across currencies.

**Busy times (40.4)**

- Owner picks the last 4 or 12 weeks. A day-of-week by hour grid shows average check-ins in gym-local time.
- Each value is readable as a number, not only as a colour.

## Technical Decisions

- No architecture change is expected.
- Grace period is gym-configurable (platform default 3 days).
- Renewals insert a new `subscriptions` row. A plan correction edits the current row in place and recomputes its expiry from the original start date, emitting no payment. A loyalty reward extends the expiry date of the renewed row.
- Payment purpose is one of `subscription`, `registration_fee` or `session`, which gives the three-way revenue split.
- GymOS support reaches `SECURITY DEFINER` functions only through an explicit capability registry. A catalog test requires every function or policy that mentions `'supervisor'` to be classified as including or excluding support, so each new insights function must be classified. The planning documents do not say whether support sees Insights.
- New database functions revoke execute from `public` and `anon`, and pgTAP proves refusal for disallowed roles and other gyms.
- Reuse the chart component built for the super-admin growth page (a month column chart with no charting library, currently in `apps/super-admin`). It was designed to be free of metrics-specific logic. Do not add a charting dependency. Load the `dataviz` skill before writing a chart: one series per chart, one theme hue, readable in light and dark, and "no data" visibly different from zero.
- Lesson from the platform figures: month bucketing must tolerate a blank or invalid gym timezone (reads as UTC, via `private.gym_local_date`), because a raw `at time zone` on that column stopped every monthly figure.

## Cross-Story Dependencies

- The epic depends on Epic 39 for the meanings of "member", "visit" and "month" and for the chart approach.
- The Insights page, its navigation entry and its role gate are shared by all four stories, so the first story built creates them.
- 40.3 must stay consistent with the existing Overview revenue card.
