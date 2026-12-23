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
| 7 | 39.2 | The monthly figures took 2.3 to 3.6 s to calculate on the test set (limit 2 s) | Calculate them hourly and when a gym is left out or counted again; the page shows "figures as of" | Meets the limit; figures can be up to an hour old |
| 8 | 39.2 | Which clock decides "current month" for the whole platform? | The date in Cameroon (Africa/Douala) | All gyms are there today |
| 9 | 39.2 | Retention and weekly averages for a month with no visit | "No data", not 0% | The story says a month with no visit reads "no data" |
| 10 | 39.2 | The month the first gym joined averages the weeks before it existed, as zero | Keep the story's definition (all finished weeks of the month) | Say if that month should start at the first gym |
| 11 | all | The full ci-local run takes about 49 minutes | Run it once per epic on the stacked stories, not once per story; each story still runs its own tests | Saves several hours; a failure is found at the end of the epic |
| 12 | 39.3 | The old "total payments" card adds every currency together and calls it XAF | One line per currency | Money is never summed across currencies |
| 13 | 39.3 | TaraMoney payments are stored as `mobile_money`, which the spec did not list | Count them as mobile money | Otherwise every gateway payment would be missing |
| 14 | 39.3 | No "paid at" date exists on a subscription payment | Count it in the month it was started | Differs only for a payment confirmed after a month end |
| 15 | 39.4 | Which platform figures make sense for one gym | Usage (without active gyms and gym retention), money, refunds, days to first check-in; no city figures | The rest only describe several gyms |
| 16 | 39.4 | A gym that goes quiet shows "No data" for a month with no visits, not 0 | Keep the story's rule | Say if a gym's own page should show 0 instead; the same applies to the month a gym joins (see 10) |
| 17 | 39.5 | French Excel reads a decimal point as text or a date | French export uses `;` and a decimal comma; English uses `,` and a point | The file must open correctly |
| 18 | 39.5 | Are the all-time figures and total cards exported? | No, only the 12 months | The story asks for the months; say if funders should get totals |
| 19 | 40.1 | What is the gym's "first record"? | The month the gym was created; imported memberships that expired before it show "no data" | Older rows are not a full history |
| 20 | 40.1 | A member with two expiries in one month | Judged once, on the latest | One member counts once a month |
| 21 | 40.1 | Does GymOS Support see Insights? | No | It sees no gym-health cards either |
| 22 | 40.1 | The month still running | Always marked provisional | More expiries can still come |
| 23 | 40.1 | A lost member who came back later | Stays in that month's count, marked "Came back" | So nobody phones a current member |
| 24 | 40.1 | A renewal recorded late but backdated to the old expiry | Counts as renewed | It follows the start date; say if the recording date should decide |
| 25 | 40.2 | "A membership that started 14 days ago": each renewal would hide an absent member for 14 days | Count from the start of the unbroken run of memberships | The list exists to catch these members before they leave |
| 26 | 40.2 | Two check-ins on one day for a guest | Count as one visit | A visit is a day, as elsewhere |
| 27 | 40.2 | Where do never-visited members sort? | By how long since the membership started, among the others | "Longest absent first" |
| 28 | 40.3 | The Overview card's big figure leaves guest sessions out (they are its second line); Insights splits revenue with sessions included | Insights net = the card's figure plus its guest sessions line, and the page says so | The story asks for a sessions split; the card stays unchanged |
| 29 | 40.3 | What is compared with last month? | The net (after refunds), over the same days | It is the figure the card shows |
| 30 | 40.3 | A gym with no payment at all has no currency to name | XAF | What the card shows today |
| 31 | 40.3 | Today is only partly over | Last month is cut at the same time of day | Otherwise every morning shows a false drop |
| 32 | 40.3 | Where does revenue sit on Insights? | At the top | It answers "is the business growing?" |
| 33 | 40.4 | Do desk (staff) entries count in busy hours? Their time is when staff recorded the entry | Yes, and the page says so | Every row has a real recorded time; nobody types one |
| 34 | 40.4 | The week the gym was created is only partly covered | Replaced by decision 36 | Review showed it made averages read low |
| 35 | 40.4 | Visits of a member since deactivated | Counted | They happened |
| 36 | 40.4 | From when are busy-hour averages counted? | From the first full week (Monday) after the first check-in, not from the day the gym signed up | Empty or half weeks would make averages read low |
| 37 | 41.1 | Should a page opened directly count as a view? | Yes, once, cleaned like the others | Otherwise entry pages are badly undercounted |
| 38 | 41.1 | Before any key is set in PostHog | Turn on "Discard client IP data" (runbook step 1) | The privacy text and store answers assume it |
| 39 | 41.2 | DONE (owner, 2026-12-23): an existing bug lost a queued offline check-in if the network dropped while it synced | Fixed: a queued scan is removed only when the database answers with a refusal; it is also retried when the app returns to the foreground | It predates this work and changes check-in behaviour |
| 40 | 41.2 | APPROVED (owner, 2026-12-23): two new entries in `scripts/claim-inventory.exempt.json` | Added: analytics reads the gym id and role from the session only to label or withhold events | No access decision uses them |
| 41 | 41.3 | When does the per-person identifier start being sent? | It ships switched off in the database; you turn it on after the privacy policy and store forms match | Lets one release go out without sending it before the declarations do |
| 42 | 40.2 | A member whose membership is in its grace period was on neither list | Counted in "Stopped coming" | That is when a call matters most |
| 43 | 40.2 | A gym that only just started recording check-ins | Nobody is absent from before the gym's first check-in | Otherwise every member reads as "stopped coming" |
| 44 | 40.4 | The grid reads day and hour in the gym's current timezone, the lists use the stored visit day | Kept | They differ only if a gym changes timezone |
| 45 | 39.2 | A failed monthly refresh leaves a just-left-out gym in the charts until the next good run, with only the job-failures table saying so | Kept; the failure is now always recorded | A notice on the page can come later |
| 46 | 41 | No in-app opt-out from analytics | None built; not part of this release unless you ask | Not asked for in the epic |
| 47 | 41.2 | OPEN, for your information: a renewal the member finishes after leaving the screen shows as started with no end | Accepted and written in the runbook | The app only learns the outcome while the screen is open |

