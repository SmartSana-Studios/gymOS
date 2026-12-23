# Brief: Usage metrics and gym KPIs

Date: 2026-12-23. Status: draft, direction agreed by the owner ("go as you said").

## Why

One gym is live with no major complaints. We cannot yet show how the platform is used, and gym owners cannot see whether they are doing better than before. We need numbers for our own decisions, for grant and investor applications, and for gym owners.

## Order of work

| # | Step | Depends on |
|---|------|------------|
| 1 | Switch product analytics on in production | A PostHog project key from the owner; a new mobile build |
| 2 | Super-admin growth page: monthly trends and CSV export | Nothing (database data) |
| 3 | Owner dashboard: this month against last month | Step 2's definitions |

Steps 2 and 3 do not wait for step 1.

## Step 1: product analytics

PostHog is coded in the mobile app and the owner dashboard (four events: `app_opened`, `staff_created`, `progress_entry_logged`, `workout_plan_exercise_completed`). On 2026-12-23 the EAS `production` environment had no PostHog key, and the live dashboard's sign-in page scripts contained none. Vercel's variable list was not read.

- Set `EXPO_PUBLIC_POSTHOG_KEY` and `EXPO_PUBLIC_POSTHOG_HOST` in EAS `production`, and the `NEXT_PUBLIC_` pair on the Vercel dashboard project, then redeploy and build.
- Limit: the app never identifies the user, so events count devices, not members. "Members who open the app on non-training days" (PRD 3.2) cannot be computed from these events. Recording app opens per member in our database would be needed, and is a privacy decision not taken here.

## Step 2: super-admin growth page

Monthly values for the last 12 months, per platform and per gym. Gym-local months. Support accounts excluded, as today.

| Metric | Definition | Source |
|--------|------------|--------|
| Weekly training members (headline) | Distinct members with at least one non-voided check-in in the week | `attendance_events` |
| Visits per active member | Distinct visit days divided by members with at least one visit in the month | `attendance_events` |
| New members | Members with `join_date` in the month | `members` |
| Active gyms | Gyms with at least one check-in in the week | `attendance_events` |
| Time to first check-in | Days from gym creation to its first check-in | `gyms`, `attendance_events` |
| Subscription revenue from gyms | Confirmed SaaS payments in the month | `saas_billing_payments` |
| Money recorded for gyms | Confirmed, non-voided member payments in the month, split cash and mobile money | `payments` |
| Cities | Distinct cities with an active gym | `gyms.city_id` |

"Money recorded for gyms" belongs to the gyms. It is never presented as our revenue.

## Step 3: owner "this month against last"

For Manager, Supervisor and Owner, matching who sees the gym-health cards today.

| KPI | Definition |
|-----|------------|
| Renewal rate | Of subscriptions that expired in the month, the share followed by a new one for the same member within the gym's grace period. The latest month stays provisional until the grace period passes. |
| Members lost | The expired subscriptions above with no follow-up |
| Attendance by day and hour | Non-voided check-ins |
| Stopped coming | Members with a live subscription and no visit for 14 days (assumed threshold) |
| Revenue and revenue per paying member | Confirmed, non-voided payments |

The owner-side leaderboard is left out of this round. Members were told they can appear as "Anonymous" and that ranks carry no prize (FR-227, FR-228), so it needs its own decision.

## Not covered

- Women/men split: gender is not collected.
- Test or demo gyms: nothing marks them, so step 2 needs a "leave out of metrics" switch per gym.
- History of gym status over time: not checked. A monthly snapshot may be needed.

## To confirm while building

- Renewals insert a new `subscriptions` row (seen in two migrations). Check that every renewal path does, including plan correction.
