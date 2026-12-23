# The saved views in PostHog

What each view answers, how to build it, and what it cannot tell. Events and
their properties are listed in `docs/runbooks/analytics.md` (section 6). Menu
names are PostHog's and may have changed since this was written.

## Once: keep test data and SmartSana out

In the PostHog project settings, "Filter out internal and test users", add:

1. `environment` equals `prod`
2. `gymId` is not the SmartSana gym's id (copy it from the gym's address in the
   super-admin app)

Turn that filter **on** in every insight below. An event with no `gymId` is not tied to a gym and
passes the filter, SmartSana's included: page views, and `app_opened` when
signed out, from an account with no member record, or when the gym could not be
read (offline start). They show as "no value" in a breakdown by `gymId`.

Create a dashboard named **GymOS usage** and add the views to it.

## 1. Weekly app opens by gym

- Trends, event `app_opened`, interval **week**, breakdown by `gymId`.
- Save it twice: once counting **total events**, once counting **unique users**.
- Means: how often the app is opened, and by how many, per gym.
- Cannot tell: what the person did after opening. Before the identifier is
  switched on (runbook section 7), "unique users" counts devices, not people.
  Check-ins and progress saved offline are dated when they sync.
  `app_opened` also fires on each return to the foreground, so totals are higher
  than the number of sittings. An app opened offline and never reconnected is
  not counted. The gym id is a code: keep a list of code to gym name.

## 2. Use of each feature

- Trends, interval **week**, one series each, counting **unique users**:
  `check_in_succeeded`, `progress_entry_logged`,
  `workout_plan_exercise_completed`, `calendar_opened`, `leaderboard_opened`,
  `class_booked`, `class_cancelled`, `share_used`.
- A second insight for staff, counting **total events**: `staff_created`,
  `member_added`, `roster_imported`, `manual_payment_recorded`,
  `front_desk_alert_acted_on`.
- Breaking the staff insight down by `role`: in `staff_created` it is the new
  account's role; in the others it is the role of the person who acted.
- Means: which features are used, and by how many.
- `check_in_succeeded` is phone scans only: visits recorded by staff at the desk
  send nothing.
- Cannot tell: why a feature is not used, or how long it was looked at. A gym
  that does not run classes will show no bookings. The calendar inside the
  Streak tab and the week row on Home are not counted, so calendar use reads
  low. `share_used` means the share sheet was opened, not that anything was sent.

## 3. Renewal, from started to completed

- Funnel: `renewal_started`, then `renewal_completed`, conversion window 1 day.
- Trends beside it: `renewal_failed`, breakdown by `reason`.
- Means: how many members who start a renewal in the app finish it, and why the
  others fail.
- A renewal refused because another payment is already pending sends no
  `renewal_failed`, so it shows as a start with no end.
- Cannot tell: whether a member who shows no end paid or gave up. Completion is
  only seen while the Renew screen is open, or reopened while the payment is
  still pending, so the funnel reads lower than the truth. Renewals taken at the
  desk are not in it: compare with the Insights page of the owner dashboard,
  which counts real money.

## 4. Check-in trouble

- Trends, `check_in_failed`, interval **week**, breakdown by `reason`, beside
  `check_in_succeeded`.
- Means: how often a scan fails and for what.
- Cannot tell: what happened at the desk afterwards. Visits recorded by staff
  are not in either figure.

## 5. Members who open the app (after the identifier is on)

- Trends, **unique users**, interval **week**: `app_opened` and
  `check_in_succeeded`, both broken down by `gymId`.
- Means: how many people open the app against how many check in with it
  (desk-recorded visits are not counted).
- Cannot tell: the share of **all** members who use the app (PostHog does not
  know how many members a gym has: take that from each gym's page in
  the super-admin app), or whether an open happened on a day without training.
  Staff who
  use the mobile app and have a member record are counted too.