## To do at or after release

- 39.1: record the member and staff figures before release; then turn "Leave out of metrics" on for SmartSana gym and record the figures after.
- 41: PostHog project key, region and personal API key (owner).
- 41.4: build the saved views in PostHog (docs/analytics-views.md); nothing is created there yet.
- 39.1: apply migration 0198 before deploying the super-admin app (gym detail breaks otherwise).
- 39.3: apply migrations 0198-0200 before deploying the super-admin app (the old app shows "XAF NaN" on the payments card until the new one is live).
- 39.4: apply 0201 before deploying the super-admin app.
- 39.5: at QA, open an English and a French export in Excel (month column, decimals, separator).

## Final review and checks (2026-12-23)

- Each epic had a four-layer review (blind, edge cases, verification gaps, acceptance). The findings judged real were fixed in commit 39603245.
- Story specs for 40 describe some rules as first built; the rows above are the current rules.
- CI on the final code: static, deno, layout and e2e passed in the full run. Unit and pgTAP were re-run in parts and every check passed, but there is no single fully green run. Run the whole of `scripts/ci-local.sh` again before the push.
- No QA data is seeded: the local database has no gyms or users.

## Found at QA (2026-12-23)

- Platform Metrics is in tabs (Monthly usage, Money and reach, Job failures when there are any), as the owner asked.
- A gym's Trends tab is split into Monthly usage and Money, as the owner asked.
- Platform Metrics exports both CSV and Excel (owner's choice). The French CSV uses `;` and decimal commas, so it needs a French-configured Excel; the Excel file reads correctly anywhere. New dependency: write-excel-file.
- The gym dashboard Insights page is in four tabs, as the owner asked.
- Already on master: with two-step sign-in off for super admins, the whole gym detail page showed "Something went wrong" because the Support data is refused. Now only the Support tab is affected, and it says Support is switched off.
- At the phone check: scan in airplane mode, reconnect on a weak or blocked network, and confirm the visit stays queued and is recorded later.
