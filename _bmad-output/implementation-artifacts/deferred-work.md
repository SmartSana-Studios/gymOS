# Deferred Work

## Deferred from: build of spec-35-7-leaderboard-own-rank-block-rows-and-the-first-open-notice (2026-12-01)

- **The leaderboard Refresh row has no "Updated {time}" half (closes in 38.1 with the other Epic 35 rows).** `useLeaderboard` holds no load time and the hooks may not change in 35.7, so `RefreshRow` is the action alone, as on the calendar and the Streak tab. When the offline banner shows, its own "Updated {time}" line already carries the device copy's time. Adding a load time to the hook is a small follow-up.
- **The row accessibility label is not the epic's example (owner wording call).** The epic says "Rank 4, Chantal N., 11 visits"; `buildItems` builds `4. Chantal N.. 11 visits` (the ranks, tag, label, visits and own lines joined with ". ", so a label that ends in a full stop reads "N.."). `leaderboardView.test.ts` pins the string and may not change in this story, so the screen reads it as is. A "Rank" prefix and a joiner that does not double the full stop are one change in `buildItems` plus its test; the owner decides after the device pass.
- **Profile's first-open notice modal keeps its text back arrow (CLOSED 2026-12-02 by 36-2: `ProfileNoticeModal` uses the shared `BackControl` at the start of a row and the host pads `screen-margin`, 20, so the notice sits at 20 from the edge as on `/leaderboard`; `inset={false}` stays).** `app/(tabs)/profile.tsx` is read only here, so its modal still draws the `←` `Pressable` and `ThemedText` above the redrawn `LeaderboardNotice`, and wraps it in `noticeSafeArea` (16 pt side padding) on top of the notice's own 20 pt margin, so the notice sits at 36 pt from the edge there and at 20 pt on the leaderboard screen. Story 36.2 swaps in `BackControl` and can drop the host padding. **Double inset CLOSED in the Epic 35 review fixes (2026-12-02):** `LeaderboardNotice` takes `inset` (default true) and Profile's host passes `inset={false}` (one added line in `profile.tsx`), so the notice sits at the host's 16 pt there and at 20 on `/leaderboard`; the text back arrow stays for 36.2.
- **Leaderboard device checks (Story 38.1):** both notice buttons visible without scrolling at 360 by 640 (the `[ASSUMPTION]`); the loading rows when switching to Last month (the real tabs now stay drawn and focused, Epic 35 review fix 3); the own row's wash on a pale and a dark gym colour; 200% font (rows grow, labels wrap, tabs stack, numeral capped at 130%); the old pull to refresh on the notice is gone by design; French strings `engage.leaderboard.toggle.name` and `engage.leaderboard.error.title` need a native read.

## Deferred from: build of spec-34-2-branded-launch-splash-app-icon-and-the-resolve-cross-fade (2026-12-01)

- **Offline cold launch with a stored session may land on onboarding, not Home with an offline banner (UX-DR149 is unverified).** Observed in `apps/mobile/src/hooks/use-session.tsx` (read only, not edited): when the gym-status lookup or the member-state lookup returns an error, `runRefresh` returns `null` without committing state, so `isOnboarded` stays at its initial `false` and the root guard's onboarding group is the active one; an exception inside the `getSession().then` chain is caught and sets `session` to `null`. Not confirmed on a device. Owner confirms with airplane mode, force-quit and reopen in Story 38.1; if it does not land on Home, build nothing under Story 34.2 and decide a follow-up story (session, onboarding and auth logic were out of scope). Logged in decisions.md (2026-12-01, Story 34.2).
- **No "session expired" redirect or banner exists (UX-DR99 is unverified).** `grep` finds no `session expired` string and no such redirect anywhere in `apps/mobile/src`; a refresh-token failure ends as a null session, which the guard sends to onboarding with no explanation. Not built; the owner decides whether MA-01 needs the banner after the Story 38.1 device pass.

## Deferred from: code review of spec-31-4-streak-tab-and-progress-move (2026-11-24)

- **A reminder tap (N-08) lands on Home with no at-risk cue.** The at-risk hint and Shield chip moved to the Streak tab; Home keeps only the "n-week streak" or "x of y this week" line, so a member who taps the streak-at-risk reminder has to find the fourth tab. The spec keeps "N-08 still opens Home" (no push deep link). Medium, unverified on a device. Options: an at-risk variant of the Home line, or an N-08 deep link to `/streak`. Where: `apps/mobile/src/components/HomeStreakLine.tsx`, `lib/homeStreakLine.ts`.
- **A gym with the engagement area dark still runs the calendar, leaderboard and a second engagement read on every Streak focus.** Only the engagement read is needed to turn the gate on; `useCalendar` adds `getMyEngagement` and `getMyFirstVisitDay`, so a session makes three engagement reads, not two. Low, two cheap RPCs per focus. Fix: start the calendar and board loads once the gate is `on` (an `enabled` input on `useCalendar`). Where: `apps/mobile/src/app/(tabs)/streak/index.tsx`, `hooks/use-calendar.ts`.

## Deferred from: build of spec-30-7-milestones-and-celebration (2026-11-23)

- **The epoch guard still protects `week` facts only, so a milestone's `silent` flag can disagree with a moved epoch.** A milestone is silent when its Nth distinct visit day is before `release_week_start`, decided once at award time. `private.engagement_epoch_guard` (0185) freezes the epoch once a WEEK fact exists, and an existing pgTAP test pins that; it does not look at milestone facts. An operator who moves the epoch after members have opened the app (so milestone facts exist but no week fact yet, e.g. every member still inside the first week) would leave those facts with the old epoch's silent decision. Rule for the operator, recorded in decisions.md: set the epoch once and do not move it after members have opened the app. Extending the guard to `kind in ('week', 'milestone')` is one line plus an edited 30.2 test; not done here because the spec freezes that test.
- **A suspended gym keeps a shown-but-unacknowledged milestone retrying on every Home load.** `acknowledgeMilestone` maps a suspended gym to `gym_suspended`, which the shown-store treats as "retry later" (the member is routed away from Home while suspended, so in practice the retry runs after reactivation). Nothing is lost; noted so a future change does not mark it settled.

## Deferred from: code review of spec-29-4-coach-picker-for-owner-supervisor-and-manager (2026-11-21)

- **`coach_picker_indexes.test.sql` explains hand-copied SQL, not the shipped function bodies.** The `classes_sql` and `members_plan` strings re-type the two list queries with literals; nothing ties them to `pg_proc.prosrc`, so dropping `cs.gym_id = v_gym_id` or changing `c.coach_id = p_coach_id` in 0183 keeps the "no sequential scan" assertions green (the 2 s timing check passes at 40 classes). Deferred: performance guard on a bounded fixture, functional gates well covered. Cheap fix: assert the key predicates and the `idx_*` join shape appear in `prosrc` after whitespace normalisation, or run `EXPLAIN` on a SQL-language twin.

## Deferred from: build of spec-29-4-coach-picker-for-owner-supervisor-and-manager (2026-11-20)

- **`list_picker_coaches()` returns deactivated coaches too, with `is_active`.** The spec describes it as active coaches (id and name) but also needs the `inactive` state, and the picker may use only the seven RPCs. Confirmed as built by the code review of 2026-11-21 (decisions.md 29.4); the strict alternative (active only, `unavailable` for a deactivated coach) is one line in `coach/pickerContext.ts` and the migration (docs/decisions.md 29.4).
- **0183's rollback is not executed by any stage** (the same gap as 0182's). It was run once, in a rolled-back transaction, against the local database on 2026-11-20 (apply, roll back, verify block passes). Rehearse it on a snapshot before the production deploy, together with 0180 to 0182.
- **Whether viewing another person's coach view should be logged** is the UX contract's open `[NOTE FOR UX]` on AD-32 (read access to session notes). Not required by FR-247; nothing is audited. Owner to decide.
- **The member photo is returned (`photo_url`) but not shown.** The picker header keeps the initial avatar of the Coach's own view; rendering the stored photo needs a decision on where those photos live and how they are signed.
- **The coach select is read once per layout render.** A coach added in Staff appears in the select after a refresh (`router.refresh()` or a reload), not on a soft navigation inside the Coach Portal; the page itself always reads the list fresh, so a new coach chosen by URL works at once.
- **`nav.coachPortal` is now unused** in both dashboard locales (the Sidebar label is `coach.portal.nav`). Remove it with the next locale clean-up.
- **Owner browser QA (the one at the end of Epic 29):** the select takes focus on `/coach` with nothing chosen, the banner reads as neutral (not an info or warning colour), the Members table with the note-snippet column at narrow widths, the member page on a phone, French copy of Group G. The automated E2E (`coach-picker.spec.ts`) proves structure and data, not looks.

## Deferred from: epic 24 end, full ci-local on epic/24 (2026-11-10)

- **Make `ci-local` run the real `pg_prove` too.** `scripts/pgtap-run.sh` is a plain-psql runner with its own TAP counting; PR 122's rls-tests failure showed it can disagree with the parser CI uses (it now rejects unnumbered `ok` lines, but other parser differences may exist). The pg_prove image is on this machine (`public.ecr.aws/supabase/pg_prove:3.36`) and works through a throwaway container with `docker cp` (never a bind mount); a `--pgprove` option or an extra stage would close the gap for good. Also: epic stories merge into `epic/N` without GitHub Actions, so CI only meets the code at epic end; consider a manual `gh workflow run` on a story PR for any story that adds pgTAP files.
- **Run `pgtap` and `e2e` one after the other in `scripts/ci-local.sh`.** They run in parallel today and share one local database and one CPU; `support-assignments-race.test.sh` (lock-wait timing assertions) failed in the full run and passed alone, the same pgtap-fails-in-the-full-run pattern seen on 24-12, 24-13 and here (24-11 already serialised the three unit suites for the same reason). A fix costs the e2e wall-clock (about 3 minutes) and removes a recurring false failure. Not changed here.
- ~~**Production release gate for Epic 24 is entirely open**~~ **Closed 2026-11-10/11 (Epic 24 retro): migrations 0160-0167 applied in order, `page-media-purge` deployed with its Vault secrets, reader password set, `net` exposure accepted, `CNAME *` added, G6 signed off without staging; see `docs/decisions.md` 2026-11-10 and 2026-11-11 entries and `docs/runbooks/deploy-epic-24.md`. Original text:** (nothing applied; decisions.md 24.10, 24.11 and 24.12 list it): fresh R2 backup, migrations 0160 to 0167 in order with `scripts/deploy-migration.sh` (dashboard code reads `default_language`, `taken_down_reason` and `appeal` through a strict schema, so the migrations belong BEFORE the app code), the `page-media-purge` function with `PAGE_MEDIA_PURGE_SECRET` and the two Vault secrets, `PUBLIC_SITE_REPORT_KEY` and the `PUBLIC_SITE_*` reader variables on the landing project, the `public_site_reader` password and connection limit, the `net._http_response` check, then `CNAME *` last.

## Deferred from: build of spec-24-13-landing-template-redesign (2026-11-10)

- ~~A second, dark template.~~ **Done 2026-11-10 (owner asked):** Volt, with the dark-aware `accent` color; see docs/decisions.md 24.13. Remaining for it: an LCP and load run, and a look at real pale and busy gym photos behind the gradient.
- **The LCP and load numbers in the 24.12 gate table are for the old template.** [Partly done 2026-11-11: LCP on the live pilot page (Volt, EN, no gallery) is p75 1,164 ms, `docs/decisions.md` "LCP measured on the live pilot page"; Classic measured locally the same day, p75 3,488 ms on the kit fixture (147 KB banner), over the 3 s assumption, unchanged by the redesign; the gallery-contention explanation does not hold and the cause of the late paint is not identified; still open: Classic on production, the paint-delay investigation, French, and the load run.] The new hero image is still the LCP element (`fetchpriority=high`); re-run `scripts/landing-gate/run-local.sh lcp` and update the decisions.md gate table before the gate is signed.
- ~~Services lines that start with a dash show it twice.~~ **Closed 2026-11-10 (owner asked to manage it):** `cleanServicesText` in `@gymos/types` drops one leading bullet marker per Services line on save (editor field and server), never in the template (conformance requires lines as entered). Rows saved before the change keep their dashes until the gym saves and republishes; no data migration (no page is public yet).
- **Hero legibility on a very light photo** is by the gradient only (about 72% to 93% dark). Checked with a busy dashboard screenshot and gradient stand-ins, not with real pale gym photos. Owner to look at real photos.
- **Template thumbnails in the editor** (EXPERIENCE.md "Selection") do not exist yet; only matters once there are two templates.

## Deferred from: closing story 24-2 as code-done (2026-11-10)

Owner-held ops items. The product owner chose to close 24-2 on its code half, so none of these block epic 24. Runbook: `docs/runbooks/wildcard-dns-rollback.md`. Live state on 2026-11-10: wildcard certificate serves at `www.` (LE YR2, issued 2026-11-08, expires 2027-02-06); `NS _acme-challenge -> ns1/ns2.vercel-dns.com` present at A2; no `CNAME *` yet.

- **AutoSSL has not been tested against the `_acme-challenge` delegation for names that point at A2.** The owner's cPanel has no SSL/TLS Status page, and A2's first reply (2026-11-08) was boilerplate about HTTP validation. Ask A2 for a per-domain AutoSSL result for `mail.`, `cpanel.` and `webmail.`, to show whether DNS validation still works there. Evidence so far: `mail.gymosapps.com` still serves the A2 certificate (LE YR1, expires 2026-12-31), and `_cpanel-dcv-test-record` already rotated, so AutoSSL is writing to the zone. Severity: medium (a failed renewal breaks mail TLS from 2026-12-31).
- **Test mail in and out after the delegation** has not been done.
- **`CNAME *` is held.** 24.10 (public route and launch template) has shipped, so the original reason to hold is gone, but the wildcard goes live for every label (reserved labels are gated by the proxy and CI, not by DNS). Owner decides when. The code side is ready.
- **Record Vercel's "DNS Change Recommended" advisory text** in `docs/decisions.md` once the owner sees it (not yet seen).
- **Dated checks:** re-check all certificates from about 2026-12-01 (apex, `owner.`, `portal.` and `mail.` expire 2026-12-31); first wildcard renewal about 2027-01-07 (60 days after issue), which also proves renewal through the delegation (the 24.1 spike could not).
- **Zone export drift is expected, not a bug:** `_cpanel-dcv-test-record` TXT value changes with each AutoSSL run, so `docs/dns/gymosapps.com.zone` is a point-in-time copy (refines the existing zone-export-vs-live-DNS entry below).

## Deferred from: build of spec-24-2-wildcard-delegation-and-reserved-label-ci-check (2026-11-08)

- **Super-admin client-side Sentry `environment` probably always resolves to `dev`.** Unlike the dashboard, `apps/super-admin/next.config.ts` does not inline `NEXT_PUBLIC_ANALYTICS_ENV`, so browser-side code that resolves the environment sees no `APP_ENV`/`VERCEL_ENV` (neither is `NEXT_PUBLIC_`-prefixed). Not changed in 24.2 (the pass only moved the reads behind `lib/app-env.ts`, behavior identical). Fix is to add the same `NEXT_PUBLIC_ANALYTICS_ENV: resolveAnalyticsEnvironment()` line to super-admin's `next.config.ts` and have the client config read it.

- source_spec: `_bmad-output/implementation-artifacts/spec-24-2-wildcard-delegation-and-reserved-label-ci-check.md`
  summary: The reserved-label gate checks the committed zone export, so a record added in cPanel without updating `docs/dns/gymosapps.com.zone` bypasses it.
  evidence: CI is offline by design and compares the repo file, not live DNS. Settle it with an optional scheduled or manual `dig` comparison of every export record against the live zone (the rollback runbook only has the manual version). Unverified severity: medium (a new zone label such as `shop` would let a gym claim a name that resolves to something else).

## Deferred from: code review of spec-18-1-registration-fee-setting-member-state-first-subscription-gate (2026-10-07)

- **A fee above 0 blocks Add Member and CSV import until 18.2-18.5 land, and awaiting members have no release path.** `enforce_registration_fee_settled` rejects the first subscription of every awaiting member, so `provisionMemberRow` (`insertMember` then `insertSubscription`, then `deleteMemberForCleanup`) and the CSV import fail for any gym that saves a fee, with an unmapped `registration_fee_not_settled` error. Lowering the fee to 0 does not settle members already created. No test runs `provisionMemberRow`/`createMember`/import against a fee > 0 gym. Marked medium, unverified end to end. Settled by 18.5 (two-step creation, import exemption, `registration_fee_due` mapping) and 18.2 (settle/waive); 18.5's tests must cover `provisionMemberRow` and the import with fee > 0. Epic 18 is held from master until all stories are tested, so no live gym can set a fee in the meantime.

## Deferred from: dev-story of story-17-5-coach-portal-overview (2026-09-10)

- **Needs Follow-Up cannot tell a new assignment from a neglected one.** A Coach has no read on `coach_assignments.started_at` (`0039`, manager/owner only), so a member assigned today shows "No note yet" at once, beside members who have been neglected for weeks. Telling them apart needs either a coach read of the assignment start or a grace period, which is a product decision.
- **The member widgets and My Members At A Glance count different sets.** Needs Follow-Up and Recent Progress read `members`, while `listAssignedMembers()` reads `subscriptions_current`, which drops assignees with no subscription row. Such a member can appear in Needs Follow-Up without being in the At-A-Glance total, and the Overview's no-assignments layout, which is decided from `listAssignedMembers()`, inherits the same gap. Same root as the 17.3 review item below.
- **A non-coach opening `/coach/overview` by URL sees gym-wide figures.** An owner, supervisor or manager gets Needs Follow-Up built from every coach's notes (`manager_or_owner_read_own_session_notes`) and an empty Recent Progress; on a gym of more than 1000 members the `members` read truncates. No route guard on `/coach/*`, by the product owner's 2026-09-10 decision.
- **A client-supplied `logged_at` in the future counts as today.** Offline progress entries carry the device's timestamp (`0066`), so a device with a fast clock can keep an entry looking fresh in Recent Progress until its date passes.
- **A demoted Coach keeps two of the four widgets for up to an hour.** `coach_read_assigned_members` and `coach_read_own_session_notes` gate on the `app_role` claim (`0040`, `0041`), while `coach_read_assigned_progress_entries` gates on the live role (`0067`). A Coach demoted mid-session keeps At A Glance and Needs Follow-Up until the JWT expires but loses Recent Progress at once. Pre-existing AD-3 gap; not retrofitted here.

## Deferred from: dev-story of story-17-4-coach-portal-my-classes-session-roster (2026-09-10)

- **AD-21's empty-state copy names only the manager.** `coachPortal.classes.emptyNoClasses` ships the epic's verbatim text, "Your manager schedules classes and assigns a coach". Class creation is Manager, Supervisor or Owner (`0093`), and AD-14's equivalent copy was amended in Story 9.4 to name all three. Which wording ships is a product copy decision, not a dev-story side effect.
- **`list_bookable_class_sessions()` and `list_my_class_bookings()` (`0078`) are `SECURITY DEFINER` reads with no suspension guard.** A member of a suspended gym can still list sessions, booked counts and their own bookings directly over PostgREST, since `tenant_active_gate` does nothing inside a DEFINER function. Story 17.4's two new read functions do carry the guard. This is the same class as the already-deferred `get_workout_plan_viewer_context()` item (11.9 review). Found while writing 0096, not measured on a suspended gym.
- **`list_my_classes()` has a theoretical `max_rows` ceiling.** `supabase/config.toml`'s `max_rows = 1000` also caps a set-returning RPC response, silently. The function returns one row per (class, session from today), The materializer creates one session per matching day over its four-week window, so a daily class contributes about 29 rows and a three-times-weekly class about 12. A Coach would need roughly 35 daily classes, or 80 thrice-weekly ones, to be truncated. No pagination was added.
- **Finished one-off classes accumulate in My Classes.** Classes have no delete or archive path (`0057`), so a past one-off class stays listed with "No upcoming session" indefinitely. This matches the admin Classes page.

## Deferred from: code review of story-17-2-staff-overview-gym-health-cards (2026-09-10)

- **"At risk" counts every expired member permanently, so it only grows and is red for almost every real gym.** The Overview's At-risk card, and `/subscriptions?status=at_risk`, count `subscriptions_current` rows in `grace_period` or `expired` for non-deactivated members, as AC #5 and EXPERIENCE.md AD-02 V2 specify. `expired` is terminal: `0021`'s lifecycle job moves rows into it and never out, and no job deactivates members (only staff do, `0063`/`0090`). A member who renews leaves the count; one who never returns stays until staff deactivate them. A gym that has run for a few months without deactivating lapsed members sees a large, red, ever-growing figure, which defeats the "a healthy gym must not see a red number" intent. Likely fix: count `expired` only when `expiry_date` is within a recent window (N days), inside the shared `SUBSCRIPTION_STATUS_GROUPS.at_risk` predicate so the card and page still agree. That changes the "Active + At risk covers every member" rule in `decisions.md` (2026-09-10, gym-health cards). Deferred because N is a product number best chosen from a real gym's data, and production has no customers yet; decided by Claude on smartsana's delegation. [apps/dashboard/services/subscriptions.ts:287-290]
- **Pay-per-session subscriptions have no lifecycle, so "Active members" counts every pay-per-session member permanently.** A pay-per-session subscription has `expiry_date = null` (`0018`'s trigger), all three of `0021`'s status updates require `expiry_date is not null`, and there is no session-credit column. Its status is `active` from creation until the member is deactivated, so a one-off drop-in from two years ago still counts in the Overview's "Active members" and lists under `/subscriptions?status=active_or_expiring` (and `?status=active`). This fits AC #4's "members who can actually train", since they can still check in, but it inflates the figure. Deferred because the real gap is the missing lifecycle (e.g. lapse after N days with no check-in or payment), which belongs in a subscription-lifecycle change, not a filter that would drop these members from both Active and At risk; decided by Claude on smartsana's delegation. [supabase/migrations/0021_subscription_lifecycle_cron.sql; apps/dashboard/services/subscriptions.ts:287-290]

## Deferred from: dev-story of story-17-2-staff-overview-gym-health-cards (2026-09-10)

- **`/members?status=` can match a member by a subscription row that is no longer their current one.** `listMembers()` filters with `subscriptions!inner(...)` plus `.eq("subscriptions.status", s)` and `.limit(1, { referencedTable })`. PostgREST applies the embedded filter before the embedded limit, so a member matches if ANY of their subscription rows has that status. `members.ts`'s own comment says a member has at most one subscription row, but `confirm_renewal()` (`0093`) inserts a new row and leaves the old one, and the nightly job (`0021`) moves old rows on through `grace_period` to `expired`. A just-renewed member can therefore appear under `/members?status=grace_period`. Found by reading the code during Story 17.2's creation, not measured: the local database had no member with more than one subscription row. Story 17.2 routes its status cards to `/subscriptions`, which reads `subscriptions_current` (latest row per member), instead of fixing this. [apps/dashboard/services/members.ts `listMembers`]

## Deferred from: code review of story-17-3-coach-portal-sub-navigation-landing (2026-09-10)

- **The Coach's At-A-Glance total and the Portal member list both skip assigned members who have no subscription row.** `listAssignedMembers()` reads `subscriptions_current`. That view (`0037`) selects from `subscriptions` inner-joined to `members`, so an assigned member with no subscription is missing from `/coach/overview`'s total and from `/coach`'s list. A Coach whose assignees all lack one sees "No members have been assigned to you yet", which is false. Pre-existing on `/coach` since Story 5.2; 17.3's widget reuses the same call per its AC #10. Counting assignments from `coach_assignments` would fix both surfaces together. [apps/dashboard/services/coaches.ts:239]
- **The sidebar's active item is shown by classes only, with no `aria-current="page"`.** Story 17.3 rewrote how the active item is chosen (`resolveActiveHref`) but not how it is exposed, so assistive tech still gets no current-page signal from the sidebar. The new Portal sub-nav does set it. Pre-existing; AC #7 already notes `Sidebar.tsx` omits it. [apps/dashboard/components/shared/Sidebar.tsx:131]

## Deferred from: dev-story of story-17-3-coach-portal-sub-navigation-landing (2026-09-10)

- **AD-15's member-detail breadcrumb (`← Coach Portal / [Member Name]`) is not built.** EXPERIENCE.md's AD-15 mockup gives `/coach/[memberId]` a breadcrumb in place of a plain heading, and that page had no back affordance at all before this story. Story 17.3 renders the shared `coach/layout.tsx` heading and sub-nav there instead, with the lit My Members item as the way back to the list. The breadcrumb needs the member's name up in the layout (or a per-page heading slot), which is its own change. [apps/dashboard/app/(dashboard)/coach/layout.tsx; apps/dashboard/app/(dashboard)/coach/[memberId]/page.tsx]
- **Two French names for the Coach Portal, now one click apart.** `nav.coachPortal` is "Espace Coach" (the sidebar item) while `coachPortal.title` is "Portail Coach" (the heading this story moved into the Portal layout). Left as shipped: which name wins is a product copy decision, not a dev-story side effect. [apps/dashboard/locales/fr.json]

## Deferred from: dev-story of story-17-1-staff-overview-operational-cards-live-tables (2026-09-10)

Two deliberate, reasoned deviations from the epic's literal Story 17.1 wording, recorded here per the story's AC #8 and AC #13 rather than left implicit in the code.

- **"Revenue this month" links to plain `/payments`, not "filtered to the current month".** `payments/page.tsx` takes no `searchParams` at all and renders only the pending-verification queue; AD-09's "All Payments" ledger is Scope-Note-excluded (Story 4.3), so there is no ledger of verified payments for a month filter to act on. Inventing a `?month=` param would be a dead query string. A real month filter needs that ledger first, which is its own story. Plain `/payments` still satisfies FR-143 ("Every card links through to the full page for its metric"). [apps/dashboard/app/(dashboard)/page.tsx; apps/dashboard/app/(dashboard)/payments/page.tsx]
- **The Overview skeleton is the `<Suspense fallback>` inside `page.tsx`, not a `loading.tsx`** (the epic AC says "`<Suspense>` + `loading.tsx`"). `app/(dashboard)/loading.tsx` would sit at the route-group ROOT, so its boundary would also cover every child route with no `loading.tsx` of its own (e.g. `/settings`), flashing an Overview skeleton while navigating somewhere else. Every other route's `loading.tsx` sits at a leaf, where that cannot happen. [apps/dashboard/app/(dashboard)/page.tsx]

## Deferred from: code review of story-15-1-splash-screen-app-icon-fix (2026-09-02)

- Ad-hoc `sharp`-based Node scripts used to produce every rebranded icon/splash asset (`icon.png`, `splash-icon.png`, all three Android adaptive layers, `gymos-mark.png`) were never committed to the repo — the exact crop bounds, upscale factor, and color conversion are not reproducible or auditable from the repo itself; a future brand-mark change would need to reverse-engineer the pipeline from scratch rather than re-run a script. Deferred, not a defect in the shipped assets — matches this project's established one-off-asset-production pattern. [apps/mobile/assets/expo.icon/Assets/gymos-mark.png and sibling regenerated assets]

## Deferred from: code review of story-13-5-e2e-test-automation-baseline (2026-09-01)

- Task 8.2 marked complete despite its own explicit "verify via `supabase test db`, don't assume" instruction not being satisfied — `supabase test db` could not be run due to this devcontainer's documented Docker flakiness (same as Story 11.3), so the "pgTAP count unchanged" claim is inferred from "no migrations touched" rather than actually re-run. Honestly disclosed in Completion Notes and `docs/decisions.md` already; deferred because the blocker is this devcontainer's pre-existing Supabase CLI/Docker flakiness, not something this story or a code patch can fix. [story-13-5's Task 8.2]
- ~~New `e2e-tests` CI job has never executed on a real GitHub Actions runner~~ **Resolved 2026-09-02**: confirmed on `origin/master` push. First real run genuinely failed (`supabase status -o env`'s variable names matched fine; the real bug was `turbo.json`'s `test:e2e` task having no `env` allowlist, so Turborepo's strict env mode stripped the Supabase connection vars before Playwright's `globalSetup` ever saw them) — fixed in the same session, second run green across all 3 jobs. See `docs/deploy-runbook.md` §4 and the 2026-09-02 decisions.md entry. [.github/workflows/ci.yml e2e-tests job; turbo.json test:e2e task]

## Deferred from: code review of story-13-1-shared-exercise-library (2026-08-31)

- No uniqueness enforcement on exercise names — `exercise_library` has no DB-level uniqueness guard, deviating from this codebase's established "descriptive-unique-name convention" (`idx_gyms_name_unique`, `idx_tiers_name_unique`, `idx_plans_gym_name_unique`, all case-insensitive unique indexes). A Coach can insert a duplicate name (exact or case-variant), either re-duplicating another custom entry in their own gym or shadowing an existing platform default, with nothing preventing it. Deferred rather than patched inline: low real-world risk (cosmetic, no security/data-integrity impact), the picker UI where duplicates would actually surface doesn't exist until Story 13.2, and the correct constraint shape is ambiguous given the nullable `gym_id` (Postgres treats each NULL as distinct, so a plain `(gym_id, lower(btrim(name)))` unique index wouldn't catch duplicate platform-default rows against each other — needs a partial index or `coalesce()` expression) — better decided alongside 13.2's actual duplicate-handling UX than guessed at blind here. [supabase/migrations/0079_shared_exercise_library.sql]

## Deferred from: code review of story-11-4-tenant-suspension-enforcement (2026-08-28)

- ~~**HIGH SEVERITY, recommend a dedicated follow-up story before claiming NFR-018 compliance.** SECURITY DEFINER write-RPCs entirely bypass the new `tenant_active_gate` RLS gate — `check_in()` (0034), `book_class_session()`/`cancel_class_booking()` (0058), `mark_class_attendance()` (0068), `renew_subscription()`/`confirm_renewal()`, `assign_coach()`, `add_session_note()`/`edit_session_note()`, `create_class()`/`update_class()`, `create_staff_member()`/`update_staff_role()`/`deactivate_staff_member()`, `complete_flagged_payment()`, `initiate_member_payment()`, and others are all `security definer`, write directly to gated tables, and never call `private.current_gym_status()`. Since no table in this schema has `FORCE ROW LEVEL SECURITY` set, RLS (including this migration's new RESTRICTIVE policy) does not apply inside any of them — a suspended gym's member can still check in, book a class, etc. via these RPCs exactly as if the gym were active, so AC #1 ("denied at the RLS/auth-hook layer... not only hidden by the UI") is not actually achieved for most write paths, only for the direct-table reads/writes the two apps happen to make.~~ **Resolved 2026-09-09 by Story 11.8** (`0090_suspension_enforcement_in_rpcs.sql`). 18 functions gated with `if private.current_gym_status() is distinct from 'active' then raise`, inserted after each one's existing role/`private.gym_id()` checks and before any write; 19 recovery/webhook/cron/auth paths deliberately excluded, each with a per-entry reason, because gating one of those makes a suspended gym permanently unrecoverable (`FORCE ROW LEVEL SECURITY` was rejected for exactly that reason — see `docs/decisions.md` 2026-09-09). Two corrections to this item's own text found during the fix: the gate covers **18** tables, not 17 (`0084_notification_history.sql:54` added `public.notifications`), and `complete_flagged_payment()` — named above as needing a gate — must **not** be gated: it is a `service_role` webhook that resolves its gym from the payment row rather than a caller claim, so a member's payment landing after suspension must still reconcile. Proven denied over real PostgREST with an unrefreshed member JWT (`HTTP 400`, nothing written), and reversible on the next call after reinstatement. Coverage: `tenant_suspension_enforcement.test.sql` 32 → 64 assertions, plus `suspension_rpc_coverage.test.sql` (4) as the anti-rot guardrail.
- `PayNowButton`'s payment-confirmation poll can never succeed for a real Owner session — `fetchSaasBillingPaymentStatus()` reads `saas_billing_payments` as the browser `authenticated` client, but that table's only RLS policy is `super_admin_read_saas_billing_payments` (0069); the poll always resolves `null`, `paymentPhase` never leaves pending, and `onPaymentConfirmed()`/`router.refresh()` never auto-fires. Pre-existing since Story 11.3 (already logged there), but this story reuses the same component unchanged as the sole way back into the app from the new `OwnerSuspendedScreen`, directly undermining this story's own AC #2 ("access is restored the instant payment succeeds") on the screen it ships — recommend prioritizing the fix (an Owner-scoped SELECT policy on `saas_billing_payments`) ahead of most other 11.x deferred items. [apps/dashboard/lib/realtime/paymentStatus.ts:75-87]
- ~~`tenant_active_gate` is a hand-curated static list of 17 tables with no automated guardrail catching a future gym-scoped table left ungated — recommend a pgTAP meta-test that introspects `information_schema`/`pg_policies` for every `gym_id`-bearing table and asserts it either carries `tenant_active_gate` or is on a documented exclusion list. [supabase/migrations/0073_tenant_suspension_enforcement.sql:117-217] **Partially addressed 2026-09-09 by Story 11.8**, and deliberately left open. `suspension_rpc_coverage.test.sql` now derives the gated-table list from `pg_policies` instead of hard-coding it (which is how the 18th table, `public.notifications`, was found — every prior write-up still said 17), and pins the count at 18 so a table *gaining* the policy is noticed. It does **not** close this item: a future `gym_id`-bearing table created without `tenant_active_gate` leaves the count at 18 and still passes.~~ **Closed 2026-09-09.** The 11.8 code review added exactly that sweep as assertion 5 of `suspension_rpc_coverage.test.sql`: it enumerates every `gym_id`-bearing table in `information_schema` that lacks `tenant_active_gate` and pins the resulting set, so a new ungated table now fails the test by name rather than passing silently. That assertion is what caught the Epic 13 gap Story 11.9 then closed. This sentence described the state before that review landed and no longer holds.
- `NeutralSuspendedScreen` has no polling/refresh — reactivation via any channel other than this session's own Pay Now (Super Admin action, another session's payment) leaves the screen stuck until a manual page reload; accepted as a reasonable recovery path, not spec-required. [apps/dashboard/components/shared/SuspendedGymScreen.tsx:49]
- Mobile suspension state is only re-checked on initial load / `onAuthStateChange`, not while the app is already foregrounded — if the gym is suspended while the app is already open and idle, the tab navigator keeps rendering until the next foreground/auth event. Consistent with this hook's existing recheck cadence for `isOnboarded` elsewhere, not a regression unique to this diff. [apps/mobile/src/hooks/use-session.ts:42-123]

## Deferred from: code review of story-11-1-paymentprovider-routing-context-saas-billing-table (2026-08-27)

- No test coverage for `saasLookupError`/`saasEventLogError` (500-path, non-blocking log-write failure) on the platform branch of `payment-webhook/index.ts` — found while patching a related test-coverage finding to be a pre-existing gap spanning *both* the gym and platform branches (zero 500-path tests exist anywhere in `index.test.ts`), not something newly introduced by this story; deferred rather than patched narrowly. [supabase/functions/payment-webhook/index.ts:417,438]
- `saas_billing_payments.amount`/`provider_fee_amount` have no non-negative constraint — pre-existing scope boundary (this story never inserts `amount`; Stories 11.2/11.3 own the insert path and should set the constraint alongside their own business rules). [supabase/migrations/0069_saas_billing_payments.sql:13,18]
- `payment_webhook_events`' shared `(provider_key, provider_transaction_ref)` idempotency key is not flow-aware — a cross-flow `provider_transaction_ref` collision would silently drop the second flow's audit-log row (payment completion itself is unaffected, since that lookup is against each flow's own separately-unique table); extremely low real-world likelihood given provider-generated global transaction refs. [supabase/migrations/0032_payment_reconciliation_job.sql:33]
- Platform-path completion has no gym-level cross-tenant check comparable to Flow A's, since the platform routing context carries no gym attribution by design — structurally tied to Story 11.6's cross-flow reconciliation scope. [supabase/functions/payment-webhook/index.ts:411-420]
- ~90 lines of near-total structural duplication between the gym and platform branches in `index.ts`'s webhook-receive route — a real maintainability risk (a fix applied to one branch, as already happened once for the cross-tenant check, is easy to silently miss applying to the other) but not a functional bug. [supabase/functions/payment-webhook/index.ts:273-401]
- Gym-lookup RPC errors are conflated with "not found" and silently fall through into the platform-match branch — pre-existing ambiguity not introduced by this story, though new untested logic is now built on top of it. [supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.ts:292-296]

## Deferred from: code review of story-12-3-class-attendance-marking (2026-08-27)

- Subscription-eligibility lookup in `mark_class_attendance()` (`select status, expiry_date from subscriptions where member_id = v_member_id order by created_at desc limit 1`) has no `gym_id` scope and no tiebreaker beyond `created_at` — pre-existing pattern copied verbatim from `check_in()` (0034) and `book_class_session()` (0058), not introduced by this story. [supabase/migrations/0068_class_attendance_marking.sql:94-98]
- `mark_class_attendance()`'s role check (`if not ((auth.jwt() ->> 'app_role') = any(array[...])) then raise`) treats a `NULL` `app_role` claim as passing the check, since PL/pgSQL treats a `NULL` `IF` condition as false and skips the `raise` — identical pre-existing pattern used in every role-gated RPC since 0034/0058, not introduced by this story. [supabase/migrations/0068_class_attendance_marking.sql:70-72]

## Deferred from: code review of story-11-2-saas-subscription-lifecycle-free-test-tier (2026-08-27)

- `insert into tiers (...) on conflict (id) do nothing` doesn't cover the separate `idx_tiers_name_unique` case-insensitive unique index on `tiers(lower(name))` — a re-run against a DB that already has a differently-`id`'d 'Free/Test' row would fail on the name-uniqueness violation instead of no-op'ing; pre-existing pattern, this story follows the exact same `on conflict (id) do nothing` shape already used by the three original tier seeds in `0010_super_admin_gym_provisioning.sql`, not a new gap this story introduces. [supabase/migrations/0071_saas_subscription_lifecycle.sql:126-128]
- `gyms_super_admin_rls.test.sql`'s tier-count assertion is a hard-coded literal (bumped 4 -> 5 for the new Free/Test tier) with nothing tying it to "however many tiers migrations have seeded" — every future tier-seeding migration needs another manual edit here; pre-existing test convention this story correctly maintains, not a new pattern. [supabase/tests/gyms_super_admin_rls.test.sql:71]
- No index added on `gyms.saas_billing_status`/`saas_billing_anchor_date` for the nightly job's three `UPDATE ... WHERE` scans — matches this story's own explicit structural precedent, `run_subscription_lifecycle_job()` in `0021_subscription_lifecycle_cron.sql`, which also adds no index for its analogous columns; fine at current gym-table scale. [supabase/migrations/0071_saas_subscription_lifecycle.sql:185-201]

## Flagged during party-mode discussion before story-12-3's code review, not yet scoped (2026-08-27)

- **Coach has no read-only view of their own class schedule anywhere in the product.** Raised by the user while reviewing Story 12.3 (Class Attendance Marking, which deliberately excludes Coach from marking attendance — a separate, already-settled exclusion, not the gap here). Coach's entire dashboard footprint today is `/coach` (assigned-member list → member detail → session notes/progress tab, Stories 5.x/10.4) — no screen anywhere shows a coach which classes/sessions they're assigned to teach or when. `classes.coach_id` (Story 12.1) already ties a coach to their classes, so the data exists; the read + an RLS policy (`coach_read_own_classes` or similar) would be a small build. No FR in `prd.md`/`epics.md` asks for this — it's new scope, not a missed requirement, and not covered by Epic 13 (Workout Plans, still fully `backlog`). Open question deliberately left unresolved here (per the room's own discussion): *where* this lives in the IA — a third Coach Portal tab (per-member framing) reads wrong for a gym-wide "what's my week" schedule; a dedicated view is a different mental model. Surface this the next time Epic 12 gets a new story (a natural `12.5`) or whenever coach-facing scope is next revisited — not scoped or built tonight.

## Deferred from: code review of story-10-2-progress-data-photo-privacy (2026-08-21)

- Pin-back trigger `protect_progress_photo_immutable_columns()` doesn't pin `id` back, letting a self-update rewrite its own row's primary key — pre-existing pattern, mirrors the same omission in `protect_progress_entry_immutable_columns()` from 0066; self-only impact, no cross-tenant risk. [supabase/migrations/0067_progress_data_photo_privacy.sql:106-121]
- `syncOneProgressEntry()`'s 23505-replay branch can delete the local offline queue record without confirming `entryId` was resolved, when no photo is attached — unchanged from before this diff (the pre-existing code deleted the offline record on any `!error || 23505` with no `entryId` confirmation either); near-unreachable in practice since a 23505 already guarantees the row exists. [apps/mobile/src/services/progress.ts:243-280]
- `self_insert_own_progress_photos`'s `with check` `gym_id` guard has no negative pgTAP coverage proving a spoofed `gym_id` is rejected — same untested-guard convention as `progress_entries`' own `gym_id` check from 0066 (also never tested), not newly introduced by this story. [supabase/migrations/0067_progress_data_photo_privacy.sql:72-81]

## Deferred from: code review of story-9-6-multi-gym-session-switching (2026-08-21)

- `custom_access_token_hook()`'s `exception when others` handler returns the original, unmodified `event` argument [supabase/migrations/0065_multi_gym_session_switching.sql:149-158] — if an exception fires between the initial claims-clearing step (line 102) and the final claims-write-back (line 147), any stale `gym_id`/`app_role` claims present in the raw input `event` would survive uncleared, undermining the function's own "a stale claim can never survive" comment. Confirmed this exact shape (compute into a local `claims` var, write back once at the very end, `when others -> return event`) already existed identically in `0009_auth_hook_gym_claims.sql`'s original version, unchanged by this story — not a new defect. This story does add two more `select` statements into that exposed window (the `active_gym_id` preference lookup), marginally widening exposure, but the underlying design characteristic is pre-existing and out of this story's scope to fix.
- Zero automated regression coverage for the story's single most load-bearing assumption — that `supabase.auth.refreshSession()` re-invokes `custom_access_token_hook()` with fresh claims [apps/dashboard/services/session.switchActiveGym.test.ts mocks `refreshSession()`; `supabase/tests/multi_gym_session_switching.test.sql` calls the hook directly, never through an actual refresh]. Verified once via a throwaway, not-checked-in Node script (Dev Agent Record) but nothing in CI exercises the real refresh→reclaim path end-to-end — a future Supabase/GoTrue behavior change would silently break gym switching with no test failure to catch it. User decision: no existing precedent in this codebase for testing against a live local Supabase/GoTrue auth flow; building that infra is a bigger investment than this one finding warrants right now. Accepted as a known, documented risk.

## Made outside story scope: action-menu trigger styling, sidebar sticky-position fix, password-reset double-submit fix (2026-08-21)

- **User-requested UX change to the just-shipped action-menu trigger, not tied to any tracked AC:** `spec-action-button-dropdown-consolidation.md`'s icon-only `variant="ghost" size="icon"` `MoreVertical` trigger (with an `aria-label`/`title` for discoverability) was found insufficiently discoverable during manual QA — user feedback: "just : is not enough... make it a full button." Changed to `variant="outline" size="sm"` with visible text content (`t("<page>.actions.button")`, literal string `"Action :"` in both `en.json`/`fr.json`) followed by the same `MoreVertical` icon, across all 4 files (`MembersPageClient.tsx`, `StaffPageClient.tsx`, `PaymentsPageClient.tsx`, `PlansPageClient.tsx`). `aria-label` retained unchanged (still the per-row `"Actions for {{name}}"` string) for screen-reader context beyond the now-generic visible text; the redundant `title` tooltip was dropped since the label is now always visible. New i18n keys: `members.actions.button`/`staff.actions.button` (nested, matching those namespaces' existing `actions` object) and `payments.actionsButton`/`plans.actionsButton` (flat, matching those namespaces' shape) — same nesting-convention split already established for the `menu`/`actionsMenu` aria-label keys in the original spec.

- **Real bug found during the same manual QA session, unrelated to the dropdown work: `DashboardChrome`'s sidebar scrolled away with page content instead of staying pinned.** `Sidebar.tsx`'s `<aside>` had no bounded height or position (`"hidden shrink-0 md:block md:w-16 lg:w-60"`), so as a flex item inside `DashboardChrome`'s `min-h-screen` row it stretched to match the main content column's full height (default flex `align-items: stretch`) rather than staying capped to the viewport — `SidebarContent`'s own internal `overflow-y-auto` on its `<nav>` had no effect since the parent `<aside>` was never height-constrained in the first place. Fixed: `<aside className="sticky top-0 hidden h-screen shrink-0 md:block md:w-16 lg:w-60">` — `h-screen` caps it to the viewport (beating the stretch), `sticky top-0` pins it as the page scrolls.

- **Real, reproducible bug found during the same session: the forced first-login "must change password" flow (Story 1.11 AC #5) could present itself twice in a row, the second attempt always failing with GoTrue's own "New password should be different from the old password."** Root cause confirmed by inspecting `apps/dashboard/components/update-password-form.tsx` and the live DB state (the affected test account's `users.must_change_password` was already correctly `false`, proving the first submission *had* succeeded): `handleForgotPassword`'s `finally { setIsLoading(false) }` ran immediately after firing `router.push("/")` — which only starts a client-side navigation, it doesn't wait for it — re-enabling the still-mounted form's submit button (and leaving the password `<Input>` enabled) for however long the `(dashboard)` layout's redirect check took. A user who didn't perceive an instant page change would resubmit the same password into the still-live form, which GoTrue then correctly rejected as identical to the password it had just accepted moments earlier. **Fix:** removed the `finally` block; `isLoading` (and now also the `<Input>`, via a new `disabled={isLoading}`) is only reset on the error/early-return paths that keep the user on this page — never on the success path, so the form stays fully disabled through the entire redirect transition and a resubmission is no longer possible.

- **Clarification, not a bug, recorded for future reference:** user asked whether the member-invite "share via WhatsApp" manual modal (`InviteMemberModal`, Story 2.10) being visible meant invites weren't being sent through the automated Evolution API provider. Confirmed working as designed (AD-12): `handleSendInvite` always attempts the automated send first; the manual modal is the deliberate fallback for a `sent: false` result, not a leftover manual-only path. In this local sandbox specifically, `messaging_provider_config.instance_id` is `null` (no Evolution API instance configured for local dev — normally set via the Super Admin `/messaging` page), so every automated attempt fails immediately and the fallback fires every time; this is expected in this environment and does not indicate a broken pipeline in a real deployment with a configured, paired instance.

## Deferred from: code review of spec-action-button-dropdown-consolidation (2026-08-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-action-button-dropdown-consolidation.md`
  summary: Plans page has no role-gating on the Edit/Delete actions (now `DropdownMenuItem`s) — any authenticated dashboard session that can reach `/plans` can edit or delete plans, unlike Members/Staff/Payments which all gate their destructive actions behind a role check.
  evidence: Confirmed by reading `apps/dashboard/app/(dashboard)/plans/components/PlansPageClient.tsx` before and after this diff — neither version wraps Edit/Delete in any `canManage`-equivalent conditional, and no role prop is even threaded into the component. Pre-existing gap, not introduced by the dropdown-consolidation change; surfaced incidentally because every sibling page touched in the same diff does enforce a role check.
- source_spec: `_bmad-output/implementation-artifacts/spec-action-button-dropdown-consolidation.md`
  summary: No automated test coverage exists for the rewired action handlers beyond the pre-existing Invite suite — Members' Edit/Deactivate/View, Payments' Verify/Flag, Plans' Edit/Delete, and Staff's Edit/Deactivate all moved from `Button onClick` to `DropdownMenuItem onClick` with no new test asserting each still invokes its correct handler/opens its correct modal.
  evidence: Only `MembersPageClient.sendInvite.test.tsx` (pre-existing, updated for the new dropdown structure) covers any of the 4 files' action wiring. Deferred rather than fixed in this story: matches this codebase's established, repeatedly user-confirmed convention (numerous prior entries in this file) of relying on manual browser QA for dashboard UI wiring absent a broader test-infrastructure decision; also, RTL/JSDOM cannot enforce real CSS `pointer-events`, so this specific review pass's severe finding (see the pass-2 Spec Change Log entry) would not have been caught by more tests of this kind anyway — a live-browser check remains the load-bearing verification for this class of bug.

## Deferred from: code review (pass 3) of spec-action-button-dropdown-consolidation (2026-08-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-action-button-dropdown-consolidation.md`
  summary: Staff's "Resend password" `DropdownMenuItem` has no role-ceiling gate (`ACTIONABLE_TARGET_ROLES`), unlike the adjacent Edit/Deactivate items in the same menu — it's visible and clickable for every non-deactivated row regardless of whether the caller is actually permitted to act on that target's role.
  evidence: Confirmed by reading `StaffPageClient.tsx` before and after this diff — the original `Resend` button had the identical, unconditional `disabled={resendingId !== null}` gate with no role check, so this predates the dropdown-consolidation change. Surfaced incidentally because converting Edit/Deactivate into permission-aware menu items alongside an ungated Resend item makes the asymmetry more visible than it was as three separate buttons.
- source_spec: `_bmad-output/implementation-artifacts/spec-action-button-dropdown-consolidation.md`
  summary: A confirmation/error toast triggered by a `DropdownMenuItem` action (e.g. Members' Invite) can render while still `aria-hidden="true"`, because Radix's modal `DropdownMenu` marks the rest of the page hidden from assistive tech while open and doesn't finish un-hiding it until strictly after the menu closes — a screen reader may not announce the toast at the moment it first appears.
  evidence: Directly observed while updating `MembersPageClient.sendInvite.test.tsx` — `findByRole("status")` (default, AT-visible-only query) intermittently failed to find the toast immediately after a menu-item click, requiring `{ hidden: true }` to locate it. Transient (self-corrects once the menu's `aria-hidden` cleanup completes) and inherent to "action inside a modal Radix menu triggers a toast" as a pattern, not specific to broken code in this diff; a real fix would mean restructuring toast rendering/timing, out of scope for a button-consolidation task.

## Deferred from: manual-test setup for story-9-4-multi-gym-staff-binding-rules (2026-08-20)

- ~~**HIGH SEVERITY — likely-identical phone-format bug in `findOrCreateUserByPhone()` (Story 2.3, `apps/dashboard/services/members.ts:369-417`), the member-side "does this phone already have a platform account" lookup `create_staff_member()`'s own equivalent (Story 9.4) was explicitly modeled on.** GoTrue stores `auth.users.phone`/`public.users.phone` in E.164 digits **without** the leading `+` (confirmed empirically against this project's local Supabase instance: `createUser({ phone: "+237..." })` persists as `"237..."`), but every Zod `e164Phone` schema in this codebase (`packages/types/src/schemas/*.ts`) requires the leading `+` on user-facing input, and `findOrCreateUserByPhone()`'s own lookup (`admin.from("users").select("id").eq("phone", phone)`) never strips it before comparing. This was caught and fixed in `createStaffMember()`'s own new lookup during Story 9.4's manual-test session (see `docs/decisions.md`'s 2026-08-20 entry) — the identical `.eq("phone", phone)` pattern in `findOrCreateUserByPhone()` was not re-verified or fixed as part of that story (out of its stated scope, and `members.ts` is a different story's already-shipped file), but is very likely to have the same defect: an existing member's phone would never be found, silently falling through to a second `createUser()` call that GoTrue's own (consistently-normalized) uniqueness check would then reject with `phone_exists`, surfacing as `owner_phone_taken` instead of successfully reusing the existing account. Not confirmed by direct reproduction against `findOrCreateUserByPhone()` itself — flagged from code inspection and the sibling bug's confirmed root cause, not an assumption to build further work on without first reproducing it directly. Worth a dedicated, quick verification + fix given the severity (multi-gym member invitation may currently fail for every already-registered phone).~~ **Resolved 2026-09-09 — and it was confirmed by direct reproduction first, as this item asked.** Probed against local Supabase: `createUser({ phone: "+237699000777" })` persisted as `237699000777`, and `select count(*) from public.users where phone = '+237699000777'` returned **0** while the un-prefixed form returned **1**. So the lookup did miss, exactly as suspected. Fixed in `apps/dashboard/services/members.ts` by normalizing with `phone.replace(/^\+/, "")` before comparing, mirroring `staff.ts:200-213`'s Story 9.4 fix. **Both** comparisons needed it, not just the first: the race-recovery re-query inside the `phone_exists` branch carried the same raw `phone`, which is why the self-heal never fired and the raw "already registered" error surfaced. New `members.findOrCreateUserByPhone.test.ts` (5 assertions) pins it, and was verified RED first — 3 of its 5 fail with the fix reverted.

- ~~**HIGH SEVERITY — no gym-staff role other than Owner can log into the dashboard at all.** `create_staff_member()`'s account-provisioning step (`apps/dashboard/services/staff.ts`'s `createStaffMember()`, Story 9.1, unchanged by Stories 9.2-9.4) calls `admin.auth.admin.createUser({ phone, password, phone_confirm: true })` with no `email` field. Confirmed empirically (a throwaway probe against local Supabase, cleaned up after): the resulting `auth.users`/`public.users` row has `email = ''`. The dashboard's one and only login form (`apps/dashboard/components/login-form.tsx`) exclusively calls `supabase.auth.signInWithPassword({ email, password })` — matching `EXPERIENCE.md`'s AD-01 mockup, which specifies "Email address" as the sole login field, not phone — so there is no email string a Supervisor/Manager/Receptionist/Coach could ever type in to succeed; `resendStaffTempPassword()`'s own password-reset flow (Story 9.2) has the identical gap, since it only ever updates the password on an account that already has no email. By contrast, gym **Owner** accounts (created via `apps/super-admin/app/(admin)/gyms/actions.ts`'s `createGym()`, Story 1.5) explicitly set both `email` and `phone` on creation, so Owner login works fine — this gap is specific to every staff role Story 9.1 (Supervisor/Manager/Receptionist/Coach) introduced. Found while setting up manual-test fixtures for Story 9.4 (which needed a Supervisor/Coach session to exercise the new target-role-ceiling fix and the Coach Portal empty-state copy) — not introduced by Story 9.4, and out of its scope to fix (a real product/UX decision: either the login form needs to accept phone as an alternative identifier, or staff creation needs to collect/assign an email, both larger changes than a patch). Flagged for the user/PO before any further staff-role manual testing is attempted, and worth a dedicated story given severity (three already-shipped, already-code-reviewed stories' worth of staff accounts are unreachable via the actual product).~~ **Resolved 2026-09-09 — but the diagnosis in this item was wrong about the severity of the fix.** Probed against local Supabase with an account created exactly the way `createStaffMember()` creates one: `signInWithPassword({ email: "", password })` → `400 validation_failed / missing email or phone`, but **`signInWithPassword({ phone, password })` returned an access_token** — with *and* without the leading `+`, since GoTrue normalizes on write. The staff accounts were never broken and need no email backfill; only the login form could not address them. So this was a front-end identifier change, not the "real product/UX decision... larger changes than a patch" recorded above. `loginSchema` (`packages/types/src/schemas/auth.ts`) now accepts an email **or** an E.164 phone and a new `toPasswordCredentials()` routes to the right GoTrue credential shape; `login-form.tsx`'s field is `#identifier` with `type="text"` (`type="email"` would have had the browser reject a phone before the form ever ran). `EXPERIENCE.md`'s AD-01 mockup and its error copy were updated with V1.5 annotations rather than left contradicting shipped behaviour, and the e2e helper's `#email` locator was updated. Covered by `apps/dashboard/lib/auth.loginIdentifier.test.ts` (20 assertions) and verified end-to-end live: pre-fix shape `{email:"+237…"}` → `invalid_credentials`, post-fix shape `{phone:"+237…"}` → access_token. **The follow-up this item spawned is now closed too.** "Forgot password?" was still email-only, so phone-only staff had no self-service recovery at all. Fixed 2026-09-09 by `0092_staff_phone_password_reset.sql` (a narrow `phone_has_staff_membership()` existence check) plus a two-step forgot-password form: staff reset by one-time code over the same rails member onboarding already uses (`signInWithOtp` -> `send-sms-hook` -> Evolution API / Twilio), then land on the existing `/auth/update-password`, which needs only a session and never an email. Owners keep the email link flow untouched. Proven end to end against local Supabase: staff check -> OTP -> verify -> password actually rotated and re-login with the new password succeeded.

## Deferred from: code review of story-9-3-staff-edit-deactivation-immediate-access-revocation (2026-08-20)

- No row-locking (`select ... for update`) in `update_staff_role()`/`deactivate_staff_member()` [supabase/migrations/0063_staff_edit_deactivation.sql] — two concurrent writes to the same target could race past each other's `deactivated_at is null` check, producing a duplicate audit-log row or a lost update. Deferred, pre-existing — identical to the lack of locking in every sibling staff RPC (`create_staff_member()`, `staff_account_for_reset()`), not a new regression introduced by this diff.

## Deferred from: dev-story of story-9-3-staff-edit-deactivation-immediate-access-revocation (2026-08-20)

- AC #4's promise ("live role/status checks, no token-refresh window") is only closed for the one RLS policy this story retrofits (`gym_staff_read_own_members`) — a grep of `auth.jwt() ->> 'app_role'` across `supabase/migrations/` still turns up ~30 other call sites (payments, classes, subscriptions, coach portal, quiet-gym alerts, refunds, and more) [supabase/migrations/*.sql]. A demoted-but-not-yet-deactivated staff member still passes every one of those other role-gated checks as if still holding their old role, for up to the JWT's 1-hour expiry (`config.toml`'s `jwt_expiry`). User-confirmed narrowed scope for this story (see `docs/decisions.md`'s 2026-08-20 entry, section (a)); a future dedicated story should retrofit the remaining call sites to AD-3's live-helper pattern, incrementally, matching AD-3's own accepted "grandfathered, not big-bang" migration path.
- No reactivation path exists for a deactivated staff member [supabase/migrations/0063_staff_edit_deactivation.sql] — deliberately out of this story's scope (matches `deactivateMember()`'s own member-side precedent, which likewise has no "reactivate" path anywhere in the codebase). If the self-deactivation block this story ships is ever revisited to allow self-deactivation, a reactivation path becomes a hard dependency, not optional.
- `updateStaffRole()`/`deactivateStaffMember()` (`apps/dashboard/services/staff.ts`) don't wrap their `supabase.rpc()` calls in a try/catch — same pre-existing, already-flagged gap as `createStaffMember()`/`resendStaffTempPassword()` in this same file (see the Story 9.2 entry below); this story's two new functions mirror the existing discipline rather than introducing a new, inconsistent one.

## Deferred from: code review of story-9-2-staff-activation-via-temporary-password (2026-08-19)

- Audit log records reset intent before the Node-layer credential write confirms success — `staff_account_for_reset()` writes the `staff_password_reset` audit_log row synchronously inside the RPC, before the Node service layer (`resendStaffTempPassword()`) has actually performed the `updateUserById`/`must_change_password` write; a subsequent failure in that Node-layer write leaves an audit record claiming a completed reset that never happened [supabase/migrations/0062_staff_password_resend.sql:56-62]. A proper fix needs a broader design change (moving or duplicating audit logging into the Node layer after the write actually succeeds) beyond a simple patch to this diff.
- `common.invalidInput` i18n key is referenced by `resendStaffTempPasswordAction` but missing from both locale files [apps/dashboard/app/(dashboard)/settings/staff/actions.ts:57] — pre-existing gap predating this diff (already missing for the sibling `createStaffMemberAction`, line 39); this diff just mirrors the existing pattern at a second call site rather than introducing it.
- Neither `createStaffMember` nor `resendStaffTempPassword` wraps its `supabase.rpc()`/admin-client calls in a catch-all, so an unexpected throw (as opposed to a resolved `{error}`) would break this file's `{data,error}`-never-throws contract [apps/dashboard/services/staff.ts] — pre-existing gap; `createStaffMember`'s own `supabase.rpc("create_staff_member", ...)` call was already unwrapped before this diff, and `resendStaffTempPassword` mirrors the same shape rather than introducing a new one.
- Plaintext temp passwords sent over WhatsApp persist indefinitely in chat history on both the sending number and the staff member's device, with no expiry or one-time-read mechanism [apps/dashboard/services/staff.ts] — pre-existing architectural property from Story 1.11 (owner activation)/Story 9.1 (staff creation); this diff reuses the same mechanism at a second call site (password resend) rather than introducing the exposure.

## Deferred from: code review of story-9-1-staff-creation-with-role-ceiling-enforcement (2026-08-19)

- `create_staff_member()`'s `p_role` accepts `NULL` with no explicit guard [supabase/migrations/0061_staff_creation_role_ceiling_enforcement.sql] — Postgres's `NULL not in (...)` evaluates to `NULL` (falsy), so both the `owner` and `supervisor` branches' rejection `if` never fires for a `NULL` role, and the call falls through to the `insert`, which then fails on `members.role`'s `NOT NULL` constraint instead of the RPC's own clean "not authorized" message. No security bypass (the row is never created), and only reachable via a direct-RPC bypass by an already-privileged Owner/Supervisor session, not a lower-privileged caller.
- `log_audit_event()`'s real-name fallback (`users.display_name` → `members.name`) adds an extra `members` lookup to every staff-actor audit event platform-wide, forever — not just this story's new `staff_created` event [supabase/migrations/0061]. Already a user-approved, documented (`docs/decisions.md`, 2026-08-19), pgTAP-tested tradeoff; flagged here only as a future performance consideration if audit-log-event volume grows significantly.
- The "existing phone" limitation is framed in the story's Dev Notes purely as a Story-9.4 multi-gym-binding edge case, but the same `admin.auth.admin.createUser()` failure path also blocks the more everyday case of promoting an *existing* gym member/customer to a staff role (Coach, Receptionist) — their phone is already registered, so `createStaffMember()` surfaces `createUser`'s raw, unmapped "phone already registered" error with no actionable message [apps/dashboard/services/staff.ts, packages/types/src/errors.ts]. Deliberately deferred per the story's own scope boundary; flagging the framing/frequency gap for PO awareness before Story 9.4 is scoped. **RESOLVED by Story 9.4 (2026-08-20):** `createStaffMember()` now looks up the phone against `public.users` before deciding whether to call `createUser()`; `create_staff_member()` (`0064_multi_gym_staff_binding_rules.sql`) replaces an existing active binding in place rather than raising — deliberately matched without a `role != 'member'` filter, so the promote-existing-member case described here is fixed by the same code path as Story 9.4's own AC #2, not a separate change. See `docs/decisions.md`'s 2026-08-20 Story 9.4 entry, item (b).
- Rejected/unauthorized `create_staff_member()` attempts (ceiling-check failures) produce no `audit_log` row — only the success path calls `log_audit_event()` [supabase/migrations/0061]. Matches this codebase's existing convention (other RPCs, e.g. `assign_coach()`, only audit successes too), so not a regression introduced by this story, but worth reconsidering given NFR-013's privilege-escalation-monitoring intent — there is currently no forensic trail of who *attempted* unauthorized staff creation, only who succeeded.
- `create_staff_member()` has no DB-layer format validation on `p_name`/`p_phone` [supabase/migrations/0061], relying entirely on the app-layer Zod schema (`createStaffMemberSchema`), while the RPC itself is granted broadly to `authenticated` (not gated to only be reachable through the dashboard's Server Action). Matches this codebase's established app-layer-only validation precedent for RPC inputs elsewhere, not a new gap specific to this story.

## Deferred from: code review of 6-5-quiet-gym-alert-opt-in-delivery (2026-08-18)

- `run_quiet_gym_alert_job()` has no advisory lock against overlapping cron runs [supabase/migrations/0056_quiet_gym_alert_opt_in_delivery.sql:598-662] — unlike `private.process_notification_deliveries()` in the same migration (which takes `pg_try_advisory_xact_lock`), the new job's per-member rate-limit check is a read-then-insert sequence with no locking, so two overlapping 15-minute-cadence runs could each observe "under the cap" and double-dispatch. Deferred: matches the existing project convention exactly — `run_check_in_auto_timeout_job()` (`0024`) and `run_subscription_lifecycle_job()` (`0021`/`0045`) are equally unlocked — so this is an inherited gap, not novel to this story.

## Deferred from: code review of story-4-14-flow-a-explicit-gym-account-routing-auditability (2026-08-18)

- The new unauthenticated `payment-webhook` receive path now performs a Vault-decrypting DB round trip (`get_gym_payment_credentials_by_business_id`) for any well-formed JSON POST, before the shared-secret header is even compared — previously a cheap env-var string comparison [supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.ts:229-268]. New attack surface (resource exhaustion) and a response-timing side channel that can distinguish a connected `businessId` from an unconnected one; no rate limiting added. User decision: accept as-is, consistent with this codebase's established precedent of accepting low-probability abuse risk at pilot scale (e.g. this file's `gym-qr-display` entry above); revisit if real abuse is observed.

## Made outside story scope: RenewalModal.tsx mobile money payer phone override (2026-08-18)

- User-requested UX change, not tied to any story's tracked AC: `handleMobileMoneySubmit` (Story 4.12) previously hard-blocked the mobile_money submit path when `preview.memberPhone` was null (`renewalPanel.errors.noPhoneOnFile`), and otherwise always sent the member's own registered number with no way to override it. Changed to a visible, editable "Payer's phone number" field [apps/dashboard/components/shared/RenewalModal.tsx] — pre-fills from `preview.memberPhone` (falling back to the `+237` prefix, matching `MemberModal.tsx`'s `DEFAULT_PHONE_PREFIX` convention, when no phone is on file) but the front desk can now type a different number if the client wants to pay from another line. Validated client-side via `initiatePaymentSchema.shape.phoneNumber` as a field-level error instead of a form-level block. `renewalPanel.errors.noPhoneOnFile` i18n key (en/fr) removed as dead; `renewalPanel.payerPhone`/`payerPhoneHint`/`errors.payerPhoneInvalid` added. Tests updated/added in `RenewalModal.mobileMoney.test.tsx`.
- Requested while Story 4.14 (Flow A gym-account routing) was in `review` status; 4.14's own Dev Notes explicitly list `RenewalModal.tsx` as untouched scope ("the routing context is resolved server-side... Story 4.13's UI-level connect/disconnect dialogs" are the only UI it touches), so this change was made standalone rather than folded into that story's File List/Change Log — it doesn't touch routing, only the payer-phone input UX.
- Supersedes part of the code-review finding directly below (story-4-12 entry, 2026-08-17): that finding's premise — "the modal's truthiness check" on `preview.memberPhone` before offering Mobile Money — no longer exists in the form described (the phone is now an editable field the front desk can correct at submit time, not a silent pass/fail gate before the form even renders). The underlying "no E.164-shape validation before hitting the server" gap is narrowed but not fully closed: `payerPhone`'s client-side check now runs `initiatePaymentSchema.shape.phoneNumber` directly (the strict E.164 regex), so a malformed legacy number now surfaces as an inline field error before submission rather than a generic server-side "invalid input" — actually resolves that finding's specific complaint, left for a future pass to confirm and strike the old entry.

## Deferred from: code review of story-4-12-notch-pay-tara-money-cutover (2026-08-17)

- ~~`getRenewalPreview`'s new `members(phone)` embed only checks presence, not E.164 shape, before offering Mobile Money [apps/dashboard/components/shared/RenewalModal.tsx:285-288] — a legacy member record with a phone in a pre-E.164-convention shape passes the modal's truthiness check, then fails `initiatePaymentSchema`'s strict E.164 regex server-side with a generic "invalid input" message instead of an actionable "add a valid phone" one. Deferred: low blast radius (new records are E.164-on-write per the codebase's own convention), not core to this story's scope.~~ **Confirmed resolved 2026-09-07** (during Epic 16 / Story 16.1 story creation, the "future pass" the entry directly above already anticipated): re-read the current `handleMobileMoneySubmit` — it runs `initiatePaymentSchema.shape.phoneNumber.safeParse(payerPhone.trim())` client-side and sets an inline `fieldErrors.payerPhone` before ever calling `initiatePaymentAction`, so a malformed legacy number now surfaces as an actionable field error pre-submission, not a generic server-side failure. No code change needed to close this; Story 16.1 only needs to handle a malformed stored number gracefully when pre-filling the new `PhoneInput`'s country+national-number split (fall back to the default country selection, matching existing `DEFAULT_PHONE_PREFIX` behavior), not add new validation.

## Deferred from: code review of story-4-10-tara-money-sandbox-re-verification-against-real-business-account (2026-08-17)

- `docs/decisions.md`'s 2026-08-13 entry embeds truncated prefixes of the live, currently-active TaraMoney credentials (`apiKey LcB8...`, `webhookSecret I4Y2...`) — the same credential set that leaked once before during Story 4.1 (redacted after the fact, not rotated). User decision: accept as negligible risk, no rotation — matches this project's established precedent, and a 4-character prefix carries negligible brute-force value against a live key/secret. Going forward, avoid writing even truncated credential fragments into `docs/decisions.md`, since it's meant to be a permanent, unedited record.
- `docs/decisions.md`'s new 2026-08-13 entry redacts the test phone number but this is inconsistent with pre-existing entries and this same commit's `sprint-status.yaml`/story file, all of which carry the real number in plaintext — cosmetic convention gap, not new PII exposure, not worth retroactively editing an append-only log for.
- The entry's `businessId`-scoping claim overstates correlation/attribution as confirmed fund settlement — relevant nuance for Story 4.13's per-gym credential design (AD-15), which should independently confirm settlement rather than relying on this wording.
- The entry describes `supabase/.env`'s live contents as durable record, but `.env` is gitignored/mutable and nothing flags drift once Story 4.12's cutover edits it again — low-risk, dev-only file.
- The real spike against `9FmIZg9GBB` didn't exercise `payment-webhook`'s handling of a non-`SUCCESS` webhook status, a missing (vs. wrong-value) `tara-webhook-secret` header, or a conflicting-payload replay (same `transactionId`, altered `amount`/`status`) — pre-existing, untested `payment-webhook` behavior, out of scope for this credential-swap-only story.
- A valid shared secret paired with a mismatched `businessId` payload (cross-tenant misrouting) was not tested against `payment-webhook` — directly relevant to Story 4.13's upcoming per-gym credential/sub-account design (AD-15); should inform that story's own test plan.

## Deferred from: code review of 2-9-evolution-api-sandbox-spike-otp-provider-fallback-chain (2026-08-14)

- `send-sms-hook` still hardcodes OTP delivery locale to `"en"` [supabase/functions/send-sms-hook/index.ts:163] — deferred, pre-existing and unchanged by this diff (same hardcoded `"en"` existed before Story 2.9's chain refactor); already tracked as an accepted gap in this file's Story 2.6 entry and `docs/decisions.md`'s Decision 5 entry (2026-08-12) — not re-litigated here, just cross-referenced since this story's diff touches the same call site.
- Test suite mutates the shared module-level `PROVIDER_CHAIN` array in place (`PROVIDER_CHAIN.length = 0; PROVIDER_CHAIN.push(...)`) rather than through an isolation seam [supabase/functions/send-sms-hook/index.test.ts:22-29] — deferred, latent flake risk only if the suite is ever run with `--parallel`; no CI config in this repo currently does so.

## Deferred from: code review of story-1-13-super-admin-evolution-api-instance-configuration (2026-08-11)

- Zod `.trim()` (client, `messagingProviderConfig.ts`) vs PostgreSQL `btrim()` (server, `update_messaging_instance()`) handle different Unicode whitespace sets — a string with exotic whitespace (e.g. U+200B zero-width space) could pass client validation but fail server-side — deferred, extremely rare in practice (requires a pasted exotic character), all typical input succeeds; fix in follow-up if a user reports it.
- No visual confirmation that `router.refresh()` completed after a successful save in `MessagingSettingsPageClient.tsx` — user has no toast/checkmark feedback that the save persisted — deferred, UX polish, non-blocking; AC #1-#3 are fully met without it.
- `send-sms-hook/index.ts`'s Play Store review test-phone bypass returns 200 before any real provider check runs, so a misconfigured provider wouldn't be caught by that path — deferred, out-of-scope for Story 1.13 (the SMS hook itself is Epic 2 work); flagged for deployment-process awareness (pre-deployment verification should exercise a real phone number or a provider health check).
- `update_messaging_instance()` (`supabase/migrations/0050_messaging_provider_config.sql`) calls `auth.uid()` without a null check before writing `updated_by` — if a session expired mid-call (theoretical), `updated_by = NULL` would be written — deferred, pre-existing pattern across every RPC in this codebase (Story 1.12 confirms the same pattern); a codebase-wide concern, not specific to this story.

## Deferred from: code review of story-8-4-mobile-shared-ui-primitives (2026-08-05)

- `Badge.tsx`'s `paddingHorizontal: 10` doesn't match the `Spacing` token scale (`half`/`one`/`two`/`three`... = 2/4/8/16...) that the rest of the codebase sources all spacing from [apps/mobile/src/components/ui/Badge.tsx:33] — deferred, no design-source confirmation available for whether 10px is an intentional Figma value or should normalize to `Spacing.two`=8.

## Deferred from: code review of story-8-3-mobile-design-system-foundation (2026-08-05)

- `linkPrimary` in `ThemedText` is still hardcoded to legacy blue `#3c87f7` [apps/mobile/src/components/themed-text.tsx] despite this story introducing a full gold-accent/dark token set — deferred, pre-existing value untouched by this diff and out of scope for this story's AC; worth migrating once a screen actually surfaces `linkPrimary` in the redesign.

## Deferred from: code review of 8-2-e-ink-display-endpoint (2026-08-05)

- No `gyms.status` filter — a suspended/deactivated gym's QR is served identically to an active one [supabase/functions/gym-qr-display/index.ts:41-45] — deferred, pre-existing gap already present in `apps/mobile/src/services/checkin.ts`'s `validateGymToken`, not introduced by this diff.
- No rate limiting or cost-amplification guard on the unauthenticated endpoint — every request runs a Postgres lookup plus a server-side PNG render, and `Cache-Control: no-store` guarantees no caching layer ever shields it [supabase/functions/gym-qr-display/index.ts] — user decision: accept as-is. Pilot-scale usage (a single e-ink display polling infrequently, not internet-facing traffic), `gym_token` is a full unguessable UUID, matches this codebase's established pattern of accepting comparable low-probability abuse risk on other endpoints. Revisit if real abuse is observed.

## Deferred from: code review of 1-12-super-admin-provisioning-cli (2026-08-05)

- `findUserByEmail` (`apps/super-admin/scripts/provision-super-admin.mjs:82-97`) does a full paginated scan of `auth.users` instead of a server-side filtered lookup — O(total platform users) per invocation. Acceptable given the story's stated rare/small-team usage; revisit if usage frequency or user count grows, or if the Admin API gains a filtered email lookup.
- `docs/decisions.md`'s 2026-08-04 Story 7.1 dated entry claims "full FR-080 coverage matrix confirmed," which is now stale since Story 1.12 adds two new `action_type` values (`super_admin_provisioned`, `super_admin_promoted`) not reflected in that matrix. Dated entries are historical record by this project's convention, so don't edit in place — needs a follow-up doc pass (e.g., a new dated entry noting the matrix update) rather than retroactive correction.

## Deferred from: code review of story-7-2-audit-log-dashboard-page (2026-08-05)

- No automated test for the Owner-only CSV export server-side authorization gate (AC #4) — `exportAuditLogCsv`'s `role !== "owner"` check [apps/dashboard/services/auditLog.ts:255] is the only mechanism enforcing this distinction (RLS deliberately doesn't role-split Manager/Owner read access); verified only via manual browser check. No test runner (Vitest/Jest) exists anywhere in this repo — user decision: defer, manual verification is sufficient for now, matching the codebase's established service-layer testing convention; setting up test infra is a separate future decision.
- Export count-then-fetch has a TOCTOU race window between the count check and the data fetch [apps/dashboard/services/auditLog.ts:263-281] — deferred, pre-existing: mirrors `exportSubscriptionsCsv`'s identical pattern, which this story was explicitly instructed to mirror.
- `total: count ?? 0` silently treats a null count as zero [apps/dashboard/services/auditLog.ts:189] — deferred, pre-existing: identical to `subscriptions.ts`'s own pattern.
- Page-number query param is not clamped to `totalPages` [apps/dashboard/app/(dashboard)/audit/page.tsx:40-41] — deferred, pre-existing: identical unclamped pattern already in `subscriptions/page.tsx`.
- `Promise.all` over 3 service calls has no try/catch [apps/dashboard/app/(dashboard)/audit/page.tsx:44-52] — deferred, pre-existing: identical to `payments/page.tsx`'s precedent.
- `csvEscape()` doesn't guard leading tab/CR characters against CSV formula injection [apps/dashboard/services/auditLog.ts:42-48] — deferred, pre-existing: inherited unchanged from `subscriptions.ts`/`members.ts`, which this story was instructed to copy verbatim.
- `getCallerGymId`'s missing-claim failure always returns the generic `not_found` code [apps/dashboard/services/auditLog.ts:34] — deferred, pre-existing: copied verbatim from `subscriptions.ts`'s identical helper.
- `actorId` filter param has no UUID-format validation before `.eq()` [apps/dashboard/services/auditLog.ts:140-148] — deferred, pre-existing pattern; a malformed value already fails safe via the existing query-error path (mapped to a generic error), not a crash risk.

## Deferred from: code review of story-6-3-payment-notifications-n-04-n-05 (2026-08-04, branch review round 2)

- `private.payment_notification_dispatches`/`private.payment_notification_deliveries` have no retention/purge job and grow unbounded [supabase/migrations/0046_payment_notifications.sql] — same accepted pattern as every other unbounded-growth table in this codebase (`job_runs`, the audit log, `otp_resend_attempts`).
- A declined-webhook `processing → flagged` transition now forecloses recovery if a genuinely delayed success webhook later arrives for the same payment reference (no path back from `flagged` to `verified`, automated or manual) [supabase/migrations/0046_payment_notifications.sql, supabase/functions/payment-webhook/index.ts] — speculative (no evidence TaraMoney ever redelivers a contradictory outcome for one transaction reference), and `flagged` was already a dead-end state for manually-flagged payments before this diff (Story 4.3); this change only adds a new path into an already-terminal state, it doesn't newly invent the lack of recovery.

## Deferred from: code review of story-6-2-subscription-lifecycle-notifications-n-01-n-02-n-03 (2026-08-04, branch review round 1)

- `private.notification_dispatches`/`private.notification_deliveries` have no retention/purge job and grow unbounded [supabase/migrations/0045_subscription_lifecycle_notifications.sql] — matches every other unbounded-growth table already accepted in this codebase.
- `idx_notification_deliveries_due`'s `(status, updated_at)` shape doesn't match `process_notification_deliveries()`'s actual `order by created_at, id` [supabase/migrations/0045_subscription_lifecycle_notifications.sql] — real but low-cost (index-size only) and speculative until an actual staleness/stuck-delivery consumer is built.
- A `pg_net` response row garbage-collected before the once-a-minute processor reads it would leave that delivery permanently stuck at `push_pending`/`receipt_pending` with no terminal state [supabase/migrations/0045_subscription_lifecycle_notifications.sql — private.process_notification_deliveries] — fixing this requires choosing a staleness policy/threshold (not an unambiguous patch), and is low-likelihood given pg_net's default retention window versus minute-by-minute polling.
- N-01/N-02's exact-date/no-backfill design means a missed or failed nightly cron run permanently drops that subscription's reminder with no compensating alert [supabase/migrations/0045_subscription_lifecycle_notifications.sql — run_subscription_lifecycle_job] — same accepted risk class as Story 3.1's own no-auto-retry job-failure model (`0021_subscription_lifecycle_cron.sql`).

## Deferred from: code review of story-7-1-audit-record-coverage-verification (2026-08-04)

- `log_audit_event()` call in `complete_flagged_payment()` is unguarded [supabase/migrations/0048_audit_record_coverage_verification.sql:35-46] — if it ever raised, the transaction (including the `status = 'flagged'` `UPDATE`) would roll back silently. Deferred, pre-existing: mirrors the identical unguarded pattern already shipped in the sibling `complete_verified_payment()` [supabase/migrations/0030_payment_initiation_and_renewal.sql:132-145]; not introduced by this diff.
- The coverage matrix's Row 6 parenthetical notes that categories 1-4's `logXChange` calls (manual payment entry, verification, refunds, deactivation) can silently fail without the caller noticing, unlike the Super Admin escalation row — a materially significant caveat left as an aside in `docs/decisions.md` rather than raised as its own finding. Deferred, pre-existing: the underlying app-code behavior predates this story (Epics 2/4), and this story's scope is verification/documentation, not remediation of prior epics' error handling.

## Deferred from: code review of story-6-3-payment-notifications-n-04-n-05 (2026-08-04)

- ~~`complete_flagged_payment()` omits an audit-log call unlike its sibling `complete_verified_payment()` [supabase/migrations/0046_payment_notifications.sql:252-263]~~ — **Resolved by Story 7.1** (`supabase/migrations/0048_audit_record_coverage_verification.sql`); see `docs/decisions.md`, 2026-08-04 (Audit Record Coverage Verification entry).
- N-04/N-05's automated-vs-manual boundary (`processing→flagged` = notify, `pending→flagged` = silent) is enforced only by a trigger comment and a `docs/decisions.md` paragraph, not by schema [supabase/migrations/0046_payment_notifications.sql:228-235] — accepted trade-off of the epic-mandated genuine `AFTER INSERT OR UPDATE` trigger design; a future story adding a third `processing→flagged` write path for an unrelated reason would silently misfire N-05 with no mechanism to catch it. Worth a follow-up (e.g. a table comment or schema-level guard) if a third `processing→flagged` path is ever added.
- Trigger has no `INSERT`-with-`flagged` branch for N-05 [supabase/migrations/0046_payment_notifications.sql:223-235] — only reachable via a `service_role`-authored direct INSERT with `status` already `'flagged'` (bypassing RLS); none of this story's 5 documented write paths do this, so it's out of scope today, but a future backfill/import path could silently produce no N-05.
- `payment-webhook/index.ts`'s `event.status !== "verified"` branch treats any non-`"verified"` status as a failure to flag, rather than checking specifically for `"flagged"` [supabase/functions/payment-webhook/index.ts:267] — harmless today since the only real provider (`TaraMoneyProvider`) only ever emits `"verified"` or `"flagged"`; a design note for the next payment-provider integration if one is ever added.

## Deferred from: code review (Round 3) of story-6-1-expo-push-token-registration-cleanup (2026-08-04)

- `subscribeToPushTokenChanges`'s `.catch()` handler (line 93) is unreachable dead code [apps/mobile/src/services/pushTokens.ts:93] — `fetchAndStorePushToken` already swallows every error internally via its own try/catch, so the new `if (error) throw error` added to `upsertPushToken` in this round can never propagate up to it. Pre-existing: the function already never rejected before this round's throw was added one level down, so this isn't a new gap introduced by this diff.

## Deferred from: code review (Round 2) of story-6-1-expo-push-token-registration-cleanup (2026-08-04)

- No `CONCURRENTLY` on the new `idx_device_push_tokens_expo_push_token` index [supabase/migrations/0043_add_idx_device_push_tokens_expo_push_token.sql:4] — takes an ACCESS EXCLUSIVE lock during build; harmless today on a brand-new, empty table, and not a regression (only one other migration in this codebase's entire history — 0039 — ever uses `CONCURRENTLY`).

## Deferred from: code review of story-5-3-coach-portal-member-detail-session-notes (2026-08-02)

- `router.push` used for both sort-column clicks and debounced search input, polluting browser history on every interaction [apps/dashboard/app/(dashboard)/coach/components/CoachPortalPageClient.tsx] — reclassified from patch to defer during apply: verified byte-identical `router.push(...)` (not `replace`) exists in the same `updateParams`-style function in `MembersPageClient.tsx`, `SubscriptionsPageClient.tsx`, and `AttendancePageClient.tsx` — a deliberate, app-wide convention across all four filter/sort pages, not a regression introduced by this story. Fixing only the coach page would make it the one inconsistent page; worth a cross-cutting follow-up across all four if this behavior is ever revisited.
- `select ... into v_coach_id` without `strict` in both `add_session_note`/`edit_session_note` silently picks a row rather than erroring on an unexpected duplicate match [supabase/migrations/0041_coach_portal_member_detail_session_notes.sql] — deferred, pre-existing: mirrors migration 0039's `assign_coach()` convention; fixing in isolation here would diverge from that established pattern.
- `noteTimestamp()` calls `toLocaleDateString`/`toLocaleTimeString` with no explicit `timeZone` in a `"use client"` component still SSR'd on first pass — a hydration-mismatch risk if server/browser timezones differ [apps/dashboard/app/(dashboard)/coach/[memberId]/components/CoachMemberDetailPageClient.tsx] — deferred, pre-existing: shares the same pattern as the codebase's existing `formatLocalDate` helper, used unchanged elsewhere; a cross-cutting fix, not scoped to this story.
- `apps/dashboard/locales/{en,fr}.json` diff includes unrelated `members.*` key additions with no corresponding component changes in this story's scope [apps/dashboard/locales/en.json, apps/dashboard/locales/fr.json] — deferred, pre-existing: leftover from separate uncommitted work touching the same shared locale files, not authored by this story.

## Deferred from: code review of story-5-2-coach-portal-assigned-member-list (2026-08-02)

- `sort`/`dir` query params are passed to `CoachPortalPageClient` unvalidated, so a hand-edited invalid value can desync the `aria-sort`/arrow indicator from the actual applied query order [apps/dashboard/app/(dashboard)/coach/page.tsx:59-60] — deferred, pre-existing: `subscriptions/page.tsx:74`, the exact template this story mirrors, already passes `params.sort` through with the same lack of validation.
- `private.is_assigned_coach()` is `SECURITY DEFINER` with no self-contained tenant check on `p_member_id` — safety currently depends on every calling RLS policy also independently checking `gym_id = private.gym_id()` on the target row before calling it [supabase/migrations/0040_coach_portal_member_list_rls.sql] — deferred, matches the spec-mandated function shape exactly and is safe under all current call sites (both new policies check `gym_id` first); a note for whoever adds a future caller of this helper.
- No uniqueness constraint on `coach_assignments` prevents two coaches from simultaneously holding a non-ended assignment to the same member [supabase/migrations/0039_coach_member_assignment.sql] — pre-existing from Story 5.1, out of scope for this story.
- A member with a real `coach_assignments` row but no `subscriptions` row is silently invisible to their coach, since `listAssignedMembers` reads exclusively from `subscriptions_current` [apps/dashboard/services/coaches.ts:230-234] — deferred, inherent to the `subscriptions_current` view this story was explicitly directed to reuse (Scope Notes); matches an already-accepted gap pattern elsewhere in this codebase.

## Deferred from: code review of story-5-1-coach-member-assignment (2026-08-02)

- Concurrent reassignment race: two simultaneous `assign_coach()` calls could both pass the "no active row" check under READ COMMITTED and then collide on `idx_coach_assignments_active_member` during INSERT, surfacing an unmapped Postgres unique-violation error instead of a friendly message [supabase/migrations/0039_coach_member_assignment.sql] — mirrors `renew_subscription()`'s identical pre-existing shape (no advisory lock), an inherited codebase-wide design pattern, not something newly introduced by this diff.

## Deferred from: code review of story-4-9-member-app-payment-history-receipt-detail (2026-08-01)

- `getPaymentReceipt`'s companion `gymResult` query (`supabase.from('gyms').select('name').single()`) has no explicit filter, unlike every other query added in this diff, which all add a defense-in-depth `.eq(...)` per their own comments [apps/mobile/src/app/(tabs)/history/payment/[id].tsx:997] — relies solely on RLS for single-row scope; matches a pre-existing pattern already used elsewhere in this app (e.g. `(tabs)/index.tsx`'s own `loadHome`, `profile.tsx`), not unique to this story.
- `getRecentPayments` has no secondary `order by id` tie-breaker at its `.limit()` boundary, unlike `loadPaymentsPage` in the same file, which explicitly orders by `(created_at desc, id desc)` for exactly this reason [apps/mobile/src/services/payments.ts:1363-1370] — deferred, pre-existing gap: `getRecentCheckIns` (the function this one is explicitly modeled on) has the identical missing tie-breaker.
- The Home screen's merged-activity sort comparator (`new Date(bTime).getTime() - new Date(aTime).getTime()`) has no fallback for a date-parse failure (NaN), which would produce unspecified `Array.prototype.sort` ordering behavior [apps/mobile/src/app/(tabs)/index.tsx:634-638] — requires malformed timestamp data from the DB to trigger; no other screen in this app guards a raw `new Date().getTime()` comparator either.

## Deferred from: code review of story-4-8-subscriptions-page-manual-renewal (2026-08-01)

- Duplicate-named FK relationship synthesized in `database.ts` for the new view — regenerating types added a **second** `payments_subscription_id_fkey` relationship entry (same constraint name as the existing one, but `referencedRelation: "subscriptions_current"` instead of `subscriptions`), which `supabase gen types` inferred from the view's `subscription_id` column [packages/types/src/database.ts:585-595] — deferred, likely harmless: PostgREST embed resolution uses real DB constraints in `pg_catalog`, not this generated client-type file, so no runtime ambiguity is expected; the Dev Agent Record's Debug Log claim that the diff was "limited to" the expected changes has been corrected to note this. Revisit if any future PostgREST embed query against `payments` behaves unexpectedly.
- No TypeScript unit-test coverage for the new service-layer functions (`listSubscriptions`, `exportSubscriptionsCsv`, `applySubscriptionFilters`, sort-column resolution) [apps/dashboard/services/subscriptions.ts] — matches this entire codebase's established convention (zero `.test.ts` files exist under `apps/dashboard`; pgTAP + typecheck + hands-on verification is the documented testing standard per this story's own Dev Notes).
- `exportSubscriptionsCsv`'s count-then-fetch has a TOCTOU race — a row inserted between the `head:true` pre-check and the capped data query could push the real count past 1,000 while the export silently returns 1,000 rows instead of `export_too_large` [apps/dashboard/services/subscriptions.ts:365-388] — byte-identical to `exportMembersCsv()`'s already-shipped pattern in `apps/dashboard/services/members.ts`, which this story was explicitly instructed to mirror.
- `status`/`planType` URL params are passed to the client `<select>` unvalidated [apps/dashboard/app/(dashboard)/subscriptions/page.tsx:72-73] — identical unvalidated pass-through already exists in `members/page.tsx:72`; the server-side filter itself is safely allowlisted (`applySubscriptionFilters`).
- A stale `page` URL param beyond the actual page count shows "no subscriptions match your filter" even when no filter is set and rows exist on other pages, because the empty-state condition ignores `page` entirely [apps/dashboard/app/(dashboard)/subscriptions/components/SubscriptionsPageClient.tsx:205-211] — byte-identical condition already ships in `MembersPageClient.tsx:229`.
- The new back-date error mapping matches on raw `raise exception` substrings duplicated between the SQL text and the TS string match, with nothing keeping them in sync if either changes later [packages/types/src/errors.ts] — this is the codebase's established error-mapping convention, used throughout `errors.ts` for every other RPC's raised exceptions.
- `subscriptions_current`'s `distinct on` scans across all gyms before any `gym_id` filter is applied by the caller, with no supporting index added in this migration [supabase/migrations/0037_subscriptions_page_manual_renewal.sql:35-56] — real but speculative without production query-plan/volume data; this is the codebase's first view, so no prior indexing precedent exists to compare against.
- `csvEscape()`'s OWASP CSV-injection guard only checks a leading `=+-@`, not a leading tab/CR (also commonly-cited formula-injection triggers) [apps/dashboard/services/subscriptions.ts:336-342] — byte-identical to `members.ts`'s own `csvEscape()`, which this story was explicitly instructed to copy verbatim (per-file-copy convention); found in an independent round-2 review.
- `confirm_renewal()`'s current-subscription lookup has no `for update` row lock — two concurrent renewal calls for the same member could both read the same "current" row and both insert a new subscription [supabase/migrations/0037_subscriptions_page_manual_renewal.sql:105-118] — pre-existing select shape from 0036, untouched by this story's own "byte-for-byte identical to 0036 — do not touch" instruction for this section; found in an independent round-2 review.
- `subscriptions_current` exposes `deactivated_at` as a plain column with no `where deactivated_at is null` in the view itself, relying entirely on caller discipline [supabase/migrations/0037_subscriptions_page_manual_renewal.sql:44-67] — real but speculative, no current consumer is affected; this is the codebase's first view so no prior filter-in-view-vs-filter-in-query precedent exists; found in an independent round-2 review.

## Deferred from: code review of story-4-7-inline-renewal-panel (2026-08-01)

- `RecordRefundModal.tsx`'s `listRefundEligiblePaymentsAction` has no promise-rejection handling — an unexpected throw leaves the payment list stuck on "Loading payments…" forever with no error shown [apps/dashboard/app/(dashboard)/payments/components/RecordRefundModal.tsx] — deferred, pre-existing (Story 4.5 file, only touched by this story's dialog-theming className addition).
- `payments.refundModal.errors.amountExceedsPayment` i18n key is added but has no wired-up consumer — `RecordRefundModal.tsx`'s `FIELD_ERROR_KEY` map only wires up `amountInvalid`/`reasonInvalid` [apps/dashboard/app/(dashboard)/payments/components/RecordRefundModal.tsx] — deferred, pre-existing (Story 4.5 file).
- `docs/decisions.md`'s `NormalizedPaymentEvent.vendor` widening (to accommodate `mapTaraMoneyVendor`'s new normalized output) is currently unused downstream, confirmed via grep [supabase/functions/payment-webhook/_shared/payment-providers/PaymentProvider.ts] — deferred, already self-documented and justified as forward-looking hygiene alongside the payment-method-opening change; not blocking.

## Deferred from: code review of story-4-6-real-time-front-desk-alert (2026-08-01)

- Auto-dismiss (AC #4, default 30 min) is implemented purely as a per-session client-side `setTimeout` [apps/dashboard/components/shared/FrontDeskAlertPanel.tsx:156-168] — no server-side job backs it, so if no staff browser has Overview/Attendance mounted when the window elapses, the alert doesn't auto-dismiss on schedule (it fires late, next time any session opens the panel). Deferred: out of story scope, a server-side cron job is a larger architectural addition than this story's scope; the existing `run_check_in_auto_timeout_job`/`run_subscription_lifecycle_job` pattern is the template for a future story to follow.

## Deferred from: code review of story-4-5-refund-recording (2026-08-01)

- `refund_recording.test.sql` only seeds/tests one of the three enumerated "not verified" statuses (`pending`) though the story's Task 8 literally lists `pending`/`processing`/`flagged` [supabase/tests/refund_recording.test.sql] — functionally redundant since the RLS policy's `p.status = 'verified'` check is a single boolean gate that treats all three non-verified values identically (proven equivalent by construction), and the test does exercise that boundary; a literal gap against the task's enumerated wording rather than a functional coverage hole.

## Deferred from: code review of story-4-4-payment-reconciliation-discrepancy-flagging (2026-08-01)

- Webhook-before-ref-persisted race produces a permanent, un-healing `missing_internal_record` flag [supabase/functions/payment-webhook/index.ts:226-235, handleInitiate lines 151-162] — the webhook lookup by `provider_transaction_ref` can run before `handleInitiate`'s separate, later, up-to-3-retry write persists that same ref; if so, `matched_payment_id` stays `null` forever and the resulting `missing_internal_record`/`stale_processing` discrepancy rows never self-heal, even after the ref eventually persists — accepted as a V1 gap, consistent with this codebase's existing append-only "no resolve action for V1" convention (Story 3.1's job-failure list never auto-clears either); documented in `docs/decisions.md`.
- `amount_mismatch` detection and UI never compare/show `currency` [supabase/migrations/0032_payment_reconciliation_job.sql, apps/dashboard/services/payments.ts, PaymentsPageClient.tsx] — currently a dead path since `payments.currency`/`payment_webhook_events.currency` are always `'XAF'` app-wide (no multi-currency flow exists anywhere in the product yet), but a same-numeric/different-currency mismatch would go fully undetected if that ever changes.
- New FKs (`payment_webhook_events.provider_key`/`.matched_payment_id`, `payment_discrepancies.payment_id`/`.webhook_event_id`) lack an explicit `ON DELETE` clause [supabase/migrations/0032_payment_reconciliation_job.sql] — not reachable through any delete path in this diff (the only `payments` row deletion, in `handleInitiate`'s failure cleanup, always runs before a webhook/discrepancy row could exist for that payment), but a landmine for any future payments-deletion path (GDPR/data-retention, admin cleanup).
- `payment_webhook_events.status` CHECK constraint only permits `('verified', 'flagged')` while `NormalizedPaymentEvent.status`'s type still allows `"processing"` [supabase/migrations/0032_payment_reconciliation_job.sql, supabase/functions/payment-webhook/_shared/payment-providers/PaymentProvider.ts:45] — currently unreachable since the sole real provider (`TaraMoneyProvider`) only ever emits `verified`/`flagged`, but a future second provider (AC #4) reporting anything else would throw on insert, get silently swallowed by the non-blocking `console.error`, and permanently defeat AC #1 for that event.

## Deferred from: story-4-4-payment-reconciliation-discrepancy-flagging (2026-07-31)

- No Super Admin (or any) UI surfaces `missing_internal_record` discrepancies — `run_payment_reconciliation_job()` writes the row (`payment_discrepancies`, `gym_id = null`), but nothing displays it [supabase/migrations/0032_payment_reconciliation_job.sql, apps/dashboard/app/(dashboard)/payments/*] — deliberate, reasoned V1 gap, not an oversight: TaraMoney's webhook payload carries a single platform-wide `businessId`, not a per-gym identifier, so this discrepancy type can never be attributed to a gym; the gym-scoped RLS policy makes it structurally invisible on every gym's own Payments page by design, and no FR/mockup/story slot backs a platform-wide unattributed-webhook viewer (unlike Story 3.1's `super_admin_job_failures()`, which had an explicit architecture.md mandate). See `docs/decisions.md` (2026-07-31, Story 4.4 entry) for the full reasoning.

## Deferred from: code review of story-4-3-manual-payment-entry-verification-queue (2026-07-31)

- `initiatePayment` (Story 4.2, untouched by this diff) can leave an orphaned `processing` row on a network failure between the INSERT and `functions.invoke()` [apps/dashboard/services/payments.ts] — pre-existing Story 4.2 gap; the docstring's claim that "the row is already deleted by the initiate route itself" only covers a returned error, not a client-side network failure before the call ever lands.
- `gym_staff_insert_own_payments`'s `with check` doesn't validate `amount > 0` or method/status coherence [supabase/migrations/0031_manual_payment_verification_queue.sql] — consistent with this same diff's own precedent above (INSERT policy not verifying `member_id` belongs to `gym_id`) of relying on the service layer/Zod schema rather than duplicating validation in RLS.
- `/payments` page shell renders for Coach before RLS blocks data [apps/dashboard/app/(dashboard)/payments/page.tsx] — pre-existing app-wide convention; `page.tsx`'s own comment notes the Sidebar hides the nav entry and RLS is "the real gate," matching every other role-restricted page in this codebase (no client-side route guards exist anywhere).

## Deferred from: code review of story-4-2-notch-pay-payment-integration (2026-07-31)

- No safeguard against duplicate/concurrent payment initiation — two concurrent POSTs to the initiate route for the same `paymentId` can both pass the eligibility check and both trigger a real charge (no row lock/atomic claim between check and provider call), and nothing stops `initiatePayment` being called twice in quick succession for the same member, each firing its own charge [supabase/functions/payment-webhook/index.ts — handleInitiate; apps/dashboard/services/payments.ts — initiatePayment] — deferred: no UI calls `initiatePayment` yet, Story 4.7 (Inline Renewal Panel) is the first real caller, so this isn't reachable until that UI ships; belongs with 4.7's own click-to-charge flow design (e.g. a partial-unique-index limiting one in-flight `processing` payment per member, mirroring `idx_attendance_events_one_open_per_member`).
- Webhook-receive path never reconciles the provider-reported amount against the payment's original amount — the post-verification lookup selects only `id` from `payments`, so `complete_verified_payment` accepts whatever fee/amount a signature-valid webhook asserts with no cross-check against what was actually initiated [supabase/functions/payment-webhook/index.ts] — deferred: webhooks are already signature-verified via shared secret, making this defense-in-depth rather than an exploitable gap under TaraMoney's real observed behavior; revisit if a real amount mismatch is ever observed.
- ~~Member-selected `method` (mtn_momo/orange_money) is never actually sent to TaraMoney (`network` hardcoded to `""`) and never reconciled against the webhook's independently-derived vendor (`event.vendor`) [supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.ts, index.ts] — deferred: Story 4.1's real spike evidence shows TaraMoney correctly derives the vendor from the phone number itself regardless of `network`, so current behavior appears correct in practice; revisit only if a real method/vendor mismatch is ever observed.~~ **RESOLVED (Story 4.12, 2026-08-17):** a real MTN Mobile Money round-trip confirmed `network: ""` correctly auto-detects MTN (`MTN_CAMEROON`) as well as Orange — no code change needed. See `docs/decisions.md`'s 2026-08-17 Story 4.12 entry for full evidence.
- `gym_staff_insert_own_payments` INSERT policy doesn't verify `member_id` belongs to `gym_id` [supabase/migrations/0030_payment_initiation_and_renewal.sql] — pre-existing pattern inherited verbatim from `manager_or_owner_insert_own_subscriptions` (0018); the intended service-layer path (`initiatePayment`'s gym-scoped subscription lookup) already prevents exploiting it through the normal flow.
- "Most recent subscription" lookups (pricing in `initiatePayment`, renewal-plan resolution in `complete_verified_payment`) don't filter by subscription status, so a later-created but cancelled/expired row could in theory dictate price/plan [apps/dashboard/services/payments.ts, supabase/migrations/0030_payment_initiation_and_renewal.sql] — this story's own Dev Notes explicitly instruct reusing `renew_subscription()`'s (0022, Story 3.2) exact query pattern verbatim, so any gap here predates this story.
- Renewal expiry math (`current_date + duration_days`) ignores remaining time on a not-yet-expired subscription — no `greatest(current_date, previous_expiry_date)` logic [supabase/migrations/0030_payment_initiation_and_renewal.sql] — mirrors `renew_subscription()`'s established behavior per this story's own explicit instructions, not a new gap.
- Failed/declined ("flagged") webhook deliveries leave the `payments` row at `processing` forever rather than transitioning it to the schema's existing `flagged` enum value [supabase/functions/payment-webhook/index.ts] — this story's own Dev Notes explicitly assign this to "Story 4.4's reconciliation-job concern, not this story's."
- Generated `database.ts` type for `complete_verified_payment`'s `p_fee_amount` argument is non-nullable, but the webhook handler calls it with `null` whenever a fee isn't derivable [packages/types/src/database.ts] — a Supabase codegen fidelity gap (Postgres arg nullability doesn't round-trip), compounded by the already-documented absence of any typecheck coverage for Edge Function (Deno) code; not something to hand-patch in a generated file.
- `authorizationUrl` computed by the Edge Function's initiate route is never read or returned by `apps/dashboard/services/payments.ts`'s `initiatePayment` (which only returns `{ paymentId }`) [apps/dashboard/services/payments.ts] — dead for the current TaraMoney/USSD-only flow (TaraMoney never populates it for MTN/Orange), relevant only if/when a future redirect-based provider is registered.

## Deferred from: code review of story-4-1-notch-pay-sandbox-spike (2026-07-31)

- `originalAmount` (TaraMoney's fee-adjusted amount) is parsed off the real webhook payload and commented as "FR-039 fee-passthrough relevance," but never propagated to `NormalizedPaymentEvent` or persisted anywhere [supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.ts:49] — real fee-passthrough handling is Story 4.2+'s job; flagged so this field-availability finding isn't rediscovered from scratch.
- `payments.provider_transaction_ref` carries one global `unique` constraint (pre-existing, `0005_payments.sql`), not scoped per-provider — a future second real gateway producing a colliding reference string could silently collide via this story's upsert `onConflict` target [supabase/migrations/0005_payments.sql:14, supabase/functions/payment-webhook/index.ts:106-123] — only one real provider exists today so it isn't reachable yet; worth a composite-uniqueness follow-up once a second gateway is added.
- `payment_providers` grants table-level INSERT/UPDATE/DELETE to `service_role` (which conventionally bypasses RLS in Supabase) despite the "single blessed write path via `activate_payment_provider()`" design narrative [supabase/migrations/0029_payment_provider_registry.sql:26] — identical to the baseline GRANT convention already used on every other table in this repo (tiers, gyms, users, payments, etc.), not unique to this diff.
- `sprint-status.yaml` also flips Story 3.10 to `done` in this same diff, unrelated to Story 4.1 [_bmad-output/implementation-artifacts/sprint-status.yaml] — diff-hygiene note only, not a code defect.

## Deferred from: code review of story-3-10-member-app-plan-details-check-in-history (2026-07-30)

- Unfiltered `.single()` on `gyms` table assumes exactly one row exists [apps/mobile/src/app/(tabs)/history/index.tsx:110] — identical pre-existing pattern in `(tabs)/index.tsx:118` and `profile.tsx:78`; not introduced by this story.
- New "History" tab label is hardcoded English [apps/mobile/src/components/app-tabs.tsx:29] — every other tab label (Home/Check In/Profile) in this same file is also hardcoded; a pre-existing app-wide gap, not unique to this story's new tab.
- Async load failures are silently swallowed with no logging [apps/mobile/src/app/(tabs)/history/index.tsx, apps/mobile/src/app/plan.tsx] — zero `console.error`/`console.warn` usage exists anywhere in `apps/mobile/src/app/`; a pre-existing, app-wide convention.
- Negative/anomalous check-in durations silently clamped to zero [apps/mobile/src/app/(tabs)/history/index.tsx:37-40] — identical `Math.max(0, ...)` arithmetic to the dashboard's `AttendancePageClient.formatDuration`, which this story's Dev Notes explicitly instruct mirroring.
- Unlocalized, unformatted currency/price display (`"{{price}} {{currency}}"`) [apps/mobile/src/app/plan.tsx] — explicitly instructed by the story to match `onboarding/plan.tsx`'s identical pre-existing formatting.
- Deactivated/removed member gets a generic, non-recoverable retry loop [apps/mobile/src/app/plan.tsx, apps/mobile/src/app/(tabs)/history/index.tsx] — identical pre-existing member-resolution pattern in `(tabs)/index.tsx` and `profile.tsx`.
- Rapid double-tap can stack duplicate `/plan` modal screens [apps/mobile/src/app/(tabs)/index.tsx handleViewPlan call sites] — no navigation `Pressable` anywhere in this app currently guards against double-tap; a pre-existing, app-wide gap.
- Retry buttons have no in-flight guard, allowing a stale response to overwrite fresher data ["Try Again" buttons in apps/mobile/src/app/plan.tsx, apps/mobile/src/app/(tabs)/history/index.tsx] — identical pre-existing pattern in `onboarding/plan.tsx` and `profile.tsx`.

## Deferred from: code review of story-3-9-member-app-offline-check-in-queueing (2026-07-29)

- `syncPendingCheckIns` deletes queued check-ins on any non-"already open" RPC error, including transient failures [apps/mobile/src/services/checkin.ts] — user decision: leave as-is. A transient server-side error (statement timeout, deadlock, temporary outage) is returned as a normal `{error}` response, not a thrown exception, so it falls into the "delete anyway" bucket even though it may have succeeded on retry; accepted as rare/low-impact at pilot scale rather than adding a maintained permanent-error whitelist.
- No de-duplication for repeated offline scans within the same outage [apps/mobile/src/app/(tabs)/checkin.tsx] — user decision: leave as-is. A second re-scan queues a second `client_scan_id`; the second legitimately hits "already has an open check-in" on sync and stays queued until checkout/timeout, then replays into a second, spurious attendance event for one physical visit — rare and low-stakes (attendance data, not billing).
- Migration 0028's `create unique index` on `attendance_events` is not built `CONCURRENTLY` [supabase/migrations/0028_member_app_offline_check_in_queueing.sql] — user decision: leave as-is. Takes an ACCESS EXCLUSIVE lock for the build duration; matches this repo's own established precedent (`idx_gyms_name_unique`, story 1-5, deferred for the identical reason at identical pilot scale).
- Sync-outcome branching depends on a hardcoded substring match on the Postgres exception message [apps/mobile/src/services/checkin.ts] — pre-existing design choice specified by Task 4/Scope Note #4; fragile if the server message wording ever changes, but not a regression introduced by this diff.
- Pending-sync banner text isn't pluralization-aware for `pendingCount > 1` [apps/mobile/src/locales/en.json, fr.json] — text is copied verbatim from EXPERIENCE.md per Task 9's explicit instruction; a design-level wording change, not a code defect.
- Device clock is trusted for `checked_in_at`; only future skew is clamped, not past skew [supabase/migrations/0028_member_app_offline_check_in_queueing.sql] — this is Scope Note #2's own disambiguation of what gets clamped; not an implementation gap introduced by this diff.
- No accessibility live-region announcement for the offline banner / "Syncing…" text [apps/mobile/src/app/(tabs)/checkin.tsx, index.tsx] — consistent with the rest of this app's existing lack of accessibility props; a pre-existing gap, not unique to this change.
- `client_scan_id` collision with a different member's row would surface as a raw unique-violation and get silently deleted from the queue on next sync [supabase/migrations/0028_member_app_offline_check_in_queueing.sql] — extremely low likelihood given UUIDv4 generation via `Crypto.randomUUID()`, but a real unhandled path worth a follow-up.

## Deferred from: code review of story-3-8-member-app-check-in-result-states (2026-07-29)

- No secondary tie-break (e.g. `id`) if two subscription rows share an identical `created_at` [supabase/migrations/0027_member_app_check_in_result_states.sql:457] — negligible practical risk given microsecond-precision timestamps; same class of gap already deferred from story-3-2's `renew_subscription()` "most recent subscription" lookup, now duplicated in `check_in()` too.
- Subscription status is read without a lock (`for update`) before check-in completes, leaving a narrow TOCTOU race against the periodic subscription-lifecycle batch job (0021) that could let a check-in through in the same window the job flips a status to `expired` [supabase/migrations/0027_member_app_check_in_result_states.sql:457] — consistent with how the rest of the batch-updated subscription-status system already behaves; no AC requires locking.
- Client detects the `'expired'` check-in outcome via substring-matching the raised exception's message rather than a stable error code [apps/mobile/src/services/checkin.ts:81] — matches this codebase's established convention for `already_checked_in`/`recordCheckIn()`'s other branches (Story 3.4 Scope Note #3); a codebase-wide pattern, not introduced by this story.
- The "most recent subscription row wins" business rule is implemented independently in both SQL (`check_in()`) and TS (Home screen's `loadHome` query, Story 3.7) with no shared source of truth or synchronization test — pre-existing duplication pattern (both sides use the identical `order by created_at desc limit 1` shape), not introduced by this story's design choice alone.

## Deferred from: code review of story-3-7-member-app-home-screen-status-display (2026-07-29)

- `gyms` query has no explicit `.eq('id', ...)` scoping filter, relying entirely on RLS + `.single()` [apps/mobile/src/app/(tabs)/index.tsx loadHome] — identical pattern already used by `apps/mobile/src/app/(tabs)/profile.tsx:78` (Story 2.8); not introduced by this story.
- `isSubscriptionRow`'s `plans` shape check (`typeof === 'object'`) would also pass for an array [apps/mobile/src/app/(tabs)/index.tsx isSubscriptionRow] — copied verbatim from `onboarding/plan.tsx`'s existing `isSubscriptionRow`, not introduced by this story.
- No unmount/cancellation guard on the async `loadHome` load [apps/mobile/src/app/(tabs)/index.tsx loadHome] — no screen in this codebase guards against this either.
- Silent, unlogged failure paths in `getRecentCheckIns`/`getOccupancyBand` [apps/mobile/src/services/checkin.ts, apps/mobile/src/services/occupancy.ts] — matches the spec's own best-effort/non-blocking design (Scope Note #2) and no logging/telemetry convention exists anywhere else in this app.
- New `create policy "member_read_own_attendance_events"` migration has no `drop policy if exists` guard or down-migration [supabase/migrations/0026_member_app_home_screen_status_display.sql] — matches every other migration in this repo (verified: none use `drop policy if exists`).
- No `onError` fallback for broken/expired gym-logo or avatar image URLs [apps/mobile/src/app/(tabs)/index.tsx header render] — no existing screen handles this either.

## Deferred from: code review of story-3-6-occupancy-display-admin-attendance-page (2026-07-28)

- `escapeIlike()` (`apps/dashboard/services/attendance.ts`) doesn't escape PostgREST composite-filter metacharacters (comma/parens) in the Daily Log's member-name search. Copied verbatim from `members.ts`'s own `escapeIlike` — if this is actually exploitable, it predates this story and affects the Members search box too, not something introduced here.
- Each of `getCurrentlyCheckedIn()`/`getTodayAttendanceCount()`/`listAttendanceLog()` independently resolves `getCallerGymId()`/`supabase.auth.getClaims()` rather than once per page load. Matches every other service file's established per-function convention in this codebase; `getClaims()` is a local JWT decode, not a network round trip, so the redundancy is real but low-cost.
- `/attendance`'s page component (`apps/dashboard/app/(dashboard)/attendance/page.tsx`) blanks the whole page on any single failed sub-request in its `Promise.all`, discarding data from calls that succeeded. Verified this exactly mirrors `members/page.tsx`'s own established all-or-nothing error-check pattern — not a new issue introduced by this story.
- `mapSupabaseError`'s new branches for `check_out_member()`'s raises (`packages/types/src/errors.ts`) match on raw message substrings, brittle against future SQL wording changes with no compiler/test signal. This is the file's established, spec-mandated pattern (Story 3.6's own Scope Note #6 explicitly directs following `renew_subscription()`'s exact substring-match style) — a systemic file-wide characteristic, not unique to this story.
- Deactivated-but-still-checked-in members are only cosmetically badge-flagged on the Attendance page's Currently Checked-In table, with no forced-checkout action or explanation for how a deactivated member ended up with an open session. A real product question (compliance-relevant: a revoked member still "inside" per the system), but never mentioned in Story 3.6's AC or Scope Notes — needs a follow-up story/decision if it matters.
- `formatDuration()` (`AttendancePageClient.tsx`) silently clamps a negative duration to `"0h 0m"` instead of surfacing the anomaly (checkout timestamp earlier than check-in — clock skew or direct DB manipulation). Low likelihood, and the right handling (log a warning? distinct display?) isn't specified.
- The Daily Log's empty-state copy ("No check-ins recorded for this period") is identical whether the date range genuinely had zero check-ins or the member-name search simply matched nothing — a staff member who mistypes a name gets no signal it's their search, not the day, that's empty. Polish, not specified by the story.

## Deferred from: dev of story-3-6-occupancy-display-admin-attendance-page (2026-07-25)

- FR-047's "the raw count and capacity must never reach the member client, in any form, ever" is fully closed for the checked-in *count* (attendance_events has zero SELECT policies for `member`, verified via this story's own pgTAP suite) but **not** for `gyms.capacity` itself — the pre-existing "read own gym" RLS policy [supabase/migrations/0009_auth_hook_gym_claims.sql:154-156] has no role gate at all (`using (id = private.gym_id())`), so any authenticated session with a `gym_id` claim — including `app_role = 'member'` — can already `select capacity from gyms where id = <own gym>` directly via PostgREST and get the real value back. Verified hands-on against the local instance (via `docker exec ... psql`, inside WSL): a member-claim session's direct `select capacity from gyms ...` returned the real value (42), not 0 rows. This predates this story (the policy shipped in Story 1.8) and this story's own Project Structure Notes explicitly forbid touching any existing migration file, so it isn't fixed here. `member_occupancy_band()` itself never returns capacity/count in its own output (only the band label) — the gap is a second, independent access path (raw table access) this story's own security requirement doesn't close. Worth a follow-up story/decision on whether `gyms`' SELECT policy should split into a role-gated "full row" policy (staff) and a narrower member-visible subset (or a `security_invoker` view exposing only non-sensitive columns).
- Task 8's "manually verify `/attendance` renders for a seeded owner/manager/receptionist session" could not be completed via a live browser this session. **Updated diagnosis (2026-07-28, re-investigated in a follow-up session):** the original theory below (a Windows↔WSL loopback-forwarding/firewall gap) was wrong, or at least not the proximate cause. `wsl --shutdown` + restart DID initially restore Windows-native reachability to `127.0.0.1:54321` (confirmed repeatedly via PowerShell `Invoke-WebRequest` and `curl.exe`, HTTP 200) — but connectivity then became intermittent again within minutes, including for plain `curl.exe`/PowerShell with no Node involved. Root-caused via `journalctl -u docker` inside WSL: **`docker.service` (dockerd) itself is crash-looping on this machine**, restarting roughly every 30–90 seconds (`systemctl status docker` repeatedly shows `Active: active (running) since <a few seconds ago>`; the journal shows a tight cycle of "Removing stale sandbox" / "layer not mounted" / "Deleting nftables rules" errors on every restart, i.e. unclean shutdowns, not graceful stops). Each dockerd restart tears down and rejoins every container's network endpoint, which cascades: `supabase_db_gym_os` restarts mid-cycle → `supabase_auth_gym_os` (GoTrue) fails its migration step with "the database system is starting up" / "connection refused" and crash-loops → Kong never reaches `healthy` → the Supabase stack is reachable only in the brief windows between dockerd restarts. This fully explains the earlier session's inconsistent results (curl sometimes succeeding, Node sometimes failing, "flaky" reachability generally) — it was never about *which Windows process* was connecting, it was about *which second* it connected in, relative to dockerd's crash cycle. Confirmed independent of this session's own `wsl -e` invocations via a passive 2-minute `curl.exe`-only poll (every 15s) that also came back 000 the entire time. **Not yet root-caused further**: `free -h` showed 6.8GB free (not OOM; `dmesg` had no OOM-killer hits), and no explicit `systemd` "Failed with result" line was found in the journal — why dockerd itself keeps dying (vs. being killed) is still open. Whoever picks this up next should check: Windows Update/Hyper-V changes around this timeframe, antivirus/EDR interference with `dockerd`/`containerd`, disk health under the WSL2 vhdx, or a corrupt Docker Engine install inside the distro (worth trying `sudo apt reinstall docker-ce docker-ce-cli containerd.io` or recreating the WSL distro as a last resort). AC/behavior coverage was instead verified via the real pgTAP suite (executed inside WSL against a genuine local Postgres instance, in the brief windows dockerd stayed up) plus `tsc`/`eslint`/i18n-parity — thorough for backend logic and RLS, but the actual React/Next.js page rendering was never exercised in a live browser, in either session.

  <details><summary>Original (2026-07-25) diagnosis, superseded above</summary>

  Windows-native processes (curl, Node, and the `next dev` server itself) cannot reach the WSL2-hosted Supabase Docker stack on `127.0.0.1:54321`/`:54322`, even though `.wslconfig` has `networkingMode=mirrored` and a full `wsl --shutdown` + restart was tried. `curl`/`docker exec psql` *from inside* WSL reach the stack fine (confirmed: `supabase test db`'s 318/318 pass, and the `gyms.capacity` finding above was verified this way), so this is a Windows↔WSL localhost-forwarding gap specific to this machine/session, not a code defect. Whoever next needs a live dashboard browser session against local Supabase should diagnose why mirrored-mode loopback forwarding isn't working here (Windows Defender Firewall profile on the "vEthernet (WSL)" adapter is a likely first suspect) before assuming it's fixed from the earlier mobile/phone-testing fix (that one was about phone-on-LAN reaching WSL's shared IP, not Windows-native-process-to-127.0.0.1).

  </details>

## Deferred from: code review of story-3-5-check-out-manual-auto-timeout (2026-07-24)

- Race between manual check-out and the 15-minute auto-timeout cron job [supabase/migrations/0024_check_out_manual_auto_timeout.sql:44-50,118-125,171-178] — if the cron job closes a session in the same window a manual check-out targets it, the manual call raises the generic "has no open check-in" error instead of a distinguishable "already closed" outcome. Low-probability window; matches architecture.md's documented "no advisory lock, no automatic retry" convention already established by `renew_subscription()` (0022) and `check_in()` (0023).
- No client-side min/max/step bounds on the new `checkinTimeoutHours` number input [apps/dashboard/app/(dashboard)/settings/SettingsForm.tsx:387-394] — the existing `gracePeriodDays`/`capacity`/`alertAutoDismissMinutes` fields follow the identical pattern of relying solely on Zod validation after submit, with no `min`/`max`/`step` attributes on the `<Input>` itself.
- No DB-level upper-bound constraint on `checkin_timeout_hours` [supabase/migrations/0023_member_check_in_one_open_session_enforcement.sql:28-29] — the column's DB constraint is `check (checkin_timeout_hours > 0)` only; the 1-24 upper bound is Zod-only, matching `gracePeriodDays`/`alertAutoDismissMinutes`'s identical app-layer-only upper-bound convention.
- `checkOutMember()` discards the RPC's returned `attendance_events` row, returning only `{ error }` [apps/dashboard/services/attendance.ts:14-20] — matches Scope Note #4's code block exactly as specified; worth reconsidering once Story 3.6 builds the consuming "Check Out" button UI and needs the checkout timestamp to display.
- No test coverage for `apps/dashboard/services/attendance.ts`'s `checkOutMember()` — no `.test.ts` files exist anywhere under `apps/dashboard/services/` today; codebase-wide gap, not specific to this story.
- Non-integer input (e.g. "1.5") into `checkinTimeoutHours` surfaces Zod's raw "expected int, received float" message instead of the tailored range copy [apps/dashboard/app/(dashboard)/settings/SettingsForm.tsx:190-198] — the NaN-substitution loop only catches `Number.isNaN`, not int-vs-float mismatches; `gracePeriodDays`, `capacity`, and `alertAutoDismissMinutes` share the identical gap.

## Deferred from: code review of story-3-4-member-check-in-one-open-session-enforcement (2026-07-24)

- Client-side error classification relies on substring-matching the Postgres error message/constraint name [apps/mobile/src/services/checkin.ts:36] — fragile in principle, but this is the literal pattern Scope Note #3 prescribes and mirrors `validateGymToken()`'s established shape from Story 3.3; not a new deviation.
- New Success/Already-Checked-In overlays have no accessibility live-region announcement for screen readers [apps/mobile/src/app/(tabs)/checkin.tsx:268] — pre-existing gap in the Wrong-QR/network-error overlays this story extends, not a new regression.
- `recordCheckIn()`'s catch-all and generic error branch have no logging/telemetry [apps/mobile/src/services/checkin.ts:41] — matches `validateGymToken()`'s existing silent-catch pattern exactly.
- No unit/component test coverage for the new client-side branching logic in `checkin.ts`/`checkin.tsx` [apps/mobile/src/app/(tabs)/checkin.tsx] — this repo has no existing precedent for mobile unit tests; the established convention is pgTAP + manual on-device verification, which this story followed.
- The new partial unique index (`idx_attendance_events_one_open_per_member`) will fail the migration outright if pre-existing duplicate-open-session data violates it [supabase/migrations/0023_member_check_in_one_open_session_enforcement.sql:20] — operational/deployment risk, not a code-level fix; no known conflicting data exists today since no prior story wrote to `attendance_events` via a real check-in flow.

## Deferred from: code review of story-3-2-manual-renewal-reset (2026-07-18)

- Nondeterministic "most recent subscription" tie-break on identical `created_at` [supabase/migrations/0022_manual_renewal_reset.sql, apps/dashboard/services/members.ts] — both `renew_subscription()`'s plan_id lookup and `deactivateMember`'s new lookup order solely by `created_at` with no secondary tie-breaker; mirrors an already-established "most recent" read pattern elsewhere in `members.ts`. Real but extremely low-probability in production since each renewal is its own transaction with microsecond-resolution timestamps — the story's own pgTAP suite had to deliberately backdate fixture rows to avoid tying within a single frozen-`now()` test transaction (a test-harness-only concern, per the story's own Debug Log).
- `deactivateMember`'s subscription UPDATE assumes the looked-up row still exists [apps/dashboard/services/members.ts:686-720] — no current code path deletes `subscriptions` rows, so the SELECT-then-UPDATE-by-id sequence's implicit assumption that the row found by the SELECT still exists at UPDATE time isn't reachable today; worth revisiting if a future story ever adds subscription deletion.
- Race condition between `deactivateMember`'s SELECT-then-UPDATE and a concurrent `renew_subscription()` call [apps/dashboard/services/members.ts:698-720] — low-probability, no AC requires it; requires two staff acting on the same member within a sub-second window, and matches this story's own accepted no-concurrency-guard precedent. `deactivateMember` reads the member's most-recent subscription id, then updates that specific row to `expired` in a separate statement; if `renew_subscription()` inserts a newer `active` row for the same member in between, the UPDATE still succeeds against the now-stale id, leaving the member `deactivated_at` set while their actual most-recent subscription row remains `active`.
- Two different "member not found" error codes/copy now exist [apps/dashboard/services/members.ts, packages/types/src/errors.ts] — different layers, not one inconsistent call site; local service-guard helper vs. shared RPC-exception mapper are legitimately separate, no single call site produces conflicting output today. The pre-existing `memberNotFoundError()` helper returns `code: "not_found"` with `members.errors.memberNotFound`, while this story's new `mapSupabaseError` mapping for `renew_subscription()`'s raise returns `code: "member_not_found"` with the new shared `errors.memberNotFound` key.

## Deferred from: code review of story-3-1-subscription-lifecycle-cron-job (2026-07-18)

- No path back to `active` after a renewal while a subscription sits in `expiring_soon`/`grace_period` [supabase/migrations/0021_subscription_lifecycle_cron.sql run_subscription_lifecycle_job] — by design: this story's three `UPDATE`s are forward-only decay; Epic 4 Story 4.8 ("Subscriptions page + manual renewal") owns resetting a subscription back to `active`/pushing `expiry_date` forward on a real renewal, per Scope Note #1.
- Double-fault inside the exception handler's own recovery statements isn't further guarded [supabase/migrations/0021_subscription_lifecycle_cron.sql run_subscription_lifecycle_job] — if the `job_runs`/`log_audit_event` writes *inside* the `EXCEPTION WHEN OTHERS` block themselves raise (e.g. an unexpected `audit_log` failure), that second exception propagates uncaught and rolls back the failure record too. Accepted as a low-probability risk: `log_audit_event()` deliberately doesn't swallow exceptions by its own documented design (0007_audit_log.sql), and a second nested savepoint layer for this narrow double-fault case isn't currently justified.
- No advisory-lock/concurrency guard against a manual verification call racing the real scheduled run [supabase/migrations/0021_subscription_lifecycle_cron.sql] — mitigated in practice: the job's absolute-date `UPDATE`s are idempotent (a concurrent/duplicate run just no-ops on already-transitioned rows), worst case is a duplicate `job_runs` success row for one night. No AC requires locking.
- `gyms.timezone` is joined in step 1 (for `grace_period_days`) but unused in the date math — every transition compares against a single global `current_date` [supabase/migrations/0021_subscription_lifecycle_cron.sql] — already a deliberate, documented story-level simplification (this story's own Dev Notes: fixed WAT arithmetic, no `timezone()` conversion). All four of the schema's WAT-equivalent African zone options (Douala/Lagos/Bangui/Kinshasa) share the same UTC+1, no-DST offset; only a gym explicitly configured to plain `UTC` would see any discrepancy.
- `gyms.grace_period_days` has no DB-level CHECK constraint, only the dashboard's Zod 1–30 bound (`packages/types/src/schemas/gym.ts`) [supabase/migrations/0002_gyms_and_tiers.sql] — pre-existing gap since the column's introduction (Story 1.2), not introduced by this story; this story just newly makes the column load-bearing in `run_subscription_lifecycle_job()`'s date arithmetic, where a `0`/negative value (if ever written outside the app-layer form) would collapse the `grace_period` state.

## Deferred from: code review of story-2-8-member-self-service-profile-management (2026-07-18)

- Storage upload happens before the DB write is confirmed; on a DB-write failure the storage object at the same path is already overwritten with no compensating rollback [apps/mobile/src/lib/photo-upload.ts uploadPhoto] — inherited verbatim from `onboarding/profile.tsx`'s original implementation (predates this story), now duplicated at a second call site (`(tabs)/profile.tsx`'s `handleSaveProfile`) via the Task 1 extraction; not introduced by this story.
- `asset.fileSize` undefined skips the client-side size guard entirely (e.g. on web or with some pickers) [apps/mobile/src/lib/photo-upload.ts pickPhoto] — lifted verbatim from the original onboarding photo-picker logic, not introduced by this story.
- Unmapped photo extension (e.g. heic/heif from an iOS camera capture) silently defaults Content-Type to `image/jpeg` [apps/mobile/src/lib/photo-upload.ts EXTENSION_TO_MIME/uploadPhoto] — lifted verbatim, not introduced by this story.
- Zero automated test coverage for the new `photo-upload.ts` module or the new `(tabs)/profile.tsx` screen [apps/mobile/src/lib/photo-upload.ts, apps/mobile/src/app/(tabs)/profile.tsx] — matches the existing project-wide precedent of no mobile unit tests (already a logged gap in Stories 2.6/2.7); no test runner is wired for `apps/mobile` yet.

## Deferred from: code review of story-2-6-member-app-phone-otp-onboarding-through-profile-setup (2026-07-17)

- `phone_has_membership` has no rate limit of its own, callable directly via PostgREST at unlimited volume to enumerate registered phone numbers, bypassing GoTrue's per-IP `/otp` throttle entirely [supabase/migrations/0019_member_onboarding_otp.sql:31] — already an accepted, documented risk (Scope Note #3 of this story, `docs/decisions.md` Decision 3): narrows but does not eliminate the enumeration/abuse surface; CAPTCHA remains explicitly out of scope until a client-side widget exists.
- `otp_resend_attempts` has no retention/cleanup mechanism — rows accumulate indefinitely for every phone number that ever requests a resend, including abandoned/attacker-probed numbers [supabase/migrations/0019_member_onboarding_otp.sql] — real gap, but low severity at pilot scale (NFR-009); building retention (e.g. a `pg_cron` sweep) is new scope requiring a separate ops decision on retention policy, not an unambiguous patch.
- Resend's `signInWithOtp` call in `otp.tsx`'s `handleResend()` isn't re-gated by a fresh `phone_has_membership` check before sending [apps/mobile/src/app/onboarding/otp.tsx:119] — a literal gap against Scope Note #3's "gate every `signInWithOtp` call" reading, but unreachable in practice: `phone` context state is only ever set in `phone.tsx` immediately after a successful `phone_has_membership` check, and the sequencing guard blocks reaching `/onboarding/otp` with no phone set.

(No DB-level constraint on the newly self-writable `users.display_name`/`users.photo_url` columns beyond RLS row-ownership was also flagged, but is not a new gap — it matches this project's already-documented "Zod is the single source of validation, no DB CHECK constraints yet" precedent, see lines 90 and 103 below.)

## Deferred from: dev of story-2-6-member-app-phone-otp-onboarding-through-profile-setup (2026-07-17)

- `send-sms-hook/index.ts` still hardcodes the OTP delivery locale to `"en"` (line 125) regardless of the member's MA-01 language selection. Investigated hands-on (Task 10) whether passing `options: { data: { locale } }` to `signInWithOtp` propagates into an *existing*, admin-pre-created user's `raw_user_meta_data`: inconclusive this session — the local Send SMS Hook consistently returned `hook_timeout` (5s) because the Edge Functions runtime isn't served by plain `supabase start` in this environment (confirmed: no `supabase_edge_runtime_gym_os` container was up), so the `/auth/v1/otp` request never completed far enough to isolate GoTrue's own metadata-merge behavior from the hook-timeout's effect on the transaction. Whoever revisits this should first get `send-sms-hook` actually reachable locally (`supabase functions serve` in a separate terminal, or diagnose why the edge-runtime container doesn't stay up under `supabase start` alone) before re-attempting the test. English-only OTP copy is a real but minor degradation — no AC in Story 2.6 requires localized OTP delivery.
- `apps/mobile`'s own `expo lint` still cannot run at all — `Error: Cannot find module 'eslint'` (pre-existing gap, `.github/workflows/ci.yml`'s lint step already excludes `apps/mobile` for this exact reason). This is more consequential after Story 2.6 than before: `apps/mobile` now has ~15 real source files with real user-facing strings and no `i18next/no-literal-string`-equivalent CI gate enforcing FR-016 against them (the dashboards have had this gate since Story 1.10). Fixing the toolchain gap (installing/configuring `eslint` for the Expo/React Native ecosystem, then wiring an equivalent literal-string rule) is real, standalone scope, not attempted as part of this story.
- ~~MA-02's country-code selector is a fixed `+237` (Cameroon-only) prefix, not EXPERIENCE.md's full tappable bottom-sheet with a searchable country list [apps/mobile/src/app/onboarding/phone.tsx]. Deliberate scope reduction: the pilot and NFR-009 are Cameroon-only, and no FR requires multi-country support in V1. Revisit if the platform ever expands beyond Cameroon.~~ **Resolved 2026-09-07** (Story 16.2, "Mobile — Country-Picker Phone Input (Expo)"): `phone.tsx` now uses a shared `PhoneInput` component with a searchable country picker (global coverage, `libphonenumber-js` + a static generated country-name table), defaulting to Cameroon. The platform has expanded beyond Cameroon-only per Epic 16's own trigger (diaspora members/staff, `docs/decisions.md` 2026-09-07 entry) — this revisits and closes the exact condition this entry itself named.
- MA-05's photo picker uses a native `Alert.alert` with three buttons (Take Photo / Choose from Library / Cancel) as the "action sheet," not a true bottom-sheet component [apps/mobile/src/app/onboarding/profile.tsx] — functionally equivalent, visually a dialog rather than a sheet on iOS. No extra dependency was added to build a real bottom sheet; revisit if design review flags the visual mismatch.
- `member-photos` Storage bucket is `public = true` (mirrors the `gym-logos` precedent, Story 1.9 Decision 3), even though — unlike gym-logos, which genuinely needs unauthenticated reads for the 24h branding cache — no current screen reads a member's own photo unauthenticated. Chosen for consistency with the only proven bucket pattern in this codebase rather than introducing a first signed-URL pattern; revisit if a future story's data-exposure review flags public member-photo URLs as a concern.
- `users.display_name`/`users.photo_url` are now member-self-writable and used as the "new account" signal (`display_name IS NULL`) for whether MA-05 (Profile Setup) is shown. This is this story's own synthesized design decision (no planning doc defines "new account"), not a documented product decision — recorded in the story's Scope Note #2; worth a `docs/decisions.md` entry once Story 2.8 (Member Self-Service Profile Management) confirms it builds on the same fields.
- No manual QA on a physical device or simulator was performed for the MA-01→MA-05 flow this session (no device/emulator available in this environment) — verified instead via direct RPC calls against the real local Supabase instance (migration, RLS, resend/lockout logic all hands-on tested) and `tsc`/i18n-parity checks. A real device/Expo Go walkthrough is still needed before this story can be considered fully QA'd per `architecture.md`'s "manually QA'd on a physical Android device" standard.

## Deferred from: code review of story-2-4-csv-member-import (2026-07-17, cross-story diff review)

- `confirmCsvImport` processes up to `IMPORT_ROW_LIMIT = 1000` rows fully sequentially inside one Server Action invocation — on a platform-imposed function timeout, the process would be killed mid-loop with no JS-level compensating-cleanup/rollback ever running, leaving a partially-imported, un-rolled-back batch (contradicts AC #2/#3's "all-or-nothing" guarantee for a large-enough import) [apps/dashboard/services/csvImport.ts confirmCsvImport] — accepted at pilot scale, matches Scope Note #3's already-recorded "disproportionate effort at pilot scale" reasoning (NFR-009, ~30 members/gym); revisit if real-world imports approach the 1000-row ceiling.

## Deferred from: code review of story-2-4-csv-member-import (2026-07-17)

- `deactivateMember` surfaces a raw, hardcoded-English Zod message directly to the user, contradicting `createMember`'s own "never surface raw Zod messages to a French-locale user" discipline in the same file [apps/dashboard/app/(dashboard)/members/actions.ts:606-611] — pre-existing, inherited from Story 2.3, not touched by this story's declared changes.
- `provisionMemberRow`'s `findOrCreateUserByPhone` step (creates a real `auth.users` account) runs before any role/authorization check — RLS only blocks the later `insertMember` call [apps/dashboard/services/members.ts provisionMemberRow] — pre-existing, inherited verbatim from Story 2.3's `createMember` orchestration via the Task 4 extraction, no behavior change.
- Stale/out-of-range `page` query param renders a misleading "no members match your search or filter" message when no search/filter is actually active [apps/dashboard/services/members.ts listMembers pagination] — pre-existing Story 2.3 pagination logic, unrelated to this story's CSV import changes.
- Non-UTF-8 file encodings (e.g. Windows-1252 exports with accented names) are silently mis-decoded by `FileReader.readAsText()` with no charset detection [apps/dashboard/app/(dashboard)/members/components/CsvImportModal.tsx readFileAsText] — low priority at current pilot scale (NFR-009).
- Unclosed/unbalanced quote characters cause the hand-rolled parser to silently merge subsequent rows/fields into one giant field with no parse error [apps/dashboard/lib/csv.ts] — accepted limitation of the hand-rolled RFC4180-subset parser (Scope Note #4).
- Downloaded CSV template is header-only with no example data row, making first-attempt formatting mistakes more likely for non-technical users [apps/dashboard/app/(dashboard)/members/components/CsvImportModal.tsx downloadTemplate] — UX enhancement not required by any AC.

## Deferred from: code review (Round 2) of story-2-3-manager-owner-create-edit-deactivate-members (2026-07-17)

- `deactivateMember`'s subscription UPDATE filters only by `gym_id`+`member_id`, not scoped to the member's current subscription — would force-expire every subscription row for a member who ever has more than one [apps/dashboard/services/members.ts deactivateMember] — unreachable under this story's own single-subscription data model (a member has at most one subscription row today); revisit when Story 3.2's renewal work introduces subscription history/multiple rows per member.

## Deferred from: code review (Round 2) of story-2-2-membership-plan-configuration (2026-07-16)

- `logPlanChange` failure is misattributed to "audit log failed to write" even when the real cause is a `getCallerGymId` claims error inside `logPlanChange` itself, not the audit RPC [apps/dashboard/services/plans.ts] — extremely low practical reachability (the caller already resolved `getCallerGymId` successfully earlier in the same request), same low-severity "attribution" class as the already-accepted `getCallerGymId`/not-found conflation.
- `planNameExists` silently swallows a `getCallerGymId` error and reports "name not taken" instead of surfacing it [apps/dashboard/services/plans.ts] — benign in practice: the immediately-following `insertPlan`/`updatePlan` call independently re-resolves `getCallerGymId` and correctly surfaces the same error moments later.
- No optimistic concurrency for concurrent plan edits (last-write-wins if two managers edit the same plan simultaneously) [apps/dashboard/services/plans.ts updatePlan] — matches story 1-6's own accepted precedent for this exact class of gap at this platform's "1-3 gyms" pilot scale (NFR-009); a real fix needs an atomic versioned UPDATE.

## Deferred from: review-fixes pass on story-2-2-membership-plan-configuration (2026-07-16)

- `pnpm typecheck` currently fails on `apps/dashboard/app/layout.tsx(46,8)` — `next-themes`'s `ThemeProviderProps` type doesn't accept a `children` prop under the currently-resolved React 19 types. Confirmed pre-existing and unrelated to story 2.2 (`git log -1 -- apps/dashboard/app/layout.tsx` shows the file untouched since commit `e0e538d`, predating this story; zero working-tree diff). Not a stale `.next` type-cache artifact either — reproduces on a clean `tsc` run after deleting `apps/dashboard/.next`. Root cause: `pnpm-lock.yaml` resolves two different `next-themes@0.4.6(react-dom@…)(react@…)` variants (`19.2.3` and `19.2.7`) in this monorepo. This contradicts an earlier session's own recorded claim that `pnpm typecheck` passed clean for `@gymos/dashboard` — the environment appears to have drifted (a dependency install) between sessions. Needs whoever next touches `apps/dashboard/app/layout.tsx` or the React/next-themes dependency graph to resolve the duplicate resolution (e.g. a `pnpm.overrides` pin) and re-verify. **Update (2026-07-17, Story 2.6 dev session):** this specific error is gone after a from-scratch `pnpm install` (`.pnpm` virtual store fully rebuilt as part of recovering from an unrelated Windows file-locking issue caused by `apps/mobile`'s `@supabase/supabase-js: "latest"` — since fixed to a pinned version, `apps/mobile/package.json`). `pnpm run typecheck` now reports 0 errors across all 4 packages (dashboard, super-admin, types, mobile — including mobile's own previously-tracked `Image`/`NativeTabs` type errors below). Plausibly the duplicate `next-themes` resolution this entry describes got deduplicated by the clean reinstall, but this was a side effect of unrelated recovery work, not a deliberate fix — re-verify on the next `pnpm install` in case it regresses again.

## Deferred from: code review of story-2-2-membership-plan-configuration (2026-07-16)

- Audit log write failures on plan CRUD are swallowed as a soft toast with no retry [apps/dashboard/services/plans.ts] — pre-existing pattern shared with tiers/gym-settings, not new to this story.
- `getCallerGymId` conflates "no `gym_id` claim" (an auth anomaly) with a generic not-found error [apps/dashboard/services/plans.ts] — copied verbatim from gym-settings.ts's existing pattern, not new to this story.
- UPDATE/DELETE blocked by RLS returns the same "not found" message as a stale/cross-gym id, rather than a distinct permission-denied message [apps/dashboard/services/plans.ts] — exact pre-existing pattern copied from gym-settings.ts's `gymNotFoundError`, not introduced by this story.
- `plans.errors.planInUse` has no i18next plural (`_one`/`_other`) suffix — renders "1 subscriptions use this plan" for count = 1, in both locales [apps/dashboard/locales/en.json, apps/dashboard/locales/fr.json] — same already-accepted project-wide gap as story 1-10's review; fix as part of a dedicated pluralization pass across the whole app, not per-string.

## Deferred from: code review of story-1-11-gym-owner-activation-temp-password-sms (2026-07-16)

- No unit test coverage for `generateTempPassword()`'s rejection-sampling loop (alphabet exclusion, length, termination) [apps/super-admin/app/(admin)/gyms/actions.ts] — real gap, but no confirmed JS/TS unit-test runner in this app yet; not blocking this story.
- No rate-limiting/idempotency guard against duplicate `createGym` submissions causing repeated billed WhatsApp sends [apps/super-admin/app/(admin)/gyms/actions.ts] — same category of gap already tracked below for the SMS hook's provider selection (no automatic fallback/retry accounting); pre-existing double-submit risk class, now with a real per-message cost.
- Trigger's per-column allow-list pattern (`0016_owner_must_change_password.sql`) has no structural safeguard against a future developer forgetting to extend it for a new self-writable `users` column [supabase/migrations/0016_owner_must_change_password.sql] — valid future architectural improvement (e.g. inverting to a checked deny-list), out of this story's scope, consistent with the pattern established since Story 1.10.

## Deferred from: Story 1.11 (Gym Owner Activation via Temp Password), dev implementation (2026-07-16)

- `apps/super-admin/lib/messaging/sendTempPasswordMessage.ts` has no SMS fallback and no automatic retry on a second channel -- WhatsApp-via-`verifications_2fa_template` is the sole delivery path for the temp-password message (Open Question 1, resolved; see `docs/decisions.md`'s 2026-07-16 entry). A failed send is non-blocking (gym/owner/member creation still succeeds, AC #7) and the temp password is always surfaced in the Super Admin UI as a manual fallback, but no automatic SMS retry exists. Same category of gap as `send-sms-hook/index.ts`'s single-provider `OTP_PROVIDER` selection, below -- revisit together if a real pilot failure makes single-channel delivery a practical problem.

## Deferred from: party-mode decision on onboarding/account-recovery channel policy (2026-07-15)

- Email-based onboarding invitation links and email-based password-reset — a genuinely new future channel, not a variant of the current SMS/WhatsApp `OtpDeliveryProvider` abstraction. Needs its own scoping pass: an `EmailOtpProvider`-equivalent (SMTP/Resend, not Twilio/sent.dm's WhatsApp Business template pipeline — no Meta approval wall applies to email), a link/token state machine (generation, expiry, single-use), and — before any of that — confirmation that member/owner email addresses are actually collected anywhere in the current onboarding flow (flagged by Sally during the party-mode discussion; if no email is on file for existing users, the channel has no audience to ship to). Deferred until the WhatsApp/SMS OTP mechanism (Stories 1.11, 2.5, 2.6) has shipped and proven out in the pilot — see `docs/decisions.md`'s 2026-07-15 "Onboarding/account-recovery channel policy" entry.
- No automatic WhatsApp→SMS runtime fallback exists in `send-sms-hook/index.ts`'s `getProvider()` [supabase/functions/send-sms-hook/index.ts:25-36] — it selects exactly one provider from a single `OTP_PROVIDER` env var. The 2026-07-15 decisions.md entry's "WhatsApp default, SMS follows" is operational config guidance (which value to set per environment), not a claim that cascading in-code fallback logic exists. Building real automatic fallback (retry on a second provider if the first's send fails) is new scope, not assumed by that decision — revisit if a real pilot failure makes single-provider selection a practical problem.

## Deferred from: code review of story-2-1-sms-otp-provider-sandbox-spike, second pass (2026-07-15)

- Module-scope hoisting caches the webhook secret and provider selection for the isolate's lifetime [supabase/functions/send-sms-hook/index.ts] — a rotated `SEND_SMS_HOOK_SECRET` or flipped `OTP_PROVIDER` is silently ignored by already-warm isolates until a redeploy recycles them. Accepted as an operational caveat: secret rotation is rare and deliberate, self-resolved by an intentional redeploy; a per-request freshness check would partially revert the prior round's intentional hoisting-for-perf fix.
- No idempotency guard against hook retries [supabase/functions/send-sms-hook/index.ts] — a GoTrue retry after a lost response could double-send/double-bill the same OTP. Narrow failure window, tiny pilot volume, and proper dedup needs infrastructure (Deno KV or a table) that doesn't exist yet. Revisit with Story 2.6, the first story with real member volume through this hook.
- `enable_signup`/unconfirmed-`public.users`-row risk is more accurately an unauthenticated SMS-pumping/toll-fraud cost-abuse vector (CAPTCHA fully disabled, rate limits are per-IP throttles not hard caps) [supabase/config.toml] — re-characterized in `docs/decisions.md` (was previously understated as DB-hygiene risk). Fix deferred to Story 2.6 because CAPTCHA can't be enabled in isolation without a matching client-side widget, which ships with Story 2.6's real member-facing signup UI.
- `OtpDeliveryProvider.locale` is silently discarded by `SentDmProvider`/`TwilioWhatsAppProvider` (fixed single-language templates) [supabase/functions/send-sms-hook/_shared/otp-providers/{SentDmProvider,TwilioWhatsAppProvider}.ts] — already flagged in this story's own Change Log as Story 2.6's scope, not a defect here.
- Zero automated test coverage for signature verification, payload validation, and provider dispatch [supabase/functions/send-sms-hook/index.ts] — consistent with this story's explicit "spike, not feature build" framing; no test infrastructure exists yet for edge functions in this repo.
- Hook-failure fallback produces a misleading Twilio `20003`/"invalid username" error when the hook is disabled or broken [supabase/config.toml] — already live-tested and documented in `docs/decisions.md` during the prior review round as a known, recognizable-in-incident footgun rather than something to restructure now.
- `SentDmProvider`'s `var_2`/`code` template-parameter coupling is enforced only by a comment, not a runtime guard [supabase/functions/send-sms-hook/_shared/otp-providers/SentDmProvider.ts] — already deliberately addressed in the prior review round via an explicit `templateParameters()` helper + over-communicated comment rather than brittle runtime coupling checks.

## Deferred from: mobile CSS-module ambient-types fix (2026-07-13)

- `apps/mobile/src/constants/theme.ts`'s `import '@/global.css'` is a universal (non-`.web.ts`) file, so this import reaches native (iOS/Android) bundles too, not just web -- untested whether Metro can actually resolve/strip a plain CSS import on native, or whether it'd fail at bundle time. Not addressed here since `apps/mobile` has no runnable code yet (Epic 2+, per Story 1.1's own deferred notes) -- this is a static-typing-only fix (`css.d.ts`), it doesn't touch Metro's runtime bundling behavior. Revisit when the mobile app first actually builds/runs on a native target.
- Local `tsc --noEmit` on Windows does not reproduce CI's `TS2307`/`TS2882` CSS-import errors at all (identical output with or without `css.d.ts` present), and separately surfaces ~15 "Image cannot be used as a JSX component" / `NativeTabsProps` errors that never appeared in CI's log. The two environments disagree on which errors fire for the exact same source -- root cause not identified (suspected `moduleResolution: "bundler"` + platform-specific dependency resolution divergence). Worth investigating if this recurs or blocks a future mobile fix from being locally verifiable.

## Deferred from: code review of spec-cache-components-suspense-boundary-fix (2026-07-13)

- `LocaleShell` (the async component that resolves locale + wraps `ThemeProvider`/`I18nClientProvider`) is duplicated verbatim between `apps/dashboard/app/layout.tsx` and `apps/super-admin/app/layout.tsx` — pre-existing duplication pattern between the two apps' root layouts (they were already near-identical before this fix, no shared root-layout package exists), not introduced by this change; worth extracting to a shared package if/when the two apps' root layouts need to stay in lockstep on more than just this.
- None of the four newly-Suspense-wrapped layouts (`apps/dashboard/app/layout.tsx`, `apps/dashboard/app/(dashboard)/layout.tsx`, `apps/super-admin/app/layout.tsx`, `apps/super-admin/app/(admin)/layout.tsx`) has an accompanying `error.tsx` verified to exist at the right level — if `getRequestLocale()`, `getDashboardShellContext()`, or the admin claims check throws a non-redirect error, there's nothing at this level explicitly confirmed to catch it. Same exposure existed before this change (an unhandled throw in the old fully-async layouts would have hit the same fallback), not a new gap; worth an explicit `error.tsx` coverage audit for both apps' route trees.

## Deferred from: code review of story-1-10-bilingual-en-fr-platform-foundation, UI extraction pass (2026-07-10)

- `updateLanguagePreference`'s "no session at all" error path reuses the generic `common.somethingWentWrong` message instead of a distinct, meaningful message [apps/dashboard/services/session.ts, apps/super-admin/services/gyms.ts] — low priority, the case is effectively unreachable (these pages sit behind auth middleware).
- Translation keys scoped to one UI surface are reused verbatim elsewhere: `gyms.create.statusActive/Suspended/Deactivated` (Create Gym form) also drives the Gym Detail page and Gyms list table/filter; `gyms.lifecycle.reason` is also reused by `EscalateAccessDialog` — the wording happens to be correct in every context today, but this couples otherwise-unrelated UI surfaces to one shared copy choice. Revisit with dedicated keys (e.g. `gyms.status.active`) if any of these surfaces ever needs to diverge.

## Deferred from: code review of story-1-10-bilingual-en-fr-platform-foundation, i18n infra pass (2026-07-10)

- The ESLint `i18next/no-literal-string` gate's default `mode: "jsx-text-only"` never checks JSX attribute values (`aria-label`, `alt`, `title`, etc.) — the `jsx-attributes` config block this story added is currently dead configuration [apps/dashboard/eslint.config.mjs, apps/super-admin/eslint.config.mjs] — switching to `mode: "jsx-only"` closes the gap but also starts checking every string literal anywhere inside a JSX subtree, surfacing ~130 false positives (CSS variant/size enums, htmlFor refs, state-machine action strings, fallback display chars) across both apps that need a dedicated `callees`/`object-properties` exclude-list tuning pass to resolve properly. The specific hardcoded strings found during this review were fixed directly; the gate itself doesn't yet prevent new regressions in this category.
- No `CHECK` constraint or enum type on `users.preferred_language` [supabase/migrations/0015_users_self_service_language_preference.sql] — DB-level validation relies entirely on the app-layer Zod schema; consistent with this project's "no CHECK constraints on business-value columns yet" precedent (`gyms.default_language` has the same gap).
- `scripts/check-i18n-key-parity.mjs`'s `LOCALE_DIRS` is a hardcoded array, not a repo-wide discovery of `locales/{en,fr}.json` pairs — a future locale-bearing package (e.g. `apps/mobile`) is silently excluded from the key-parity gate until someone remembers to add it.
- ESLint's inherited `words.exclude: ["[A-Z_-]+", ...]` whitelists any all-caps-only literal, which could hide a real untranslated UI string — this is the plugin's own upstream default, not introduced by this story; changing it is a broader linting-policy call.
- `apps/super-admin/eslint.config.mjs`'s dead-code `{ ignores }` block (11 Supabase-starter scaffold files) relies on a one-time grep verification with no automated re-check if any of those files becomes reachable again.
- Locale strings paired with dynamic counts (`gracePeriodUnit`, `capacityUnit`, `alertAutoDismissUnit`) have no i18next plural (`_one`/`_other`) suffixes, so e.g. a grace period of 1 renders "1 days" — fixing properly touches multiple already-shipped component call sites; better as a dedicated pluralization pass across the whole app.
- No super-admin-scoped RLS UPDATE policy exists on `users` for phone changes [supabase/migrations/0015_users_self_service_language_preference.sql] — FR-023's "phone changes require admin intervention" has no built admin-side path yet; belongs with a future user/admin-management story.
- `client-provider.tsx`'s `locale` prop isn't re-applied via `changeLanguage` if it changes after mount — narrow edge case; the only real language-change flow (`LanguageToggle`) already calls `i18n.changeLanguage()` directly and imperatively.
- `check-i18n-key-parity.mjs` throws a raw unhandled error (stack trace) on missing/malformed locale JSON instead of a clean CI-friendly message — still fails the build correctly, just with a less polished error.

## Deferred from: code review of story-1-9-gym-branding-operational-settings, follow-up pass (2026-07-10)

- No Storage cleanup on gym deletion/deprovisioning [supabase/migrations/0014_gym_settings_owner_access.sql] — a deleted gym's public logo would remain fetchable indefinitely at its predictable `{gym_id}/logo.{ext}` path; not actionable now since no real "delete an established gym" flow exists yet (`deleteGym` in apps/super-admin/services/gyms.ts is only `createGym`'s internal provisioning-rollback, called before an owner could ever have uploaded a logo). Revisit when a real gym-deprovisioning story lands.
- `fieldErrors.defaultLanguage` is computed in `SettingsForm`'s validation but never rendered [apps/dashboard/app/(dashboard)/settings/SettingsForm.tsx] — unreachable via the UI today since the field is a fixed `<select>` with only valid enum options; low-priority consistency gap with the other fields' error display.
- Business-rule bounds (grace period 1-30, alert auto-dismiss 1-120, hex color format, positive capacity) are enforced only in the Zod schema, not via a DB CHECK constraint or the RLS `WITH CHECK` clause [packages/types/src/schemas/gym.ts] — a direct Supabase REST API call from an authenticated owner session bypasses all of them; consistent with this project's already-documented "no CHECK constraints on business-numeric columns yet" precedent.
- "Remove" on the Settings page's Logo upload zone clears the client-side preview only — it doesn't delete the underlying Storage object or persist the removal server-side [apps/dashboard/app/(dashboard)/settings/SettingsForm.tsx] — already flagged as a known scope gap in this story's own Completion Notes List; no `removeLogo` service/Server Action was ever specified.

## Deferred from: code review of story-1-9-gym-branding-operational-settings (2026-07-10)

- Any authenticated staff role (manager/receptionist/coach) can read the full Settings payload, including `gym_token` (the check-in QR secret), via direct route access to `/settings` [apps/dashboard/services/gym-settings.ts:50-56] — `getGymSettings` relies on the "read own gym" SELECT policy from `0009_auth_hook_gym_claims.sql`, which predates this story and is not owner-scoped; only the Sidebar nav link hides the route from non-owners. Writes are correctly RLS-enforced (owner-only), but this read-side exposure isn't new or widened by this story — pre-existing since Story 1.3/1.8. Revisit if `gym_token` should be owner-scoped at the RLS SELECT level, or narrowed to a dedicated owner-only view.

## Deferred from: code review of story-1-8-gym-owner-login-role-filtered-dashboard-shell (2026-07-10)

- Suspense fallback swaps to a second, disconnected `LoginForm` instance while `searchParams` resolves [apps/dashboard/app/auth/login/page.tsx] — theoretically loses typed input if the swap happens after the user starts typing; low practical likelihood since `searchParams` resolution involves no real I/O (near-instant, single server-render pass), and a proper fix (e.g. React's `use()` hook instead of a fallback swap) is disproportionate for a foundation-shell story. Revisit if real users ever report losing login-form input.

## Deferred from: code review of story-1-6-super-admin-tier-management-gym-lifecycle, patch verification pass (2026-07-09)

- Before/after audit value capture (`updateGymStatus`/`updateGymTier`/`updateGymCapOverride`) is two non-atomic PostgREST round trips (a SELECT then a separate UPDATE), not one transaction [apps/super-admin/services/gyms.ts] — under concurrent admins editing the exact same gym in the same narrow window, the recorded `previous_*` audit value could reflect a stale read; closing this properly needs a new atomic `SECURITY DEFINER` RPC (matching `platform_metrics()`/`gym_member_count()`'s precedent), a real scope increase not justified at this platform's current scale (NFR-009: 1-3 gyms). Revisit if concurrent super-admin usage becomes real.
- The no-op guard's UPDATE (`updateGymStatus`/`updateGymTier`/`updateGymCapOverride`) still executes unconditionally, before the no-op comparison, even when the value is unchanged [apps/super-admin/services/gyms.ts] — currently harmless since no `updated_at`/`updated_by` trigger exists anywhere in the schema (verified via grep across all migrations); revisit if such a trigger is ever added to `gyms`.
- `GymsPageClient`'s `search`-prop resync `useEffect` could theoretically overwrite a fast re-typed search value against a slow navigation round trip [apps/super-admin/app/(admin)/gyms/components/GymsPageClient.tsx] — narrow timing window; this app has no live/debounced search (URL only updates on explicit Enter/Search-button submit), so realistic exposure is small, and a proper fix needs more invasive state-management restructuring than the original one-line intent.

## Deferred from: code review of story-1-6-super-admin-tier-management-gym-lifecycle (2026-07-09)

- `gyms` UPDATE RLS policy (`super_admin_update_gyms`) is not column-scoped — grants Super Admin write access to every `gyms` column, not just `status`/`tier_id`/`member_cap_override` [supabase/migrations/0011_super_admin_tier_gym_lifecycle.sql] — matches this story's own documented design decision that RLS authorizes by role, not by which columns an UPDATE touches; worth narrowing in a future migration if the broader security surface becomes a concern.
- `gyms.capacity` (pre-existing nullable integer, migration `0002_gyms_and_tiers.sql`) and the new `gyms.member_cap_override` are two similarly-named cap concepts with no documented relationship — pre-existing column, untouched by and unreferenced anywhere in current app code, not caused by this story's change.
- `listGyms()` uses `count: "exact"` on every page load/search/filter/pagination call [apps/super-admin/services/gyms.ts] — performance/scale concern only, not a correctness bug, negligible at current gym counts.

## Deferred from: code review of story-1-5-super-admin-create-onboard-a-gym (2026-07-08)

- Multi-step `createGym` orchestration via 5 separate round-trips rather than one Postgres transaction [apps/super-admin/app/(admin)/gyms/actions.ts] — already the best achievable design given `auth.admin.createUser` is a GoTrue API call, not a SQL operation, so true single-transaction atomicity isn't possible regardless; the actionable mitigation (fixing the missing `gyms` DELETE RLS policy) was applied as a patch, not a redesign.
- `is_super_admin()`/JWT claims have no DB-backed revocation check (a de-provisioned Super Admin retains access until token refresh) [supabase/migrations/0010_super_admin_gym_provisioning.sql] — pre-existing characteristic of the entire claims-hook system built in Story 1.3, not introduced by this story.
- `idx_gyms_name_unique` isn't created `CONCURRENTLY` [supabase/migrations/0010_super_admin_gym_provisioning.sql] — real but inconsequential at current/pilot scale (NFR-009: 1-3 gyms), and Supabase migrations run inside a transaction where `CONCURRENTLY` typically isn't usable anyway.
- `listGyms()` has no pagination [apps/super-admin/services/gyms.ts] — a real scalability gap relative to the "hundreds of gyms" architectural target, and SA-02's own mockup shows pagination controls that weren't built this story. Natural fit for Story 1.6, which already extends the Gyms pages.
- Audit log stores the owner's phone (PII) in an immutable jsonb column with no redaction/retention policy [apps/super-admin/services/gyms.ts, `log_audit_event` metadata] — pre-existing, already-accepted tradeoff of the whole `audit_log` design from Story 1.4, not unique to this story.
- AC #3's tenant isolation was verified via manual/pgTAP testing rather than a committed automated test exercising the real `createGym` code path end-to-end — consistent with this project's documented "no automated E2E dashboard testing in V1" standard and the lack of a browser-automation tool in this environment.
- A stale/deleted `tierId` at Create Gym submit time would cause an FK violation mapped to the generic fallback error [apps/super-admin/app/(admin)/gyms/actions.ts] — not reachable today since Story 1.6 (tier deletion) hasn't shipped; revisit when it does.

## Deferred from: code review of story-1-1-monorepo-starter-initialization (2026-07-05)

- next/@supabase deps pinned to "latest" undermines --frozen-lockfile determinism [apps/dashboard/package.json, apps/super-admin/package.json] — pre-existing behavior of the official `create-next-app -e with-supabase` starter, not introduced by hand-authoring; worth pinning to real semver ranges in a later hardening pass.
- TypeScript version spread across the workspace (5.9.2 exact in root/packages/types, ^5 in apps/dashboard & apps/super-admin, ~6.0.3 in apps/mobile) [package.json, apps/dashboard/package.json, apps/mobile/package.json] — stems from using two different official starter ecosystems (Next.js vs Expo), each with its own TypeScript convention; harmonize once versions stabilize.
- packages/types has no `transpilePackages` wiring in either Next app's config (apps/dashboard/next.config.ts, apps/super-admin/next.config.ts) — currently harmless since the package only exports `export {}` (pure types, erased at compile time), but will matter the moment it gains runtime code (Zod schemas, error mapping, Supabase client factory) rather than type-only exports, which this story's own scope explicitly defers to later stories.
- No root-level tsconfig.json, only tsconfig.base.json (repo root) — common in Turborepo setups since the root has no source files to typecheck, but means opening the repo root directly in an editor has nothing to resolve against.
- ~~.env.example bundles a single shared SENTRY_DSN variable across three apps (dashboard, super-admin, mobile) instead of per-app naming — inconsistent with the Supabase vars directly above it, which are explicitly duplicated per-framework (NEXT_PUBLIC_* vs EXPO_PUBLIC_*); its own comment says "wired in a later story," so revisit naming scheme when that story lands.~~ **RESOLVED (Story 14.1, 2026-09-02):** the shared `SENTRY_DSN` placeholder is split into `NEXT_PUBLIC_SENTRY_DSN` (dashboard, super-admin) and `EXPO_PUBLIC_SENTRY_DSN` (mobile), matching the existing `NEXT_PUBLIC_POSTHOG_KEY`/`EXPO_PUBLIC_POSTHOG_KEY` per-framework precedent — Sentry is now wired end-to-end (all three apps' error capture, environment tagging). See `docs/decisions.md`'s 2026-09-02 Story 14.1 entry.

## Deferred from: code review of story-1-2-supabase-region-verification-spike (2026-07-05)

- `npx supabase projects list` failed with `LegacyPlatformAuthRequiredError` and wasn't retried with a token/login — future spikes (Notch Pay 4.1, SMS/OTP 2.1) remain dependent on manual Dashboard screenshots for region confirmation rather than a scriptable, auditable check.
- The "if region does NOT match" project-recreation/env-swap/re-verify procedure was never exercised in this story (the existing project's region happened to match) — untested path, flag for whichever future spike first hits a mismatch.
- No raw measurement artifacts (exact curl commands, raw output, Dashboard screenshot) were retained alongside the summarized figures in `docs/decisions.md` — the sole audit trail for an "irreversible" decision is paraphrased narration.

## Deferred from: code review of story 1-3-tenant-isolation-foundation-jwt-claims-hook-rls-deny-all (2026-07-06)

- No CHECK constraints on monetary/numeric columns (`tiers.monthly_price/annual_price`, `plans.price`, `payments.amount`, `gyms.grace_period_days/capacity/alert_auto_dismiss_minutes/member_cap`) — all silently accept negative values; belongs with the Epic 2/4 feature stories that populate and validate these values.
- `subscriptions` has no `CHECK (expiry_date > start_date)` and `plans.annual_discount_percent` has no bounds check (e.g. 0–100) — belongs with Epic 2/3 feature stories.
- `payments.provider_transaction_ref` is globally unique rather than gym-scoped — two unrelated gyms' manual/cash payments could collide on a placeholder reference string; payments business logic owned by Epic 4.
- `users.phone` has no `UNIQUE` constraint despite being described as the platform's primary identity mechanism (FR-001) — belongs with Epic 2's phone-OTP onboarding stories (2-1, 2-6), which will define real uniqueness/reuse semantics.
- `handle_new_user()` (the `auth.users` insert trigger) has no exception handling — unlike the login hook, a signup failure here fails loudly by aborting the `auth.users` insert; may be correct behavior but worth an explicit decision when Epic 2's onboarding flow is built.
- `job_runs.status` is nullable with no documented semantics for NULL (presumably "still running") — low severity, unused until Epic 3/4 cron jobs land.

## Deferred from: dev of story 1-4-append-only-audit-log-foundation (2026-07-08)

- ~~`supabase test db` could not be run~~ — resolved same day: Docker was found already running under WSL2 (Story 1.3's stack was already up there). Ran `supabase db reset` + `supabase test db` for real; all 46 assertions pass.
- ~~`packages/types/src/database.ts` was not regenerated~~ — resolved same day via `supabase gen types typescript --local` against the same local Docker Postgres.
- `log_audit_event()`'s caller-role boundary (the part of the "never trust caller-supplied actor" design that specifically matters) is only exercised by pgTAP calling it as `authenticated` via `set local role` + `set_config('request.jwt.claims', ...)` — not by a real end-to-end call through Supabase's actual PostgREST/RPC layer. Story 1.3's own review found two real bugs (search_path resolution, RLS-blocking-the-hook-itself) that only manifested via genuine end-to-end testing, not pgTAP alone. Worth the same manual verification pass once Epic 2/4 wires the first real `log_audit_event()` call site.
- This project's dev environment situation (Docker/Supabase CLI availability) turned out to be inconsistent across sessions/shells on the same machine — available under WSL2, unavailable from the primary shell. Worth standardizing (e.g. always working from WSL for anything `supabase`-related) so this isn't rediscovered story by story.

## Deferred from: code review of story-1-4-append-only-audit-log-foundation (2026-07-08)

- No consistency constraint between `target_entity_id`/`target_entity_type` (can be set independently, producing an ambiguous reference) [supabase/migrations/0007_audit_log.sql:26-27] — belongs with whichever feature story first populates these fields and can define the real consistency rule.
- Empty-string `action_type` bypasses the NOT NULL constraint (`''` satisfies NOT NULL) [supabase/migrations/0007_audit_log.sql:22] — low severity, matches the same class of gap Story 1.3 already deferred for other business-value columns (no CHECK constraints on monetary/business fields).
- Tests key off `action_type` string as a pseudo-unique row identifier rather than the actual returned `id` [supabase/tests/audit_log_immutable.test.sql] — a test-robustness improvement (fragile for future test additions reusing an action_type string), not a correctness bug in the current suite.
- The system-caller + gym-scoped `p_gym_id` combination is never tested (system-caller tests only use `p_gym_id = null`) [supabase/tests/audit_log_immutable.test.sql] — coverage gap only; both halves (system-caller path, gym_id passthrough) are independently tested elsewhere.

## Deferred from: code review of story-2-7-member-app-goal-experience-plan-confirmation (2026-07-18)

- Unrelated schema churn bundled into `database.ts` regeneration (`otp_resend_attempts`, `check_otp_resend_allowed`, `record_otp_resend`, `caller_has_membership`, `phone_has_membership`, `users.photo_url`, and `gym_effective_member_cap`'s return type narrowing from `number | null` to `number`) [packages/types/src/database.ts] — reflects drift from migration 0019 that had never been captured by a `gen-types` run until this story; not introduced by Story 2.7's actual schema changes. The `gym_effective_member_cap` null→non-null narrowing specifically is worth a follow-up check that no downstream code relies on it possibly being null.

## Deferred from: code review of story-2-10-automated-member-invite-via-evolution-api (2026-08-14)

- `sendMemberInvite` has no `try`/`catch` around `getMemberForInvite`/`getDashboardShellContext` — a rare `getClaims()` SDK throw would reject uncaught and break this file's documented `{data, error}` never-throws contract. The same unaddressed risk already exists via `Promise.all` in 5+ `page.tsx` routes across this app (`page.tsx`, `attendance/page.tsx`, `audit/page.tsx`, `members/page.tsx`, `payments/page.tsx`) — not something to patch in this one function without a broader app-wide decision on how (or whether) to harden every `getDashboardShellContext()` call site. [apps/dashboard/app/(dashboard)/members/actions.ts:226-234]
- `handleSendInvite`'s async state updates (`setSendingInviteId`/`showToast`/`setInvitingMember`) aren't guarded against the component unmounting mid-request — a dev-only React warning in an edge case, matching this app's existing pattern elsewhere in the codebase (not novel to this diff). [apps/dashboard/app/(dashboard)/members/components/MembersPageClient.tsx:194-224]

## Deferred from: code review of story-4-11-tara-money-webhook-signature-verification (2026-08-17)

- `index.ts`'s happy path (valid signature → payments lookup → `payment_webhook_events` upsert → `complete_verified_payment` RPC), the unknown-`providerKey` 404, and the `/initiate/<providerKey>` route are entirely untested at the route level. Out of this story's stated scope (Task 3's route-level bullet only required negative-path testing), but a real, valuable gap worth a dedicated future story on `index.ts`'s happy-path coverage. [supabase/functions/payment-webhook/index.ts]
- `payment-webhook`'s receive route accepts any HTTP method (no `405` for non-`POST`, unlike `handleInitiate`'s explicit check) — pre-existing production behavior, unrelated to this diff. [supabase/functions/payment-webhook/index.ts:193]
- `Deno.env.set(...)` at module scope in both new test files is never restored/deleted — an inherited pattern from `send-sms-hook`'s existing tests (Story 2.9), not new to this diff, but a real cross-file env-pollution risk if more `payment-webhook` test files are ever run together in one `deno test` invocation. [supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.test.ts, supabase/functions/payment-webhook/index.test.ts]
- Type-confusion payloads (wrong type rather than missing field, e.g. `businessId: 123`) are untested — code already correctly rejects these via `typeof` checks in `isTaraMoneyWebhookPayload`, so this is pure coverage-completeness, not a behavior gap. [supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.test.ts]
- `index.test.ts`'s three `401` assertions never check response body content — low risk today since `jsonResponse(401)` returns `{}`, but gives no regression signal if internal error detail (e.g. `fetchError.message`) starts leaking into the body later. [supabase/functions/payment-webhook/index.test.ts]
- The cross-tenant test's payload is minimal (omits `originalAmount`/`mobileOperator`/etc.), proving less than a fuller fixture would about the documented Story 4.13 (AD-15) gap it's meant to evidence. [supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.test.ts:218-230]
- The route-level "well-formed JSON but fails schema validation" case (e.g. missing `businessId`) is only unit-tested on `TaraMoneyProvider` directly, not exercised through `index.ts`'s handler — only the JSON-parse-throws case is tested at the route level. [supabase/functions/payment-webhook/index.test.ts]

## Deferred from: code review of story-12-1-class-creation-scheduling (2026-08-19)

- No guard anywhere (schema, service, or UI) against double-booking a coach across two classes with overlapping schedules -- real gap, but no AC in this story or epic asks for scheduling-conflict detection. [supabase/migrations/0057_class_creation_scheduling.sql, apps/dashboard/services/classes.ts]
- `updateClass`'s 0-rows-affected branch collapses "class doesn't exist," "wrong gym," and "logged-in as non-manager/owner" into the same generic "Class not found" message -- matches this codebase's existing `plans.ts`/`coaches.ts`'s own established not-found discipline, not a regression introduced by this story. [apps/dashboard/services/classes.ts:313-315]
- Timezone handling is incomplete on both the write and read paths for displaying/capturing class sessions -- `ClassModal` captures the one-off date/time using the browser's local timezone offset with no adjustment to the gym's own timezone, while the recurring path explicitly converts via `at time zone v_gym_timezone` in SQL; and `scheduleSummary()`/`nextSessionLabel()` render every session via `toLocaleString()` using the browser's local timezone with no gym-timezone plumbing at all. The display half matches this codebase's existing, documented, accepted convention (see `attendance.ts`'s comment, citing this same `deferred-work.md`/`0022_manual_renewal_reset.sql:60-64` precedent) of not converting timestamps to gym-local time in the dashboard UI -- not new to this story. The write-path half (one-off capture) is real and story-specific, but a correct fix requires a column-semantics redesign (submitting a naive local timestamp and converting via gym timezone in SQL, matching the recurring path) touching the schema, both RPCs, and the edit-prefill round trip -- worth a deliberate follow-up, not a rushed patch. [apps/dashboard/app/(dashboard)/classes/components/ClassModal.tsx:198, apps/dashboard/app/(dashboard)/classes/components/ClassesPageClient.tsx:47,59]

## Deferred from: code review of story-12-2-class-booking-with-capacity-enforcement (2026-08-19)

- `class_bookings` has no standalone index on `member_id` or `gym_id` (only the composite unique `(class_session_id, member_id)`) — both RLS policies (member-ownership `EXISTS` on `member_id`, staff scoping on `gym_id`) will sequence-scan as the table grows — deferred, low severity at current scale. [supabase/migrations/0058_class_booking_with_capacity_enforcement.sql]
- Lowering a class's `capacity` below its current booked count (via Story 12.1's `updateClass()`) is unguarded and untested — existing bookings just remain valid, only new bookings get blocked. No AC in this story or Story 12.1 asks for capacity-shrink handling. [apps/dashboard/services/classes.ts]
- `book_class_session()` locks only the `class_sessions` row (`for update of cs`), not `classes` — a concurrent `updateClass()` capacity edit mid-transaction has a narrow theoretical race window against the capacity value read in the same query. [supabase/migrations/0058_class_booking_with_capacity_enforcement.sql:494-498]
- Dashboard `listClasses()`'s new booking-count fetch (`class_bookings` scoped to `nextSessionIds`) has no `.range()`/pagination — would silently undercount once results exceed PostgREST's default row cap. Unlikely at current gym-membership scale. [apps/dashboard/services/classes.ts:150-176]
- Subscription-row selection (`order by created_at desc limit 1`, no status tiebreak) could pick a stale/lapsed row over a currently-active one for eligibility purposes — pre-existing pattern copied verbatim from `check_in()` (0034), not introduced by this story, now enforced in a second place. [supabase/migrations/0058_class_booking_with_capacity_enforcement.sql:479-483]

## Deferred from: code review of story-6-6-class-reminder-notification (2026-08-19)

- `send_class_reminder()`'s dispatch row and its trailing status update aren't crash-safe against a mid-loop failure — a failure between the dedupe insert and the final `update ... set status` rolls back the whole call (including already-inserted delivery rows for tokens that succeeded and already fired their `net.http_post`), un-deduping the booking for the next tick. Architecturally identical to `0045`/`0046`/`0056`'s send-function shape, not introduced by this diff. [supabase/migrations/0059_class_reminder_notification.sql:124-181]
- `class_reminder_deliveries.status = 'no_tokens'` conflates "zero registered devices" with "every enqueue attempt threw" — byte-for-byte the same `status = case when v_delivery_count = 0 then 'no_tokens' else 'queued' end` shape as `0045`, not new to this diff. [supabase/migrations/0059_class_reminder_notification.sql:178-181]
- `run_class_reminder_job()`'s `member_preferences` inner join has no defensive left-join fallback if a member ever lacked a preferences row — identical join shape to `0056`; currently unreachable in practice since `0047`'s `after insert on members` trigger + backfill guarantee exactly one row per member and only `service_role` can delete one. [supabase/migrations/0059_class_reminder_notification.sql:436]
- `class_reminder_dispatches.gym_id` is stored but never cross-validated against the booking/session/class's own `gym_id` — every ledger table in this codebase independently denormalizes `gym_id` with no cross-table check, not new to this diff. [supabase/migrations/0059_class_reminder_notification.sql:18-28]
- RLS is enabled on `class_reminder_dispatches`/`class_reminder_deliveries` with zero policies defined — protection is entirely the absence of `anon`/`authenticated` grants, matching `0045`/`0046`/`0056` exactly. Now compounds across 4 identically-shaped ledger tables; worth a future audit of what happens if a later migration ever grants broad `authenticated` access across schema `private`. [supabase/migrations/0059_class_reminder_notification.sql:64-71]
- `run_class_reminder_job()` has no advisory-lock guard against overlapping its own cron invocations — no job function in this codebase self-guards this way (only `process_notification_deliveries()` takes an advisory lock); correctness is protected regardless by the natural-key `on conflict do nothing`. [supabase/migrations/0059_class_reminder_notification.sql:419-467]
- Migration-numbering coordination with Story 9-1 — this diff claims `0059_class_reminder_notification.sql`; Story 9-1's own sprint-status log entry (already ready-for-dev) states it plans `0059` (enum) + `0060` (RPC/RLS). Whoever picks up 9-1 next must renumber to `0060`/`0061`.

## Deferred from: code review of story-9-5-posthog-analytics-instrumentation (2026-08-20)

- `use-session.ts`'s members-row query doesn't check for a Supabase error — `const { data } = await supabase.from('members')...` destructures only `data`, never `error`; a query failure silently produces `gymId: null`/`isOnboarded: false`, indistinguishable from a legitimate no-gym-yet state. Pre-existing pattern (this diff only added the `gym_id` column to the same select and a second `setState` call), not introduced by Story 9.5. [apps/mobile/src/hooks/use-session.ts:46-54]

## Deferred from: code review of story-10-1-body-profile-progress-entry-logging (2026-08-21)

- `getCurrentMember()` in the new `apps/mobile/src/services/progress.ts` (and ~11 other pre-existing mobile call sites — `use-session.ts`, `(tabs)/profile.tsx`, `onboarding/plan.tsx`, `(tabs)/index.tsx`, `renew.tsx`, `(tabs)/history/index.tsx`, `history/payment/[id].tsx`, `services/subscriptions.ts`, `services/payments.ts`) resolve the caller's "current" member/gym via a most-recently-created, non-deactivated tie-break, never reading `users.active_gym_id` — the mechanism Story 9.6 added specifically so a session can point at a non-most-recent gym membership. Confirmed Story 9.6's own diff (`5f1c51d`) touched only `apps/dashboard`, `packages/types`, `docs/decisions.md`, and migration `0065` — no `apps/mobile` file was updated to read the JWT's `gym_id` claim (which the hook does embed) or `active_gym_id`. This is a systemic, pre-existing mobile-wide gap, not introduced by Story 10.1 — `progress.ts`'s `getCurrentMember()` just copies the same convention already used everywhere else in `apps/mobile`. A multi-gym member who has switched their active gym via the dashboard/mobile gym-switcher can get progress entries (and other mobile writes) attributed to the wrong gym. Real follow-up: either have mobile client code decode `gym_id`/`app_role` directly from the session's JWT claims (already present, never read anywhere in `apps/mobile/src`), or add an `active_gym_id`-aware resolution helper and update all ~12 call sites at once.
- `syncPendingProgressEntries()`/`syncOneProgressEntry()` (`apps/mobile/src/services/progress.ts:145-153,203-228`) can retry a queued entry indefinitely with no dead-letter/give-up path if `getCurrentMember()` returns null (member deactivated while entries were queued offline) or a queued photo's local file URI has been evicted (OS cache clear, app reinstall) — the pending-count banner would never clear in either case. This exact same limitation already exists, unaddressed, in the precedent this story explicitly mirrors (`checkin.ts`'s `syncPendingCheckIns()` loop) — not a new defect introduced here, but Story 10.1 does add a second queue with the same characteristic. Worth a shared fix (e.g., a max-retry-count or explicit "abandoned" state) across both queues in a future story.

## Deferred from: code review of story-10-3-member-progress-screen (2026-08-22)

- Soft-deleting an entry leaves its photo (if any) visible in the photo grid indefinitely, now unassociated with anything in the entries list — `progress_photos` isn't filtered by its parent entry's `deactivated_at`. [apps/mobile/src/services/progress.ts:417-434] — minor UX gap not required by this story's ACs, needs a product call on cascading behavior
- No analytics instrumentation on the new delete/photo-sharing-toggle actions, unlike `logProgressEntry` in the same file which calls `captureEvent`. [apps/mobile/src/services/progress.ts] — not required by this story's ACs
- Measurement deltas (`buildMeasurementRows`) show no timeframe label, so a delta could silently span a large, uneven gap between sparse recordings of a given field. [apps/mobile/src/app/(tabs)/progress/index.tsx] — UX polish beyond this story's literal AC scope
- Zero automated test coverage for new logic (`deleteProgressEntry`'s zero-row guard, `loadProgressScreenData`'s partial-failure handling, `resolveDeltaColor`, `buildWeightChartGeometry`). [apps/mobile/src/services/progress.ts; apps/mobile/src/app/(tabs)/progress/index.tsx] — pre-existing: apps/mobile has no test runner anywhere in the codebase, not introduced by this diff
- `Alert.alert`'s reliability on the web tab-bar target for the delete-confirm flow is unverified. [apps/mobile/src/app/(tabs)/progress/entries.tsx] — pre-existing pattern already used throughout the codebase (profile.tsx, LogEntrySheet), not introduced by this diff

## Deferred from: code review of story-10-4-coach-portal-progress-tab (2026-08-22)

- `getMemberProgressData()`'s `progress_entries` query has no cap, unlike the sibling `progress_photos` query's `.limit(60)`. [apps/dashboard/services/coaches.ts:537-551] — real scalability concern for long-tenured members but matches the story's own "Do not build: pagination on progress entries/photos (pilot scale)" scope exclusion; not actionable within this story's scope.

## Deferred from: code review of story-11-3-payment-due-reminders-one-tap-pay (2026-08-28)

- The Vercel Cron reminder job (`apps/dashboard/app/api/cron/saas-billing-reminders/route.ts`) processes owners sequentially within each gym and gyms sequentially overall, with no `maxDuration` route-segment export and no batching/`Promise.all`. At current gym counts this is fine, but as due-gym/multi-owner counts grow, this risks exceeding Vercel's function execution limit mid-run with no recovery beyond the next day's retry via the offset schedule. Real follow-up: add `maxDuration`, and/or parallelize per-owner sends with a bounded concurrency limit.

## Deferred from: code review of story-11-3-payment-due-reminders-one-tap-pay, Group 3 (2026-08-28)

- `apps/dashboard/services/billing.ts` (RPC calls, `FunctionsHttpError`/`gym_credentials_unavailable` parsing) and the new `payNow`/`getBillingInfo`/`saveNotificationEmail` Server Actions have no dedicated unit/action-level tests, unlike the analogous Flow A precedents (`payments.initiatePayment.test.ts`, `actions.paymentProvider.test.ts`). Only indirectly exercised via `SettingsForm.billing.test.tsx`'s mocked `./actions`. Real follow-up: add `services/billing.test.ts` and an actions-level test file mirroring those precedents.
- A page reload mid-payment loses the client-side polling watch (`watchedPaymentId` is plain `useState`, not persisted). Re-triggering Pay Now then hits the RPC's `payment_already_pending` guard, but `initiateSaasBillingPayment()` only special-cases `gym_credentials_unavailable` from the Edge Function response — the RPC rejection falls through to a generic error with no indication a payment is already in flight and no way to resume watching it. Narrow (requires a reload during the ~5-45s pending window) and non-destructive, but a real UX gap. [apps/dashboard/services/billing.ts:156-159]

## Deferred from: dev-story of story-11-4-tenant-suspension-enforcement (2026-08-28)

- `saas_billing_payments` has only `super_admin_read_saas_billing_payments` (0069) — no gym-staff/Owner SELECT policy at all. `fetchSaasBillingPaymentStatus()` (`apps/dashboard/lib/realtime/paymentStatus.ts`), the pending-payment poll Story 11.3's "Pay Now" button relies on, is called client-side by the Owner's own session and reads this exact table directly — every poll tick returns 0 rows (RLS-denied, not an error) for a real Owner, so the "verified" branch that clears the pending state and shows the confirmation toast can never fire from the client poll alone. Found while extracting the Pay Now flow into the new shared `PayNowButton` component (reused, unchanged, by this story's suspended-gym Owner recovery screen) — pre-existing in Story 11.3's shipped code, not introduced or worsened by this story. Not a correctness bug (the real payment confirmation happens server-side via the webhook regardless), but the UI-side "payment confirmed" toast/auto-refresh this component promises never actually triggers for a real Owner today; a manual page refresh is the only way to see the updated state. Real follow-up: add an Owner-scoped SELECT policy on `saas_billing_payments` (e.g. `gym_id = private.gym_id() and (auth.jwt() ->> 'app_role') = 'owner'`, mirroring `gym_staff_read_own_payments`' shape) so the poll can actually see its own gym's row. [apps/dashboard/lib/realtime/paymentStatus.ts:75-87; supabase/migrations/0069_saas_billing_payments.sql:34-37]

## Deferred from: code review of story-11-5-super-admin-billing-view (2026-08-30)

- `record_out_of_band_saas_billing_payment()`/`apply_saas_billing_credit()`'s final `UPDATE ... WHERE status <> 'deactivated'` guard never checks its own row count — a concurrent deactivation between the initial `SELECT` and this `UPDATE` leaves a phantom "verified" payment row / a false "credit applied" result whose reported anchor-date was never actually written. Pre-existing pattern: `complete_verified_saas_billing_payment()` (Story 11.3, `0072_saas_billing_reminders_one_tap_pay.sql:65-71`) established this exact unchecked-row-count shape and was already reviewed under it; all three billing-clock-reset functions now share it. Recommend a dedicated follow-up story auditing all three together. [supabase/migrations/0075_super_admin_billing_view.sql:96-104, 146-154]
- `apps/super-admin` has zero Vitest test infrastructure (no `vitest.config`, no `.test.ts` anywhere in the app) — this diff's two ported messaging helpers (`EvolutionApiMessageProvider.ts`, `sendTwilioSms.ts`) lost the sibling `.test.ts` coverage their `apps/dashboard` originals have, and the new Server Actions/UI ship with none either. Pre-existing, project-wide gap (open action item since epic 7: "make an explicit, one-time decision on the 'no test runner' question"), not introduced by this story beyond the app's existing baseline. [apps/super-admin/lib/messaging/EvolutionApiMessageProvider.ts, apps/super-admin/lib/messaging/sendTwilioSms.ts, apps/super-admin/app/(admin)/billing/actions.ts]

## Deferred from: code review of story-11-6-cross-flow-reconciliation-beta-accommodation (2026-08-30)

- ~~`docs/decisions.md`'s new "structurally prevented" claim for cross-flow misrouting covers only one direction — nothing in `gym_payment_credentials`/the Story 4.13 connect flow prevents a gym from registering `business_id_plain` equal to the platform's own `TARAMONEY_BUSINESS_ID` at connect time. Pre-existing, not introduced by this diff. [docs/decisions.md; supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.ts:290-293]~~ **RESOLVED (Story 4.16, 2026-09-01):** `connect_gym_payment_credentials()` (`supabase/migrations/0083_platform_business_id_collision_guard.sql`) now rejects a `business_id_plain` matching the platform's own account, resolved via a new `platform:taramoney:business_id` Vault secret. See `docs/decisions.md`'s 2026-09-01 Story 4.16 entry for full design rationale.
- `payment_discrepancies_target_exclusive` CHECK (new in this story) only forbids `payment_id`/`saas_billing_payment_id` being non-null simultaneously — doesn't require at least one populated for a non-`missing_internal_record` row. Mirrors the identically-shaped, already-accepted `payment_webhook_events.matched_target_exclusive` (0069) precedent; the job's own inserts never actually produce an orphaned row in practice. [supabase/migrations/0076_cross_flow_reconciliation_beta_accommodation.sql:22-24]
- No supporting index for `saas_billing_payment_id`-keyed RLS/Super-Admin lookups on `payment_discrepancies` — matches an already-accepted deferred pattern from Story 11.2's own code review. [supabase/migrations/0076_cross_flow_reconciliation_beta_accommodation.sql]
- No `throws_ok` test proving `payment_discrepancies_target_exclusive` (or its identically-shaped 0069 precedent `matched_target_exclusive`) is actually enforced by Postgres — perpetuates an existing untested-constraint gap rather than introducing a new one. [supabase/tests/payment_reconciliation_job.test.sql]
- `ARCHITECTURE-SPINE.md` AD-14's "one shared function/module called by both cron jobs" (plural) wording is confirmed stale — only one cron job has existed since `0070`. Correctly flagged in this story's migration comment and `docs/decisions.md` but left unfixed pending user sign-off, out of this story's scope. [_bmad-output/planning-artifacts/architecture/architecture-gym_os-2026-08-11/ARCHITECTURE-SPINE.md#AD-14]

## Deferred from: code review of story-11-7-pay-now-tier-selection-alternate-payment-methods (2026-08-31)

- `handleInitiateLink()` authorizes purely on payment-row *state* (`status === "processing" && provider_transaction_ref === null`), with no session/ownership check — identical trust model to the pre-existing `handleInitiate()` (both routes run with `verify_jwt = false` by design, per Story 4.2's own accepted Dev Notes). This story extends that already-accepted pattern to a new action (minting a live TaraMoney hosted-checkout link) rather than merely triggering a USSD prompt — worth a maintainer's fresh look given the different consequence profile, though the actual exploit value is low (an attacker holding a stranger's `paymentId` only gets a link that would pay *for* that stranger's subscription if used, not extract anything from them) and guessing another gym's `saas_billing_payments.id` UUID isn't feasible without an existing leak. [supabase/functions/payment-webhook/index.ts:313-326]
- The link-fallback `UPDATE` (persisting `provider_transaction_ref` for a link-originated row) has no `.is("provider_transaction_ref", null)` guard mirroring its own preceding `SELECT`'s filter, so two concurrent webhook deliveries for the same row could both pass the `SELECT` and both write. Low real-world impact: `complete_verified_saas_billing_payment()` is itself idempotent (`where id = p_payment_id and status = 'processing'`), so a double-write of the same ref value can't cause a double-completion. [supabase/functions/payment-webhook/index.ts:661-676]
- The bare-UUID webhook-completion fallback also means a payment-link-originated row can be completed by anyone who supplies its own primary-key UUID as `paymentId` in a signature-verified webhook body — a lower bar than the direct flow's TaraMoney-issued numeric ref. Exploiting this still requires possessing the static `tara-webhook-secret` (already a full compromise) plus a specific gym's private pending-payment UUID (not exposed to anyone but that gym's own Owner session). [supabase/functions/payment-webhook/index.ts:619-676]
- The new Deno-side test coverage (`TaraMoneyProvider.test.ts`'s `createHostedCheckoutLink()` tests, `payment-webhook/index.test.ts`'s `initiate-link` + webhook-fallback tests) was never actually executed this session — no `deno` binary in this devcontainer, syntax-validated via `esbuild` only (transpile-only, asserts nothing). Already disclosed in the story's own Completion Notes; this is the most externally-facing, money-moving new code in the diff with no run regression proof. [supabase/functions/payment-webhook/_shared/payment-providers/TaraMoneyProvider.test.ts, supabase/functions/payment-webhook/index.test.ts]
- `DEFAULT_COUNTRY_CODE = "CM"` is hardcoded in `PayNowButton.tsx` and reapplied every time the dialog opens, regardless of which of the 14 supported countries a given gym actually operates in. Consistent with this codebase's existing Cameroon-first assumptions elsewhere and every gym on the platform today is Cameroonian — becomes a real papercut only once a non-Cameroon gym onboards. [apps/dashboard/components/shared/PayNowButton.tsx:14]
- `handleCountryChange()`'s "don't clobber a number the Owner is typing" guard only recognizes the *immediately previous* country's bare calling-code prefix as safe to overwrite — switching countries twice without typing, or opening the dialog with an `initialOwnerPhone` that happens to start with a different country's own calling code, isn't covered by any test and could silently fail to update the prefix as expected. Narrow, non-destructive (worst case, the Owner retypes the number). [apps/dashboard/components/shared/PayNowButton.tsx:129-140]
- No pgTAP assertion exercises a non-owner member spoofing `app_role: "owner"` in their JWT claim against the new `owner_read_own_gym_saas_billing_payments` policy — the updated `saas_billing_payments.test.sql` now uses an honest `app_role` claim matching real DB state for its owner-path assertion, so AD-3's "reads live state, not the JWT claim" property isn't explicitly re-proven for this specific new policy (though `private.current_member_role()` itself, the primitive the policy relies on, is already exercised elsewhere in the codebase). [supabase/tests/saas_billing_payments.test.sql:49-57]

## Deferred from: code review of story-12-4-member-app-classes-surfaces (2026-08-31)

- `bookRowState()`'s Booked > Full > Book priority logic (`apps/mobile/src/app/(tabs)/classes/index.tsx:28-32`) — the one genuinely new piece of client-side UI logic beyond the MA-16 mockup — ships with no automated test coverage. Pre-existing, project-wide gap: the mobile app has no test framework/runner anywhere in this codebase, the same systemic gap every prior mobile story since Epic 9 has disclosed, not introduced or worsened by this story. [apps/mobile/src/app/(tabs)/classes/index.tsx:28-32]

## Deferred from: code review of story-13-2-coach-authored-workout-plans (2026-08-31)

- `getWorkoutPlan()`'s missing-`gym_id`-claim branch reports the generic `not_found`/"Gym not found" copy for what is actually a session/auth problem — pre-existing pattern, matches `exercises.ts`/`plans.ts`/`coaches.ts`'s identical convention. [apps/dashboard/services/workoutPlans.ts:32]
- New Server Actions (`createWorkoutPlanAction`/`updateWorkoutPlanAction`/`addCustomExerciseAction`) have no dedicated action-layer tests — pre-existing project-wide gap, matches `addSessionNoteAction`/`editSessionNoteAction`'s identical, already-accepted gap. [apps/dashboard/app/(dashboard)/coach/[memberId]/actions.ts]
- `WorkoutPlanModal.tsx`/`WorkoutPlanTabContent.tsx` have zero component-level (RTL/Vitest) test coverage — pre-existing project-wide gap, no dashboard modal in this codebase has component-level tests today. [apps/dashboard/app/(dashboard)/coach/[memberId]/components/WorkoutPlanModal.tsx; apps/dashboard/app/(dashboard)/coach/[memberId]/components/WorkoutPlanTabContent.tsx]

## Deferred from: code review of story-13-3-member-plan-view-completion-tracking (2026-08-31)

- `markAllComplete` issues one sequential awaited round-trip per exercise instead of a single batched write — real but non-blocking (the loading spinner covers the whole operation, so it's slow rather than silently broken); batching safely would need to work out per-row `23505`/conflict handling across both the online and offline branches, which is more than a one-line patch. [apps/mobile/src/app/workout-plan.tsx:173-190]

## Deferred from: code review of story-13-4-plan-handoff-on-coach-reassignment (2026-08-31)

- `take_ownership_of_workout_plan()` and `get_workout_plan_viewer_context()` copy forward the pre-existing non-`STRICT` `select ... into` coach-lookup (`where user_id = auth.uid() and gym_id = v_gym_id and role = 'coach'`, no `deactivated_at is null` filter, no `LIMIT`) from `create_workout_plan()`/`update_workout_plan()` (0080:131,224) — a re-hired coach with two `role = 'coach'` `members` rows in the same gym could nondeterministically resolve to a stale row. Real, but not introduced by this diff. [supabase/migrations/0082_plan_handoff_on_coach_reassignment.sql:83-85,150-152]

## Deferred from: code review of story-4-16-platform-business-id-collision-guard (2026-09-02)

- No audit of pre-existing `gym_payment_credentials` rows for a collision predating this guard — Stories 4.13–4.15 shipped real per-gym TaraMoney connections before this guard existed, and the new guard only blocks *future* collisions. Low practical risk (would require a gym owner to have already, coincidentally or maliciously, entered GymOS's own real business ID pre-guard), and partially mitigated regardless by `TaraMoneyProvider.verifyWebhookSignature()`'s existing env-var-first routing order (2026-08-30 decision) for old and new rows alike. One-time manual audit follow-up, not a code defect. [supabase/migrations/0083_platform_business_id_collision_guard.sql]
- `decrypted_secret` returning `NULL` on a genuine Vault decryption failure is indistinguishable from "secret not seeded," both silently no-op the guard — a systemic characteristic of every Vault-backed read already in this codebase (shared by `get_gym_payment_credentials_for_service`/`get_gym_payment_credentials_by_business_id`), not something introduced by this diff. [supabase/migrations/0083_platform_business_id_collision_guard.sql:93-96]
- TOCTOU race between the guard's read and the row write — the platform secret could theoretically be seeded/updated to exactly match `v_plain` in the narrow window between the guard check and `pg_advisory_xact_lock`/insert. Requires privileged access to seed Vault secrets, already a fully-trusted actor in this system; negligible practical severity. [supabase/migrations/0083_platform_business_id_collision_guard.sql:93-122]
- No automated reconciliation between `TARAMONEY_BUSINESS_ID` (Edge Function secret) and `platform:taramoney:business_id` (Vault secret) — both are independently operator-managed; drift between them silently defeats the guard. Already disclosed in the runbook's own prose ("if they drift, the guard silently stops matching"); an automated cross-check would be a larger follow-on feature. [docs/deploy-runbook.md:70-77]

## Deferred from: code review of story-14-1-sentry-error-monitoring (2026-09-02)

- No explicit `beforeSend`/PII-scrubbing policy configured across any of the six `Sentry.init()` call sites — decision-needed finding, resolved by the user: accept the SDK default (`sendDefaultPii: false`) as sufficient for this story's "capture only" scope (AC #5) rather than blocking on an explicit scrubbing policy now. Revisit if this platform's Sentry usage grows beyond bare capture (e.g. session replay, request-body capture). [apps/dashboard/instrumentation-client.ts; apps/dashboard/sentry.server.config.ts; apps/dashboard/sentry.edge.config.ts; apps/super-admin equivalents; apps/mobile/src/app/_layout.tsx]
- Manual live verification never exercised a real `global-error.tsx` React-boundary catch or a Server Action crash (`onRequestError`'s `'action'` routeType) — only a generic Route Handler throw (`'route'` routeType) was tested end-to-end against a real Sentry project; the other two surfaces AC #3 names by name were verified structurally (typecheck/build) but not exercised live. Recommend a short follow-up verification pass before relying on this in an incident. [_bmad-output/implementation-artifacts/14-1-sentry-error-monitoring.md:201-209]
- No `release`/`dist` identifier set on any `Sentry.init()` call — without a release tag, a captured error can't be correlated to the deploy/commit that produced it, weakening NFR-007's diagnostic value once more than one deploy has shipped. Deliberately out of this story's "capture only" scope (AC #5); worth a near-term follow-up once a release-naming convention (commit SHA vs. EAS build ID vs. Vercel deployment ID) is chosen. [apps/dashboard/instrumentation-client.ts; apps/dashboard/sentry.server.config.ts; apps/dashboard/sentry.edge.config.ts; apps/super-admin equivalents; apps/mobile/src/app/_layout.tsx]
- `withSentryConfig(...)` sets `silent: true` unconditionally in both `next.config.ts` files — suppresses all future Sentry build-plugin warnings, not just the disclosed missing-`SENTRY_AUTH_TOKEN` case, which could hide a genuine future misconfiguration. [apps/dashboard/next.config.ts:25; apps/super-admin/next.config.ts]
- No tracked follow-up ensures the new DSNs actually get added to Vercel/EAS production project settings — per `docs/deploy-runbook.md`'s own updated text, production hosting still has no DSN configured after this diff merges; the only record of that gap is doc prose. [docs/deploy-runbook.md]
- No automated test coverage exercises any of the six no-DSN-no-crash init guards (AC #2) — a future regression (e.g. someone removing a guard) would only be caught by manual verification, not CI. [apps/dashboard, apps/super-admin, apps/mobile Sentry init call sites]

## Deferred from: on-device QA of Epic 15 mobile screens (2026-09-02)

- Home's `loadHome()` unconditionally blanked every field back to `null`/`[]` at the top of every call, including the `useFocusEffect` refetch that fires on every tab revisit — since React Navigation keeps tab screens mounted (not remounted) across switches, this meant a full spinner + blank-screen flash on every single visit to Home, not just cold app launch. User-observed on a real device over a deliberately slow connection (tunneled dev backend), asked to fix rather than defer. **Resolved**: `loadHome()` now only blocks on a spinner/error screen before the first successful load of the session (`hasLoadedOnce`); once data is on screen, a background refresh (or a background failure) leaves it visible instead of discarding it, and each field is set unconditionally on its own success path (rather than relying on the removed blanket reset) so a field that legitimately becomes false/null on a real refetch — e.g. a plan lapsing — still updates correctly. The one exception: a failed *subscription-status* refetch always still surfaces the full error screen, even past first load, since silently continuing to show a possibly-stale "Active" status is a real trust/compliance risk on a payment-adjacent screen. This is intentionally **session-lifetime only** (component state, no `AsyncStorage`/cross-restart persistence) — matches this codebase's own existing documented stance (`services/progress.ts`'s `cachedProgressPayload` comment: "this codebase has no persistent cross-app-restart read cache anywhere"). A true persistent cache (surviving app restarts) was explicitly *not* added — that's a bigger, separate decision (encryption-at-rest and a staleness policy for money-adjacent fields) this project has already chosen not to make casually. Profile's own loader was checked and found not to have this bug (it fetches once per mount, not per focus). [apps/mobile/src/app/(tabs)/index.tsx]

## Deferred from: code review of story-6-7-notification-history-preferences-screen (2026-09-02)

- N-06's `quiet_gym_alert_dispatches` insert has no `on conflict`/idempotency guard, so a duplicate invocation of `send_quiet_gym_alert()` produces duplicate dispatch and duplicate `public.notifications` history rows — deferred, pre-existing (Story 6.5's deliberate no-natural-key, caller-pre-checks-eligibility rolling-rate-limit design; this story's history insert simply piggybacks on that already-existing behavior, unchanged). [supabase/migrations/0084_notification_history.sql:398-406]
- `self_read_own_notifications`'s `member_id in (select id from members where user_id = auth.uid())` subquery doesn't exclude deactivated memberships, so a member with more than one `members` row (e.g. a former plus a current membership) could read notification history tied to a former/unrelated gym membership — deferred, pre-existing (verbatim-copied from `member_preferences`'s already-shipped RLS policy shape, applied identically across 17+ other member-facing tables; not something this story introduced or could unilaterally fix without touching that shared pattern). [supabase/migrations/0084_notification_history.sql:39-46]

## Deferred from: code review of story-15-3-home-screen-craft-pass (2026-09-02)

- `dayCount` (client-local-midnight date-diff via `daysUntil()`) and `badgeStatus` (server-computed `subscriptionStatus`) aren't reconciled against the same clock — a client with a skewed clock, or near a day boundary in a timezone offset from the server, could see a day count that doesn't quite agree with the status label it's paired with (e.g. "Expiring Soon" shown next to a day count that doesn't match whatever server threshold produced that status). Self-corrects the next day; a proper fix means having the server return the day count, out of scope for this craft-pass story. [apps/mobile/src/app/(tabs)/index.tsx:359-361]

## Deferred from: release-readiness CI hardening (2026-09-02)

- `rls-tests` genuinely failed once on a real GitHub Actions run (`check_out_manual_auto_timeout.test.sql`, assertion 21 — `job_runs` success-row count expected 1, got a different count) with no code change of ours anywhere near it; passed clean on an immediate retry. Root cause suspected, not confirmed: `run_check_in_auto_timeout_job()` is wired to `pg_cron` (migration 0024), and this test's own explicit call to that function races the cron schedule inside the same `supabase start` container — depending on how much wall-clock time has elapsed since boot when this specific test file runs, a cron-triggered invocation can land an extra `job_runs` row before or during the test's own count assertion. Deferred rather than fixed: the real fix (scoping the count to a specific run, e.g. by `created_at` window or a job-run id captured immediately after the test's own call) is a test-isolation change to a passing, pre-existing test, out of scope for this session's deploy-hardening work. [supabase/tests/check_out_manual_auto_timeout.test.sql:285-289; supabase/migrations/0024_check_out_manual_auto_timeout.sql]

## Resolved: the `check_out_manual_auto_timeout.test.sql` cron race (2026-09-06)

Resolves the "Deferred from: release-readiness CI hardening (2026-09-02)" item
above (kept in place as the original record, per this file's append-only
convention). It recurred on the 2026-09-06 push to master -- same file, same
assertion 21 -- and the suspected root cause was confirmed rather than
re-guessed.

**Confirmed cause.** `0024_check_out_manual_auto_timeout.sql` schedules
`run_check_in_auto_timeout_job()` on pg_cron at `*/15 * * * *`, and that
scheduler is live inside the same `supabase start` container the pgTAP suite
runs against. The assertion counted *every* `job_runs` success row for that
job name, so a cron-fired invocation committed by another session -- visible
to the test's transaction under READ COMMITTED -- pushed the count past 1
whenever a run's wall-clock crossed a 15-minute boundary.

**Fix.** Every affected assertion now filters on `started_at = now()`, scoping
the count to the test's own invocation. This works because `now()` is the
*transaction* timestamp: the job records `started_at := now()`, so the row
written by the test's own call inside the test transaction carries exactly
that transaction's timestamp, while a cron-fired invocation runs in its own
transaction with a different one. `cron.unschedule` was rejected as the fix --
inside a rolled-back test transaction it is never committed, so the background
worker never sees it, and committing it would break the sibling assertions
that verify the schedule still exists.

**Scope widened beyond the reported failure.** Four sibling tests had the
identical latent race against their own pg_cron-scheduled jobs and were fixed
in the same pass, rather than waiting for each to flake in turn:
`subscription_lifecycle_cron.test.sql`, `payment_reconciliation_job.test.sql`,
`saas_billing_lifecycle_job.test.sql`, and
`subscription_lifecycle_notifications.test.sql` (the last expects 2, since
both of its invocations share the one test transaction's timestamp).

**Verified by reproducing it, not by reasoning.** Against a local container
holding 125 stray committed success rows, the pre-fix assertion reproduced the
exact CI signature (`Tests: 24 Failed: 1`, failed test 21); restoring the fix
turned the same file green with those rows still present, and all five job
tests pass. Three unrelated failures remain in that local run
(`cleanup_invalid_device_push_token`, super-admin gym visibility,
`platform_metrics`) -- all stale-state artifacts of a long-lived local volume,
in files this change never touches, and all green on CI's fresh container per
the 2026-09-06 run that reported this one failure alone.

**Not fixed here.** Those three tests assert unqualified global counts and so
cannot run against a dirty local database, though nothing concurrent mutates
their subjects during a CI run, so they are not CI-flaky the way this one was.
Making the suite runnable against a non-pristine local DB is a separate piece
of work.

## Deferred from: code review of 1-15-escalation-grant-expiry-and-revocation (2026-09-06)

- **Unbounded revocation audit rows naming arbitrary user ids.** `revoke_gym_data_access()` (`supabase/migrations/0085_escalation_grant_expiry_and_revocation.sql:212`) validates neither that `p_actor_id` refers to a real user nor that any grant exists, and calls `log_audit_event()` before returning even when `v_revoked_count = 0` — behaviour `gym_data_escalation_ttl_revocation.test.sql:294-301` asserts as desired. A Super Admin calling the RPC over PostgREST in a loop with random uuids therefore writes permanent, undeletable rows (`0007_audit_log.sql:108`) into any gym's trail, implying named admins had access revoked. Deferred: reachable only by an already-trusted Super Admin, every such row is itself attributed to its author, and the `revoked_count: 0` metadata distinguishes them to a reader who knows to look. Revisit if a grant-history or compliance-export surface starts treating these rows as authoritative.

- **Expired grants can never be marked revoked.** The UPDATE in `revoke_gym_data_access()` carries `and expires_at > now()` (`supabase/migrations/0085_escalation_grant_expiry_and_revocation.sql:246`), so revoking a grant that lapsed an hour earlier leaves `revoked_at`, `revoked_by` and `revoke_reason` null on the row forever, while `audit_log` records a revocation with a reason and a `revoked_count` of 0. The row state can never distinguish "lapsed" from "someone tried to revoke it after it lapsed". Deferred: authorization-equivalent, since an expired grant grants nothing either way. Revisit when a grant-history view is built, which is where the mismatch becomes visible. Note this also deviates from Task 3's literal wording ("every currently-active grant") without the migration comment explaining the extra filter.

## Deferred from: code review of 1-14-super-admin-member-payment-data-view (2026-09-06)

- **Pager active-page button has no `aria-current="page"`.** `GymMembersTable.tsx`/`GymPaymentsTable.tsx`'s numbered pager conveys the current page only through the `variant="default"` vs `"outline"` visual difference, imperceptible to a screen-reader user. Deferred: pre-existing gap in the `GymsPageClient.tsx` precedent this story was told to copy verbatim; not introduced by this diff. Revisit when the shared pager pattern gets an accessibility pass.

- **No automated regression test guards the member/payment column allow-list.** `listGymMembers`/`listGymPayments` (`apps/super-admin/services/gyms.ts:526-585`) rely entirely on an explicit `.select()` allow-list as the Data Minimization control FR-072 depends on — RLS is row-level, not column-level, so everything becomes readable once escalated. Deferred: `apps/super-admin` has no test runner configured at all (no Vitest, no Playwright), a standing gap already on the retro action list per this story's own Testing Standards section. Revisit when a test runner is added to this app; until then, a future `select("*")` typo here has no regression guard.

- **Loading skeleton always renders the member/payment placeholder blocks, even for non-escalated Super Admins.** `apps/super-admin/app/(admin)/gyms/[id]/loading.tsx:10-19`'s two new skeleton blocks (8 member rows, 6 payment rows) render unconditionally as part of the page's single `<Suspense>` fallback, but `GymMembersTable`/`GymPaymentsTable` render `null` entirely once resolved for the common non-escalated case — causing a brief layout shift on every such page load. Deferred: `loading.tsx` cannot know escalation status ahead of the fetch it is a fallback for, and fixing this cleanly would need a second nested `<Suspense>` boundary around just the member/payment fetches, not a one-line change, and would go beyond Task 5's "plain presentational, no logic" instruction. Revisit if this page's Suspense structure is ever split further.

## Deferred from: code review of 1-16-super-admin-in-app-admin-management-ui (2026-09-07)

- **`findUserByEmail`'s full `auth.users` pagination is now reachable from a request-scoped Server Action.** `apps/super-admin/lib/super-admin-provisioning.mjs:40-55` paginates the Admin API's `listUsers()` over every platform user (not just admins) looking for a case-insensitive email match — previously only invoked from the unbounded CLI script (Story 1.12), now also called synchronously from `createOrPromoteSuperAdmin` (`admins/actions.ts`). As the platform's user base grows this risks the Server Action exceeding its execution time limit for what is conceptually a single-email lookup, with no caching or scale bound today. Deferred: pre-existing function reused in a new context, not a bug in this diff's own logic; revisit if platform user counts grow large enough to make full pagination slow, or build a bounded/indexed lookup path.

- **`list_super_admins()` gates on JWT-claim-based `private.is_super_admin()`, not the live-DB-read `private.is_super_admin_live()`.** `supabase/migrations/0087_list_super_admins.sql:31` uses the claim-based check that Story 1.13/0063 specifically introduced `is_super_admin_live()` to avoid for privilege-sensitive functions (claim staleness risk). Consistent with the most recent precedent (0085/0086's escalation RPCs also use the claim-based check), so not a regression this diff introduces. Deferred: pre-existing codebase convention across all recent SECURITY DEFINER RPCs; revisit if claim staleness is ever tightened codebase-wide rather than function-by-function.

- **Two low-likelihood races in `createOrPromoteSuperAdmin` are unaddressed.** Concurrent submissions for the same brand-new email degrade safely via `auth.users`' own unique-email constraint but surface a generic error to the losing request; concurrent promotions of the same account carry no privilege-escalation risk but can produce two `super_admin_promoted` audit rows for one real state change (`apps/super-admin/app/(admin)/admins/actions.ts:160-240`). Deferred: this app's Super Admin population is explicitly small and tightly held (per this story's own Dev Notes), so likelihood is very low; revisit if provisioning volume or concurrency ever increases.

- **Compensating-cleanup failures are only logged, never alerted or retried.** If deleting a just-created auth user (create-path rollback) or reverting `is_super_admin` (promote-path rollback) itself fails — plausible during the same outage that caused the original audit-log write to fail — the system is left with a silently half-provisioned or incorrectly-privileged account, discoverable only via server logs (`apps/super-admin/app/(admin)/admins/actions.ts:184-191,233-238`). Deferred: matches the exact pre-existing pattern already accepted in `gyms/actions.ts`'s own `deleteAuthUserAndLog`; revisit if/when this codebase adds alerting for compensating-action failures generally.

## Deferred from: code review of 16-2-mobile-country-picker-phone-input-expo (2026-09-07)

- **`buildTaraMoneyCountries` shows English-only country names and is never sorted, unlike the global list.** `apps/mobile/src/components/ui/PhoneInput.tsx:36-42` reads `name`/`callingCode` straight from the shared `TARAMONEY_SUPPORTED_COUNTRIES` constant (`packages/types`), which carries only English names, so the Tara-Money-restricted picker never localizes to French and its rows aren't alphabetized. Deferred: confirmed to be the exact same pattern already shipped on web in Story 16.1 (`apps/dashboard/components/ui/phone-input.tsx`'s own `buildTaraMoneyCountries`), not introduced by this diff; revisit if `TARAMONEY_SUPPORTED_COUNTRIES` itself ever gains per-locale names, fixed consistently across both platforms at once.

- **A prefilled phone value from a country outside the 15-country Tara-Money list silently resets to Cameroon/empty.** `PhoneInput.tsx`'s `deriveFromValue` (`apps/mobile/src/components/ui/PhoneInput.tsx:77-88`) falls back to the default country with an empty national number whenever the current value's country isn't in the active `options` list, with no indication to the user that their real on-file number was discarded. Deferred: identical fallback design already shipped and accepted on web in Story 16.1's `phone-input.tsx`; revisit only if that design is ever revisited on web too.

- **The static `countryNames.ts` table can silently drop a country from the global picker on a future `libphonenumber-js` version bump**, since `buildGlobalCountries` (`apps/mobile/src/components/ui/PhoneInput.tsx:25-34`) filters out any code from `getCountries()` not present in the generated table, with no build-time or CI check enforcing regeneration. Deferred: same generation-convention risk already accepted for the equivalent web static-data approach in Story 16.1; revisit if a dependency bump is ever observed to silently drop countries.

- **`maskPhone`'s slice has no lower-bound guard for a valid E.164 number shorter than `countryCodeLength + 4` digits.** `apps/mobile/src/app/onboarding/otp.tsx:39-41`'s `phone.slice(countryCodeLength, -4)` assumes the national number always exceeds 4 digits once the country code is stripped; previously only reachable for Cameroon numbers, now reachable for any country's edge-case short valid number since Story 16.2 made the country-code length dynamic. Deferred: extends a pre-existing, non-guarded slicing pattern rather than introducing new logic; low probability given upstream E.164 validation. Revisit if a real short-number country is ever added to the supported set.

## Deferred from: code review of 1-17-multi-gym-ownership (2026-09-09)

- **`findUserByEmail` pages every auth user on the platform on every gym creation** (`apps/super-admin/lib/super-admin-provisioning.mjs:51-66`). It walks `listUsers({perPage: 1000})` until it matches or exhausts. Every gym *member* is an `auth.users` row (phone-based identity, FR-001), so this is O(total platform users / 1000) Admin API round trips per `createGym` — and the brand-new-owner case is the worst, since it walks every page, finds nothing, and only then calls `createUser`. Story 1.16 introduced the helper for the Admins page, where the population is a handful of accounts; Story 1.17 moved it onto a path whose input set grows with the entire platform. Deferred: correctness is unaffected and the current population is small, but this degrades as the platform grows. A proper fix means an indexed lookup (the Admin API has no get-user-by-email, so it would mean querying `auth.users` directly with the service-role client) and deserves a deliberate decision rather than a drive-by change.

## Deferred from: code review of 1-18-dev-server-cross-origin-hmr-hydration-failure (2026-09-09)

- **`next: "latest"` makes both `allowedDevOrigins` edits version-fragile with a silent failure mode** (`apps/dashboard/package.json:32`, `apps/super-admin/package.json`). The new entries depend on Next-16-specific matching semantics — the option name itself, `isCsrfOriginAllowed`'s pattern syntax, and the bracketed `[::1]` form (verified: `parseUrl('http://[::1]:3000').hostname === '[::1]'`, so a bare `::1` would never match). A future `pnpm install` picking up a new major can change or drop the option, and the symptom is once again "the page renders but nothing is interactive, and no error names the cause" — exactly the failure the nine-line comment exists to prevent. Deferred: pre-existing dependency policy, not introduced by this diff, and pinning the framework is a project-wide decision rather than a drive-by edit.

## Deferred from: code review of 1-19-gym-switch-stale-page-content (2026-09-09)

- **The regression test pins an element-tree shape, not the re-seeding behaviour it claims to protect** (`apps/dashboard/app/(dashboard)/layout.gymSwitchRemount.test.tsx:89-110`). It reaches into `DashboardLayout(...).props.children`, awaits the async Server Component by hand, and asserts `wrapper.key === "gym-a"`. It never renders through React, so it never demonstrates that a `useState(initial)` child actually re-seeds — moving the key onto `DashboardChrome` (which the story argues against) keeps it green. It is also brittle in the wrong direction: give `DashboardChrome` any second child (a toast host, a portal root) and `props.children` becomes an array, so all three tests die on `undefined.key` rather than on anything meaningful. `expect(...children).toBeTruthy()` at `:110` asserts nothing at all. Deferred: the test does pin the one invariant that matters today, and replacing it with a render-through-React behavioural test is a deliberate test-design change.
- **Dev Notes' "only three components seed state this way" inventory is wrong** (`1-19-gym-switch-stale-page-content.md:100`). Beyond `SettingsForm`, `StaffPageClient` and `PayNowButton`, at least these also seed `useState` from props under `(dashboard)`: `attendance/components/AttendancePageClient.tsx:85`, `members/components/MembersPageClient.tsx:96`, `coach/components/CoachPortalPageClient.tsx:50`, `settings/staff/components/EditStaffModal.tsx:70`, `coach/[memberId]/components/WorkoutPlanModal.tsx:55`, `coach/[memberId]/components/SessionNoteModal.tsx:40`, `components/ui/phone-input.tsx:111`. All sit inside the keyed subtree, so the fix genuinely covers them — only the enumeration is understated. Deferred: documentation accuracy in a shipped story file; no code impact.
- **Unsaved edits on any `(dashboard)` page are now silently discarded by the gym-switch remount** (`apps/dashboard/app/(dashboard)/layout.tsx:129`). Before this fix the edits survived (which was the bug); now the subtree remounts and they are dropped with no dirty-check confirm. Discarding is the safer of the two behaviours — it is what stops Gym A's values being saved into Gym B — but it is still silent data loss from the user's point of view. Deferred: a dirty-state guard is a new feature with its own UX decisions, not a correction to this story.

## Deferred from: code review of 1-20-paynow-dialog-nested-form-hydration-error (2026-09-09)

- **The test fixture maps two different keys to the literal "Pay Now"** (`apps/dashboard/components/shared/PayNowButton.nestedForm.test.tsx:244-245`): `settings.billing.payNow` and `settings.billing.payNowDialogTitle`. Once the dialog is open there are two accessible buttons named "Pay Now" — the trigger and the dialog's submit (`PayNowButton.tsx:296`). Current tests only query before opening, so they pass; any added `screen.getByRole("button", { name: "Pay Now" })` after the click throws "found multiple elements", a confusing failure in a file whose entire subject is what happens after that click. `within(dialog)` scoping or distinct fixture strings would remove the trap. Deferred: an ergonomic hazard for the next author, not a defect in shipped behaviour.
- **`allowedDevOrigins` covers loopback only, not every host the dev servers are reachable on** (`apps/dashboard/next.config.ts:19`, `apps/super-admin/next.config.ts:19`). `next dev` runs with no `-H` in either app, so the server listens on every interface; browsing dev over a LAN IP (phone testing), the devcontainer's forwarded host, or a Codespaces `*.app.github.dev` URL reproduces the identical silently-inert-page failure under a different hostname. Deferred: **decided 2026-09-09 — keep loopback only.** Widening the allowlist is the wrong safeguard. Next's `blockRequest` calls `warnOnce()` before `res.end('Unauthorized')` — on the WebSocket upgrade path too — so the dev-server terminal already prints the exact remedy (`allowedDevOrigins: ['<host>']`) for *any* blocked host, including ones we would never think to pre-list. The multi-hour misdiagnosis happened with the answer already on screen; the fix for that is the pointer now added to both `proxy.ts` files, not a longer allowlist. Widening also adds dev-time attack surface with no demonstrated need. Revisit if LAN/tunnel browsing of the dashboard ever becomes routine.

## Deferred from: code review of 11-8-suspension-enforcement-in-security-definer-rpcs (2026-09-09)

- **`log_audit_event` is granted to `authenticated` and writes the gated `audit_log` at a suspended gym** (`supabase/migrations/0007_audit_log.sql:226-227`). `revoke ... from public; grant execute ... to authenticated, service_role` means any member can `POST /rest/v1/rpc/log_audit_event` directly. The function validates gym *identity* (`p_gym_id` vs `private.gym_id()`) but not status, so it inserts into a `tenant_active_gate` table for a suspended or deactivated gym. Story 11.8's §C is right that it must not be gated — it is called by the recovery paths themselves, and gating it cascades into every one of them. The fix is to separate the direct-call path from the internal one (revoke from `authenticated` and route the dashboard/super-admin call sites through wrappers, or add a status check that only fires when `auth.uid()` is the caller rather than an internal `perform`). Deferred: pre-existing since 0007, not introduced here; the write is append-only, scoped to the caller's own gym, and confers no privilege the caller lacks at an active gym. There are ~10 direct call sites across `apps/dashboard` and `apps/super-admin`, so the split needs its own design pass rather than a drive-by revoke.
- **The AC #6 meta-test cannot see a `SECURITY DEFINER` RPC that delegates its write to a non-secdef helper** (`supabase/tests/suspension_rpc_coverage.test.sql:66`). `secdef_gated_writers` filters on `p.prosecdef` and matches `insert into <gated_table>` in `prosrc`, so an RPC whose own body contains no write but calls a plain plpgsql helper that writes a gated table matches neither the writer set nor the guard requirement. Reproduced empirically during review with a probe pair inside a rolled-back transaction: the ungated delegating RPC was not reported. Following one call level (matching `prosrc` against known internal writer names, or recursing `pg_depend`) would close it. Deferred: no such function exists in the schema today, and call-graph introspection is a materially different test design than the current single-level `prosrc` sweep.
- **TOCTOU: a gym suspended between the guard's status read and the RPC's commit still lets one in-flight write land** (`supabase/migrations/0090_suspension_enforcement_in_rpcs.sql:425-427`, same shape in all 18). `private.current_gym_status()` is `stable`, so it reads the transaction snapshot; a suspension committing immediately after leaves the in-flight call free to write. Closing it means taking `select status from gyms where id = v_gym_id for share` in every gated RPC. Deferred: suspension is an administrative action on a billing cycle, not a hot path, and the window is a single statement — one extra write landing is immaterial next to serializing every member check-in and class booking behind a shared row lock on `gyms`.
- **Gating `check_out` strands open attendance sessions for the duration of a suspension** (`supabase/migrations/0090_suspension_enforcement_in_rpcs.sql`, `check_out`). A member who checked in while the gym was active cannot close their session once it is suspended; the row stays open until `run_check_in_auto_timeout_job()` (0024, `SECURITY INVOKER` cron) closes it after `checkin_timeout_hours`. Self-healing and arguably correct — a suspended gym should not be recording new attendance state — but it is an unremarked behavioural change with no test and no note in the story. Deferred: the auto-timeout cron already bounds the impact; exempting `check_out` from the gate would be a deliberate scope decision, not a fix.
- ~~**HIGH SEVERITY — Epic 13's workout-plan tables never received `tenant_active_gate`, so NFR-018 is still not whole.** `workout_plans` (`supabase/migrations/0080_coach_authored_workout_plans.sql:21`), `workout_plan_exercises` (`0080:42`) and `workout_plan_completions` (`0081_member_plan_view_completion_tracking.sql:20`) each carry `gym_id` and have RLS enabled, but none carries the `tenant_active_gate` RESTRICTIVE policy that 0073 applied to 17 tables and 0084 extended to `public.notifications`. Epic 13 shipped after 0073 and never picked it up. Consequence: at a suspended gym a coach can still author, edit and hand off workout plans, and a member can still record completions — through direct table access (no gate policy) *and* through the `SECURITY DEFINER` RPCs in 0080 and 0082, which are outside Story 11.8's §B because §B is scoped to functions writing *gated* tables. Story 11.8's new anti-rot meta-test cannot detect this: it derives its gated-table set from `pg_policies where policyname = 'tenant_active_gate'` (`supabase/tests/suspension_rpc_coverage.test.sql:41-47`), so a table that never received the policy is invisible to it by construction — the test pins the count at 18 and passes. Story 11.8's Completion Note correction #3 identifies this as a future-tense risk ("a *new* `gym_id`-bearing table created without the policy still passes"); it is present tense in three already-shipped tables. Fixing it means adding the policy to the three tables and then re-running Story 11.8's §B/§C audit across Epic 13's functions — deciding which coach and plan-handoff paths must survive suspension is a genuine design question, not a mechanical edit, which is why it was not absorbed into 11.8 (Story 11.4 already demonstrated the cost of overreaching a suspension story). Deferred from the 11.8 code review with a deliberate decision: open a follow-up story before NFR-018 is claimed complete anywhere.~~ **Resolved 2026-09-09 by Story 11.9** (`0091_suspension_enforcement_for_workout_plans.sql`). Both halves shipped together, because a rolled-back probe proved the policy alone is not enough: with all three policies applied and the gym suspended, a member's `SELECT` returned 0 rows and the direct completions `INSERT` was refused, but `take_ownership_of_workout_plan()` still succeeded and wrote. So `tenant_active_gate` was added to all three tables AND the `is distinct from 'active'` guard to `create_workout_plan()`, `update_workout_plan()` and `take_ownership_of_workout_plan()` — guard above the `for update` row lock in the latter two so a suspended-gym caller never learns whether the plan exists or who authored it through those two functions (`get_workout_plan_viewer_context()` still discloses both — logged as a residual below). The exclusion list is **empty**, audited against the live catalog: zero triggers on the three tables, no already-gated function calls into them (so plan handoff inherits nothing and needed its own guard), no cron path, no `service_role` grant. `exercise_library` stays deliberately ungated — its `gym_id` is nullable and all 15 seeded rows are platform defaults, so gating it would block a suspended gym from reading data that was never the tenant's. RED evidence before the fix: 17 assertions failed, all six RPC calls reporting `no exception thrown`, with read-backs proving a plan was created, renamed and reassigned at a fully suspended gym. Proven over real PostgREST with an unrefreshed coach JWT — refused while suspended (`P0001`, nothing written), succeeding on the very next call after reinstatement. Coverage: new `workout_plan_suspension_enforcement.test.sql` (48 assertions) plus the guardrail updates below.

## Deferred from: code review of 11-9-suspension-enforcement-for-workout-plan-tables (2026-09-09)

- **`0091`'s self-assertions are overload-blind** (`supabase/migrations/0091_suspension_enforcement_for_workout_plans.sql:348-371`). Both the guard-present and guard-shape checks match on `p.proname = fn` under a `not exists`, with no `pg_get_function_arguments`/`oidvectortypes` discrimination. If any of the three names ever gains an overload, one guarded overload satisfies the assertion for every overload of that name, and an unguarded sibling applies cleanly. Assertion 3's `pg_policies` check has no equivalent weakness. Deferred: no overload of any of the three exists today, and the same shape is used by `0090`'s block — tightening it is a cross-migration convention change, not a 11.9 fix.
- **The reversal's `create_workout_plan` call is bare rather than an assertion** (`supabase/tests/workout_plan_suspension_enforcement.test.sql:455-463`). Unlike its two siblings (`lives_ok` at `:454` and `:479`), it executes inside `set_config(...)` to capture the returned plan id, so a regression there aborts the whole file with a SQL error rather than reporting one failed assertion among 48 — the failure mode §F's own "a `plan(N)` mismatch does not error" warning is about. Deferred: the fix is not unambiguous — wrapping it in `lives_ok` while still capturing the returned id means either calling the function twice (creating two plans and changing what the later read-backs assert) or restructuring the section.
- **`getCurrentMember()` resolves a membership independent of the JWT `gym_id` claim** (`apps/mobile/src/services/progress.ts:48-61`). It takes the most recent non-deactivated `members` row across *all* gyms, while `tenant_active_gate` and `isCurrentGymSuspended()` both key off the claim. For a multi-gym member (0065's switcher) the two can disagree, so a plan at gym B can be read and written under an active claim for gym A. Deferred: pre-existing since Story 13.x and inherent to the claim-based gate 0074 documents; not introduced or worsened by 0091, and `isCurrentGymSuspended()` is only consulted on the path where the `members` read already failed.
- **`get_workout_plan_viewer_context()` still reads gated data at a suspended gym** (`supabase/migrations/0082_plan_handoff_on_coach_reassignment.sql:125-163`). It is `SECURITY DEFINER` and granted to `authenticated`, so it bypasses both the `tenant_active_gate` `USING` half `0091` applied to `workout_plans` and the one `0073` applied to `members`. An assigned coach at a fully suspended gym can still call it and learn whether the plan exists (`plan % not found` versus a returned row — an existence oracle) and, when they are not the author, the authoring coach's `members.name`. Story 11.9 §C deliberately left it unguarded on the grounds that it is read-only, and the review upheld that call: it discloses nothing a coach could not see before the suspension, holds no member or behavioural data, and both apps route suspended users to a full-screen neutral state, so it is reachable only from an already-open client or a direct PostgREST call. Deferred rather than closed because AD-3 arguably binds it (it does gate on role), so guarding a read-only function is a scope decision for a follow-up story, not a 11.9 fix. The claims built on top of it in `0091`, `deferred-work.md` and the story's Completion Notes have been corrected to say the guard-above-the-lock benefit is scoped to the three write-RPCs.

## Deferred from: first production deploy + readiness review (2026-09-09)

- **Nothing alerts when production falls behind the repo.** Production sat at migration `0089` while the repo was at `0094` — the whole of NFR-018 (Stories 11.8/11.9) unshipped — and CI stayed green throughout, because CI tests the repo and nothing compares the deployed database against it. `scripts/preflight-prod-deploy.sql` catches it *when someone runs it*; a scheduled job diffing the deployed migration head against `supabase/migrations/` would catch it unasked. This is the root cause of the whole deploy gap, not a symptom.
- **The staff password-reset OTP path has never run in production.** It works locally only because of the `test_otp` bypass in `supabase/config.toml` (`+237670000001` → `123456`). Production has no bypass, so the flow depends on the real Evolution API / Twilio chain being configured there — unverified. This is the single flow where "tested locally" does not transfer, and it is the recovery path for every phone-only staff account.
- **No role-by-role smoke test has been run on production.** The suspension denials, Supervisor access and phone separation are proven by 1964 pgTAP assertions locally and by schema checks on production, but no suspended-gym denial has been exercised end to end against the live stack. Both blockers found this session (staff could not log in at all; adding an existing person as a member failed) were found by *using* the product, not by reading it or running the suite.
- **`.vercel/project.json` is stale and points at an inaccessible project** (`gym_os` under a team returning "deleted, transferred, or you don't have access"). The live projects are `gymos_dashboard` and `gymos-super-admin` under `josephfeussis-projects`, so any `vercel` CLI command run from the repo root targets the wrong project. Re-link or delete the file.
- **`gymosdashboard.vercel.app` serves a DIFFERENT application** — title "GymOS - Ultimate Gym Management" with a `/login` route this repo does not have (ours is `/auth/login`, title "GymOS"). Easy to mistake for the product and share by accident. The real URLs are `dashboard-tau-three-31.vercel.app` and `super-admin-phi-jade.vercel.app`.
- **No custom domain on either app.** Both run on Vercel-generated hostnames that cannot be branded and are easy to lose track of. `ultradominon.com` is already on the account.
- **12 Dependabot vulnerabilities (11 high, 1 moderate)** on the default branch, reported by GitHub on every push. Not a deploy blocker, but they should be reviewed before real customer data exists.
- **The e2e fixture's synthetic-email workaround is now stale.** `apps/dashboard/e2e/fixtures/seed.ts` gives every seeded staff account a fabricated email specifically to route around the login gap that is now fixed, so Playwright still never exercises phone login. Left unchanged because the suite could not be run here to verify a change.

## Deferred from: code review of 17-1-staff-overview-operational-cards-live-tables (2026-09-10)

- **Overview check-in time is formatted with no `timeZone` in an SSR'd client component** (`apps/dashboard/app/(dashboard)/components/CheckedInTable.tsx:31`). `new Date(iso).toLocaleString(i18n.language, { dateStyle: "short", timeStyle: "short" })` runs once on the server (UTC on Vercel) and again in the browser (Africa/Douala, UTC+1), so the two renders disagree by an hour — React reports a hydration text mismatch and re-renders the cell client-side, visibly jumping the time. Deferred, pre-existing: copied verbatim from `AttendancePageClient.tsx:157` and shared with `PaymentsPageClient.tsx:98`; it is another instance of the cross-cutting pattern already recorded above for `noteTimestamp()` (CoachMemberDetailPageClient). The fix — an explicit gym `timeZone`, or formatting after mount — belongs in one pass over every call site, not in the Overview alone.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-1-registration-fee-setting-member-state-first-subscription-gate.md`
  summary: Release sequencing for the registration fee: an Owner or Supervisor who sets a fee above 0 after 18.1 ships (before 18.2-18.4) leaves every new member awaiting with no way to settle them, and lowering the fee back to 0 does not release them.
  evidence: 18.1 ships the Settings field and the gate but no collect, waive or void RPC. Do not deploy 18.1 to production ahead of 18.2 (or hold the field) unless gyms are told not to set a fee.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-1-registration-fee-setting-member-state-first-subscription-gate.md`
  summary: Map the `registration_fee_not_settled` database error to a friendly dashboard message wherever a subscription insert can hit it.
  evidence: The gate raises a raw check_violation. Story 18.5 AC already covers surfacing it as `registration_fee_due`.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-1-registration-fee-setting-member-state-first-subscription-gate.md`
  summary: Hide the registration fee field (or add a role guard on /settings) for roles other than owner and supervisor.
  evidence: settings/page.tsx has no role guard (pre-existing, Sidebar-only gating), so a Manager reaching /settings by URL sees the field and gets a permission error on save.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-1-registration-fee-setting-member-state-first-subscription-gate.md`
  summary: Warn or include the registration fee in the main Save when it has been edited but not saved.
  evidence: The fee has its own Save button; clicking the page-level Save with an edited fee leaves it unsaved while showing a success toast. Same pattern as the notification email field.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-2-payment-purpose-manual-fee-collection-waiver.md`
  summary: Story 18.3 must define how `waive_registration_fee` and `record_registration_fee` behave while a Tara fee payment is `processing`, and map a late completion of a `flagged` fee payment that collides with a newer fee payment.
  evidence: Medium, unreachable in 18.2 (record settles in the same transaction, no 18.2 path leaves an awaiting member with a non-voided fee row). Once 18.3 inserts `processing` fee rows: (a) waive on that member settles them while the webhook can still complete the payment (fee waived and charged); (b) record raises "already recorded" for an abandoned in-flight row, leaving waive as the only exit; (c) `complete_flagged_payment`/`complete_verified_payment` moving a `flagged` fee row back to `verified` while another non-voided fee row exists raises a raw 23505. 18.3's tests should cover all three.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-3-tara-money-fee-collection.md`
  summary: No test exercises the payment-webhook initiate and confirmation routes with a `purpose = 'registration_fee'` row, so Story 18.3 relies on the unedited Edge Function for fee rows without proof.
  evidence: Medium, unverified. pgTAP simulates the webhook by calling `complete_verified_payment` / `complete_flagged_payment` as service_role, and the service test mocks `functions.invoke`; `payment-webhook/index.test.ts` has no fee-purpose case. Reading the route shows it prices from `payments.amount`, requires `provider_transaction_ref` null and status `processing` (the RPC row satisfies both, now pinned in pgTAP), and deletes the row on provider failure. A real Tara sandbox collection or a Deno test of initiate then confirm on a fee row would settle it. Do both before a gym can set a fee in production (Epic 18 is held from master).

- source_spec: `_bmad-output/implementation-artifacts/spec-18-4-void-refund-block-revenue-line.md`
  summary: Make the other readers of `payments` aware of `voided_at`: the super-admin gym payment list (`apps/super-admin/services/gyms.ts` ~628), the mobile payment history and receipt (`apps/mobile/src/services/payments.ts` ~48, ~124) and the platform-wide revenue sum in `0011_super_admin_tier_gym_lifecycle.sql:106`.
  evidence: Medium. A voided registration fee keeps `status = 'verified'`, so these show it as a normal verified payment and the platform sum counts it. Only `gym_revenue_mtd()` was changed (18.4 scope); surfaces belong to 18.6/18.7.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-4-void-refund-block-revenue-line.md`
  summary: A void can race a subscription insert that has not yet committed, leaving a member with a subscription and back in the awaiting state.
  evidence: Low, unverified. `enforce_registration_fee_settled` (0098) reads the member row without a lock, so the void's no-subscription check is point-in-time. Recoverable by waive. Settled by a two-session test, or a `for share` lock in the gate trigger.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-4-void-refund-block-revenue-line.md`
  summary: Map `not_found: payment` (and separate "already voided" from "wrong id") in `mapSupabaseError` when Story 18.6 builds the void screen.
  evidence: Low. The void RPC folds five non-voidable conditions into one `not_found: payment`; today it surfaces as generic "unknown" copy.

## Deferred from: code review of spec-18-5-two-step-member-creation-first-plan-assignment-import-exemption (2026-10-07)

- source_spec: `_bmad-output/implementation-artifacts/spec-18-5-two-step-member-creation-first-plan-assignment-import-exemption.md`
  summary: Concurrent `assignInitialPlan` calls for the same member can both pass the no-subscription pre-read and insert two first subscriptions; no unique index prevents it.
  evidence: Low, unverified by a two-session test. Needs a migration (partial unique index or an RPC with a lock), which 18.5 excluded. The only caller will be the Story 18.6 Assign plan modal, which must disable submit while the call is pending; settle the DB-side guard there or with a two-session test.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-5-two-step-member-creation-first-plan-assignment-import-exemption.md`
  summary: No test asserts that every audit action type the app writes (`member_plan_assigned`, `registration_fee_voided` and the other Epic 18 entries) has a label key that resolves in both locales.
  evidence: Low. `AuditLogPageClient.actionLabel` falls back to the raw action string, so a missing `AUDIT_ACTION_TYPE_LABEL_KEY` entry shows `member_plan_assigned` unlabelled and fails nothing. One label-map test covers all Epic 18 entries.

## Deferred from: code review of spec-18-6-dashboard-fee-collection-waive-void-surfaces (2026-10-07)

- source_spec: `_bmad-output/implementation-artifacts/spec-18-6-dashboard-fee-collection-waive-void-surfaces.md`
  summary: `RenewalModal`'s payment-status watch effect has no `active` guard in `handleStatusChange`, so the `CLOSED` callback fired by `removeChannel` during cleanup can start a polling interval that nothing clears.
  evidence: Pre-existing from Story 4.12 (`components/shared/RenewalModal.tsx:273`); 18.6 copied the pattern and its review patch fixes the copy. Fix here too, or extract a shared `usePaymentStatusWatch` hook.

- source_spec: `_bmad-output/implementation-artifacts/spec-18-7-member-app-awaiting-fee-blocked-state-fee-receipt.md`
  summary: check_in() for a member with no subscription (an awaiting-fee member) returns NULL and upserts a front-desk "expired" alert instead of raising, so an awaiting member who scans the gym QR raises a staff alert.
  evidence: migration 0034 (pinned in supabase/tests/registration_fee_member_app.test.sql); attendance is correctly not written, and the member cannot reach the scan screen once the blocked group ships, so only a stale pre-update client or a deep link could trigger it. Decide whether the alert should be suppressed for members with registration_fee_settled_at NULL.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-0-v1-6-release-readiness-ops-checklist.md`
  summary: Build a scheduled GitHub Action that queries `job_runs` for failed runs (all pg_cron jobs: subscription_lifecycle, check_in_auto_timeout, payment_reconciliation, notification_delivery_processor, quiet_gym_alert_dispatcher, class_session_materializer, class_reminder_dispatcher, saas_billing_lifecycle) and for jobs whose latest run is stale (older than twice the schedule interval), and fails the workflow so GitHub emails the owner. **Gates Story 19.12.**
  evidence: No alerting on `job_runs` exists today; interim is a daily manual failure query, owner `josephfeussi` (docs/decisions.md, "V1.6 release runbook", section 6). Needs a read-only DB credential as a repo secret.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-1-ci-guardrails-live-role-lint-gate-hosted-privilege-check.md`
  summary: Broaden the AD-3 lint gate to wrapped or cast JWT role reads (`(select auth.jwt())`, `::jsonb`, nested `app_metadata`, `current_setting('request.jwt.claims')`).
  evidence: The gate matches only the literal `auth.jwt() ->> 'app_role'` per the epic AC; the corpus has no wrapped forms today, so this is a bypass risk for future migrations, not a current miss. Broadening needs a decision on the grandfather list and the baseline count.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-2-flagged-payment-reason-late-vs-wrong-account.md`
  summary: When the dashboard first renders flagged payments, add a small test tying `PAYMENT_FLAGGED_REASON_LABEL_KEY` to the DB closed set and both locales, and a fallback for unknown or null reasons.
  evidence: The label map and `payments.flaggedReasons.*` keys ship with no consumer (spec decision A); a renamed key or dropped entry would fail silently until a list renders them.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-3-charge-guests-setting-session-record-plan-type-rules.md`
  summary: Add a CHECK tying guest_sessions.consumed_at to covered_day (or enforce it in consume_guest_session) so NULL covered_day cannot escape the one-consumed-per-day unique index.
  evidence: Partial unique index treats NULLs as distinct; a consumed row with null covered_day allows same-day double consumption. Only definer code writes the table, so settle it where the consumption function is written (19.6b/19.7).
- source_spec: `_bmad-output/implementation-artifacts/spec-19-3-charge-guests-setting-session-record-plan-type-rules.md`
  summary: Audit revenue and payments-list queries so purpose='session' rows are not bucketed as subscription revenue (unverified, medium if real).
  evidence: payments_purpose_check now admits 'session' (0107); no session row can exist until 19.4 inserts one via a definer RPC, so check the queries when that story lands.

## Deferred from: code review of spec-19-3-charge-guests-setting-session-record-plan-type-rules (2026-10-11)

- Add render tests for the per-session price label (`PlansPageClient`) and the `PlanModal` price-change and price-0 notes. Copy only; do it when the plans page is next touched.
- Verify the `listPlans` `subscriptions(count)` embed against real PostgREST/RLS (e2e or integration); unit tests only cover a mocked chain. Safety net: RPC refusal plus `staleLocked`.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-4-desk-session-payment.md`
  summary: ~~Decide whether a stale `pending` session payment must be expired (or ignored by the in-flight check) when 19.5 chooses the initial status of Tara session rows.~~ **Resolved 2026-10-11 (19.5, 0109)**: Tara session rows are created `processing`; a `pending` session payment is never produced by 19.5, and the in-flight index and RPC check both cover `pending` and `processing`.
  evidence: `record_session_payment` blocks on pending/processing but `expire_stale_payment` flips only `processing`; unverified because no pending session row is producible before 19.5 (0100 inserts Tara rows as processing). Medium if reachable.
- source_spec: `_bmad-output/implementation-artifacts/spec-19-4-desk-session-payment.md`
  summary: ~~Add payment/member/gym/purpose/verified/voided assertions inside `private.create_guest_session_for_payment` when 19.5 adds its second caller.~~ **Resolved 2026-10-11 (19.5, 0109)**: the helper asserts a verified `session` payment for this member and gym (`invalid_session_payment`).
  evidence: The helper trusts its caller; only the payment_id unique index guards it. Safe today (private, EXECUTE revoked, one same-transaction caller) but a mismatched caller would mint a session.
- source_spec: `_bmad-output/implementation-artifacts/spec-19-4-desk-session-payment.md`
  summary: The 19.9 desk panel must disable submit while `record_session_payment` is in flight, because the RPC deliberately allows double entry.
  evidence: Matrix row "Double entry" and the Never-list; a double tap would otherwise record two verified payments and two sessions.
- source_spec: `_bmad-output/implementation-artifacts/spec-19-4-desk-session-payment.md`
  summary: With 19.8, pin revenue and refund eligibility for `purpose='session'` in pgTAP and check the dashboard confirm/reject/resolve-flag/CSV/reminder paths against a null `subscription_id`.
  evidence: decisions.md item 6 audit is by reading; no test asserts it, and non-verified session rows (19.5) now surface in the Payments list.
- source_spec: `_bmad-output/implementation-artifacts/spec-19-4-desk-session-payment.md`
  summary: Add a service-mapping test for `isSession` in `apps/mobile/src/services/payments.ts` once the mobile package has test setup.
  evidence: apps/mobile has no test files; reverting the mapping would show "Plan unavailable" for a paid session with no failing test.

## Deferred from: code review of spec-19-4-desk-session-payment (2026-10-11)

- source_spec: `_bmad-output/implementation-artifacts/spec-19-4-desk-session-payment.md`
  summary: Block or void-cascade refunds of verified `purpose='session'` payments in 19.8.
  evidence: `private.block_fee_and_voided_refunds` (0101) rejects only `registration_fee` and voided payments, and the refunds INSERT policy allows owner/manager. The dashboard picker's `purpose = 'subscription'` filter is UI only, so a direct insert refunds a session payment while its `guest_sessions` row stays usable. decisions.md item 6 ("already excluded") overstates this.

## Deferred from: code review of spec-19-5-in-app-tara-money-session-payment (2026-10-11)

- source_spec: `_bmad-output/implementation-artifacts/spec-19-5-in-app-tara-money-session-payment.md`
  summary: Decide how a Tara payment is flagged `wrong_account` and give staff a trace when a session payment flagged for another reason (`staff_flagged`, `reconciliation_mismatch`, `provider_declined`) later receives a success.
  evidence: 0109 never creates a session for those rows and writes only a `raise notice`; the registration-fee branch writes `registration_fee_late_payment`. The payment-webhook leaves a gym mismatch to reconciliation, so no code path produces `wrong_account` on a payment row yet (0106 header says "first produced by 19.5"). The row stays visible as flagged, so staff can find it; the open question is whether that is enough.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-6a-front-desk-alert-kind-refactor-no-behavior-change.md`
  summary: Dashboard front-desk alert readers (`apps/dashboard/services/frontDeskAlerts.ts`, `apps/dashboard/lib/realtime/frontDeskAlerts.ts`) must filter or branch on `kind` before 19.6b writes the first status-less `session_required` row.
  evidence: Both select `status` and cast it to a non-null union through `as unknown as`, so a null status would render as an at-risk alert and typecheck would not catch it; unreachable until 19.6b.
- source_spec: `_bmad-output/implementation-artifacts/spec-19-6a-front-desk-alert-kind-refactor-no-behavior-change.md`
  summary: No automated check applies `scripts/rollback-0110-front-desk-alert-kind.sql` after 0110, so its embedded function copies can drift.
  evidence: Rehearsed once by hand in a rolled-back transaction; the pgtap stage only runs `supabase/tests/*.sql`. A drift or typo would surface only in an incident.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-6b-check-in-gate-blocked-attempts-session-required-alert.md`
  summary: Rollback scripts for 0110 and 0111 are only manually rehearsed; add a harness that applies each in a transaction and diffs the restored `check_in()` source and `attendance_events` grants.
  evidence: Editing the hand-copied 0110 body inside rollback-0111 leaves every suite green; drift would be found only during an incident.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-7-class-attendance-consumes-a-session.md`
  summary: `mark_class_attendance()` reads the member's latest subscription with `order by created_at desc` only, while `consume_guest_session()` adds `id desc`, so a `created_at` tie can make the two read different rows.
  evidence: Pre-existing eligibility query copied from 0068/0034 (already noted above for the missing gym_id scope); surfaced again by the 19-7 edge-case review. Low likelihood, one-line fix when the function is next touched.

## Deferred from: code review of spec-19-7-class-attendance-consumes-a-session (2026-10-11)

- source_spec: `_bmad-output/implementation-artifacts/spec-19-7-class-attendance-consumes-a-session.md`
  summary: Epic 19 context says direct DELETE on `class_bookings` is revoked, but 0112 closes only INSERT/UPDATE column grants and keeps DELETE for `authenticated`/`service_role`.
  evidence: Spec scope is `attended_at` writes; `cancel_class_booking()` is a definer and the e2e teardown uses service_role DELETE, so DELETE may be revocable for `authenticated`. Decide in 19.12 whether to close it.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-8-session-refunds-revenue-line.md`
  summary: Run scripts/session-refund-race.sh (or equivalent) in CI or document it as a pre-merge gate; the refund-vs-consume race is proven only manually.
  evidence: pgTAP cannot run two sessions; the script is not referenced by ci-local.sh or workflows, so a lock-order edit to consume_guest_session or apply_session_refund would ship unproven.
- source_spec: `_bmad-output/implementation-artifacts/spec-19-8-session-refunds-revenue-line.md`
  summary: Decide whether platform_metrics() (0103) should exclude session payments now that gym_revenue_mtd() does.
  evidence: 0103 still sums all verified non-voided payments; 19.8 intent excluded it, so platform "payments processed" and gym revenue now use different semantics.
- source_spec: `_bmad-output/implementation-artifacts/spec-19-8-session-refunds-revenue-line.md`
  summary: Add pg_temp last to search_path of the 0113 definer triggers (and the older ones) in a repo-wide hardening pass.
  evidence: apply_session_refund and both audit triggers use search_path = public, matching 0101/0111 convention; temp relations resolve first.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-9a-dashboard-charge-guests-setting.md`
  summary: Story 19.9b — session-required variant of FrontDeskAlertPanel (widen kind filter, class/offline/pending-Tara follow-up reads), new Record Session Payment panel + `record_session_payment` wrapper, MemberModal Sessions section and header action, AD-10 hint, refund notices (session purpose is not refund-eligible today).
  evidence: Split from 19.9 (epic AC allows it); alert/panel/member surface is larger than the settings half. InlineRenewalPanel does not exist (RenewalModal does), so the panel is built new.
- source_spec: `_bmad-output/implementation-artifacts/spec-19-9a-dashboard-charge-guests-setting.md`
  summary: Story 19.9c — AD-09 Purpose filter/column/CSV and "Confirmed late" display, and the Subscriptions Last Payment ignore-session guard.
  evidence: AD-09 has no All Payments ledger (verification queue only) and Subscriptions has no Last Payment column (deliberately cut), so the AC needs a product decision on building the ledger first.

- source_spec: `_bmad-output/implementation-artifacts/spec-19-9b-dashboard-session-alert-record-panel-member-sessions.md`
  summary: The member modal Sessions section links to `/payments?memberId=<id>&purpose=session`, but the Payments page reads neither param; 19-9c must read them (Purpose filter and member filter) so the link lands filtered.
  evidence: `payments/page.tsx` ignores `searchParams`; the Purpose filter, column and CSV are 19-9c scope and excluded by 19-9b's frozen Never list, so the link currently opens the unfiltered page.

## Deferred from: code review of spec-19-9c-dashboard-payments-purpose-ledger-subscriptions-guard (2026-10-12)

- CSV exports (members, subscriptions, payments) carry no UTF-8 BOM, so Excel garbles accented names. Fix once across all exports.
- `csvEscape` per-file copies guard `= + - @` but not a leading tab or carriage return (OWASP list). Fix all copies together.

## Deferred from: code review of spec-19-11-member-app-pay-for-your-session (2026-10-12)

- A paid session that lapses unused disappears from Home with no explanation ("No paid session"), and the receipt shows a past "Use by". Unverified medium: the 19.11 matrix has no lapsed row and the 7-day caption is the only specified lapse surface. Product owner to decide whether a lapsed state is wanted.
- Flagged session payment shows "Failed" + [Try again] with no "contact the front desk if you were debited / retrying may charge twice" guidance. Unverified medium: check which `flagged_reason` values can have moved money (`expired_attempt` late-confirms per 0109, `provider_declined` does not) and decide copy per reason.

## Deferred from: code review of spec-19-12-v1-6-session-guests-enablement (2026-10-12)

- The "existing gyms keep their flag" md5 guard in migration 0115 only sees data at production apply time; local/CI `gyms` is empty, so a regression (e.g. a backfill UPDATE before the ALTER) would pass pgTAP. Close with a psql proof in a rolled-back transaction that seeds mixed-flag gyms and runs the 0115 body (see the local Supabase SQL proofs convention).
- `scripts/rollback-0115-enable-charge-guests-default.sql` is never executed by CI or any test. Run it once against the local DB in a rolled-back transaction before 0115 is applied to production.

## Deferred at V1.6 production close-out (2026-10-12), owner decision: all deferred

Epic 19 is fully deployed (0106-0116 in production, mobile 1.5 promoted, job_runs alert running). The owner chose to defer these follow-ups; each stays a live risk until done.

- **Tested restore.** Run `docs/restore-test.md` once (needs the owner's age private key) and record the date in the runbook section 3. Until then "last tested restore" is *never tested* and recovery from the R2 dump is unproven. Vault secrets (per-gym Tara credentials) do not decrypt in another project: every gym must reconnect Tara after a restore into a new project.
- **Rotate the SmartSana Tara key (Epic 18 retro item 22).** The key was pasted in chat on 2026-10-08; rotate at Tara, then reconnect in Settings -> Payment account. Rotate immediately on any further exposure.
- **Secret-rotation procedure** (Supabase keys, Tara, Evolution, Vercel, EAS, GitHub secrets, age key). Previously dated 2026-11-30 in the runbook; still unwritten.
- **Throwaway-gym check** that a newly created gym starts with "Charge guests per session" ON (0115). The migration verified the default in the catalog; the end-to-end check through Super Admin create-gym is not done.
- **Remove standing credentials from the devcontainer:** delete `~/.expo-token` (and revoke the token at expo.dev) and `~/.supabase-db-password` (consider rotating the DB password). Both were created for the 2026-10-12 release.
- **Deploy the `payment-webhook` edge function** with the callback-URL hardening (https + /functions/v1 prefix for *.supabase.co hosts). Production is covered meanwhile by the `PAYMENT_WEBHOOK_PUBLIC_BASE_URL` function secret; the code change needs the Supabase CLI/token.
- **Vercel build rate limit** ("retry in 24 hours", hit 2026-10-12 after many PR previews): no dashboard/super-admin deploy until it resets; consider the Pro plan or fewer preview builds per day.

- source_spec: `_bmad-output/implementation-artifacts/spec-20-3-subscriber-rule-on-time-renewal-stamps-r-free-days-at-k.md`
  summary: `private.award_renewal_stamp` (and 20.2's `on_session_consumed`) run unguarded inside payment verification, so a loyalty bug would roll back a paid renewal or session.
  evidence: Unverified medium. Needs a defect in the hook to occur (missing config row and CHECK-bounded columns are ruled out); weigh a savepoint-with-warning wrapper against hiding ledger drift. Settle by deciding the failure posture for all Epic 20 hooks together in 20.4.

## Deferred from: code review of spec-20-3-subscriber-rule-on-time-renewal-stamps-r-free-days-at-k (2026-10-13)

- **DECIDED 2026-10-15 (docs/decisions.md): an early renewal carries the remaining days, free days included; story still to be written and built.** An early renewal forfeits the remaining period, including any rewarded R free days: the new subscription starts at `current_date` in `confirm_renewal` and `complete_verified_payment`. Pre-existing renewal semantics; becomes member-visible once free days exist. Decide with 20.5 copy whether to carry remaining days.
- Subscriber free days render as "Free session granted" (`loyalty_reward_granted`, counter `subscriber` not rendered). Spec forbids new labels in 20.3; fix in 20.5.
- `gyms.timezone` has no database validation (0002: text not null default). An unresolvable zone makes `award_renewal_stamp` raise inside `complete_verified_payment` / `confirm_renewal`, rolling back a paid renewal. Unverified medium. Settle by checking the settings-form schema validates against the IANA list; fold into the 20.4 decision on hook failure posture.

## Deferred from: code review of spec-20-4-refund-reversal-lapses-90-day-reset-sweep (2026-10-13)

- source_spec: `_bmad-output/implementation-artifacts/spec-20-4-refund-reversal-lapses-90-day-reset-sweep.md`
  summary: **DECIDED 2026-10-15 (docs/decisions.md): reconcile from source facts in the daily sweep; story 20.8 to be written, precondition for the first gym enabling loyalty.** A loyalty hook that fails (including a transient deadlock) is swallowed and never retried, so the stamp, reversal or renewal stamp is permanently missing and no repair path exists.
  evidence: Real consequence of the approved guard-hooks decision (0120 wrappers). The failure is visible in the audit log and `job_runs` (`loyalty_hook`), but Epic 20 forbids manual balance edits, so a correction needs a story (replay from payments/sessions or a retry queue).
- source_spec: `_bmad-output/implementation-artifacts/spec-20-4-refund-reversal-lapses-90-day-reset-sweep.md`
  summary: `run_loyalty_sweep_job` holds member and progress row locks for its whole single transaction and its first run records every historic expired session at once.
  evidence: Unverified medium. Spec asks for its own function and transaction; production backlog is small today. Settle by timing the first run against a prod-sized copy, then batch per gym or use `lock_timeout` if it is slow.
- source_spec: `_bmad-output/implementation-artifacts/spec-20-4-refund-reversal-lapses-90-day-reset-sweep.md`
  summary: Nothing executes `scripts/job-runs-alert.sql`, so a dropped or misspelled `loyalty_sweep` entry (or any alert regression) goes unnoticed in CI.
  evidence: Verified gap (verification-gap layer). No harness exists for the script; add a small pgTAP or CI-step check that the query returns "not running" for a stale `loyalty_sweep` and "failed run" for a fresh `loyalty_hook` failure.

## Deferred from: code review of spec-20-4-refund-reversal-lapses-90-day-reset-sweep (2026-10-13)

- Refund-vs-refund, sweep-vs-earn and sweep-vs-refund serialization is verified only sequentially: pgTAP cannot interleave, and `scripts/session-refund-race.sh` never touches loyalty rows and is not part of `ci-local.sh`. A lock-order regression (progress before member, or dropping `for update` on the progress select) passes every test. Same depth accepted in 20-2 and 20-3. Close with a two-connection script asserting a single `stamp_reversed`, no deadlock and a single sweep reset.
- Settled, not open: the earlier `service_role` execute-grant deferral for the 0120 wrappers, `_impl` bodies and `record_loyalty_hook_failure` was checked on 2026-10-13 against the local DB; `has_function_privilege('service_role', ...)` is false for all seven. No action.

## Deferred from: code review of spec-20-4-refund-reversal-lapses-90-day-reset-sweep (2026-10-13, pass 4)

- Hook impl bodies and the sweep take member/progress row locks with no `lock_timeout`: a payment, check-in or refund whose hook waits on a row the 03:30 UTC sweep holds for its whole single transaction stalls behind it, and the first run also writes an owner-visible lapse audit row per historic expired session. Unverified medium; extends the open "sweep is one transaction" item. Settle by timing the first run on a prod-sized copy, then add `set local lock_timeout` in the wrappers (caught as a hook failure) and batch per gym or cut off backfill audit rows.

- source_spec: `_bmad-output/implementation-artifacts/spec-20-5-dashboard-loyalty-settings-member-loyalty-view.md`
  summary: `getMemberLoyaltyAction` (members/actions.ts) has no direct test for its invalid-id guard.
  evidence: modal tests mock the action and `services/loyalty.test.ts` covers the service; the RPC enforces role and gym itself, so impact is low (verification-gap layer, 20-5 review).

## Deferred from: code review of spec-20-5-dashboard-loyalty-settings-member-loyalty-view (2026-10-13)

- The 300 ms loyalty readout pause (`useDebouncedValue` in `SettingsForm.tsx`) is not pinned by a test; a pass-through keeps every test green. Add a fake-timer test asserting the previous readout persists until about 300 ms after the change. Low, a11y/UX only.

## Deferred from: code review of spec-20-6-member-app-loyalty-card (2026-10-13)

- The Home Rewards card's component behavior (once-only headline latch in `RewardsCard.tsx`: record-then-show, `shown?.data === data`, `ok` check) and the Home detached-fetch wiring have no automated test; removing the latch or recording after showing keeps every vitest green. Needs a React Native component harness in apps/mobile (vitest includes `src/**/*.test.ts` only) or the latch extracted to a pure hook-level helper. On-device QA (user) owns it until then. Medium-low.

## Deferred from: manual QA of Epic 20 (2026-10-14)

- **RESOLVED 2026-10-14 (branch feature/refund-history): a Refunds section on the Payments page (listRefundHistory, newest 200, who/what/why/by whom/session outcome) and a "Refunded" tag on ledger rows; no migration.** Original finding: **The dashboard has no refund history.** A refund of a used session leaves the Payments ledger row looking like any other verified payment: `PaymentsLedger.tsx` marks only voided rows ("Voided by refund"), which a refund of a consumed session never produces, and the refund form hides payments that already have a `refunds` row. The only places a refund shows are Audit ("Paid session refund applied", "Loyalty stamp reversed"), the Guest sessions Paid tab (Refund column, "Refunded after use only" filter), and the Overview Guest sessions revenue line. Found while checking the 20.4 stamp reversal by hand: staff looking for "what was refunded, when, by whom, why" in Payments find nothing. Options: a Refund column or tag on the ledger row, or a Refunds tab/filter reading `refunds`. Owner view 2026-10-14: a refund list is better than the current behavior. Not Epic 20 scope (refund recording is 4.5; session refund tags are 19.9).

## Deferred from: code review of story 21-1 gym category (2026-10-15)

- The pin trigger opens on a plain GUC (`app.gym_category_update_bypass`), the same pattern as 0098, 0107 and 0117 and prescribed by AD-32. Any session that can run SQL with `set_config` could unpin the column; PostgREST clients cannot reach `set_config` through exposed schemas. A stronger gate (trigger depth or a secret-valued GUC) would be a cross-cutting change to all four pins, not a 21-1 change.
- Category codes live in three places (CHECK, the setter's `in (...)` list, `GYM_CATEGORIES`). pgTAP now pins the CHECK text and vitest pins the TS side; a V1.7 addition must edit all three.
- Setter refusals are plain P0001 messages, not typed codes; the Super Admin sees the generic mapped message for a refusal. Matches repo convention for "shouldn't happen" backstops (UI never offers the action to a role that cannot use it). Revisit if 21.2 needs a specific message for a suspended gym ("gym is not active").
- Owner/Supervisor of a suspended gym is refused by `set_gym_category` (Super Admin is not). Documented in the 0123 header; not in the story ACs. 21.2 Settings is unreachable for a suspended gym anyway.
- The Super Admin Audit trail label for `gym_category_changed` has no render test (dashboard-side label is pinned in `auditLabels.epic19.test.ts`).
- Success feedback on the Super Admin detail row is an inline `role="status"` line, not a toast; the detail page has no toast host. Wording and EN/FR match the AC.
- No list filter or search by category (UX-DR31 says no chip, no filter).
- Rollback drops the column while app code that selects it may still be deployed: roll the apps back first (stated in the rollback script header).

## Triaged by the Epic 21 retrospective (2026-10-15)

- source_spec: `_bmad-output/implementation-artifacts/spec-21-1-gym-category-column-setter-super-admin.md`
  summary: Four 21-1 review deferrals closed out. Pin trigger on a plain GUC: accepted risk, same pattern as 0098/0107/0117 and prescribed by AD-32; a stronger gate would be one cross-cutting change to all four pins (open as its own story if wanted). Typed errors and suspended-gym message: accepted, Settings is unreachable for a suspended gym and the generic message is the repo convention. Super Admin audit-label render test: done (`AuditTrailTab.test.tsx`). Inline status instead of toast: accepted and reconciled in epics.md 21.1.
  evidence: epic-21-retro-2026-10-15.md action items A3 and A5.

- source_spec: `_bmad-output/implementation-artifacts/spec-22-3-live-authorization-in-the-database.md`
  summary: `protect_payment_columns_on_staff_verify` never pinned columns for `supervisor` (its role array is owner/manager/receptionist) although `gym_staff_verify_own_payments` allows supervisors to verify, so a supervisor can alter amount/method/member on a pending payment while verifying.
  evidence: pre-existing in the original trigger (not introduced by 22.3); 22.3 kept the same set. Settle by deciding whether supervisor should be pinned like the others.
- source_spec: `_bmad-output/implementation-artifacts/spec-22-3-live-authorization-in-the-database.md`
  summary: `payments_member_same_gym` only validates new writes (insert, update of member_id/gym_id); historic payment rows are not re-validated and no cleanup exists.
  evidence: local data has 0 mismatches; production not checked. Run the count query against production before relying on it.

- source_spec: `_bmad-output/implementation-artifacts/spec-22-4-live-authorization-in-edge-functions-and-service-paths.md`
  summary: authorizeAction costs two extra round trips per row in member import loops; consider authorize-once-per-import.
  evidence: findOrCreateUserByPhone and settleRegistrationFeeForImport each call getUser plus an admin RPC per row; performance only.
- source_spec: `_bmad-output/implementation-artifacts/spec-22-4-live-authorization-in-edge-functions-and-service-paths.md`
  summary: initiate-link success path has no passing Deno test and the Deno suite is not in ci-local.
  evidence: the success test is one of three pre-existing baseline Deno failures; unverified that an authorized Owner still gets a checkout URL end to end.
- source_spec: `_bmad-output/implementation-artifacts/spec-22-4-live-authorization-in-edge-functions-and-service-paths.md`
  summary: check:claims cannot detect a service-role path with no authorization at all, and payment-webhook is exempt wholesale.
  evidence: scanner keys on claim reads and a createAdminClient/SERVICE_ROLE_KEY regex; a wrapper helper or a new unauthenticated route escapes it.

## Deferred from: code review of spec-22-4 (2026-10-15)

- `getMemberRegistrationFeeState` now denies roles outside owner/manager/supervisor/receptionist (e.g. `coach`) on the audit read. Unverified (maybe-false, medium if true): check whether coach could reach member detail before 22.4.
- `deleteAuthUserForCleanup` / `deleteMemberForCleanup` (`apps/dashboard/services/members.provisioning.ts`) are exported service-role writers with no `authorizeAction`; only reached after authorized steps today.

- source_spec: `_bmad-output/implementation-artifacts/spec-22-5-super-admin-second-factor-enrollment-flag-off.md`
  summary: Concurrent factor removals can both pass the last-factor check and leave zero verified factors while the flag is on.
  evidence: check-then-act in removeFactor; needs a DB lock or RPC; medium if reachable, unverified exploit; close before 22.6 flips the flag.
- source_spec: `_bmad-output/implementation-artifacts/spec-22-5-super-admin-second-factor-enrollment-flag-off.md`
  summary: Super Admin has no in-app aal1 to aal2 challenge or redirect while the flag is on.
  evidence: /security and every action gate at aal2; 22.6 AC covers the redirect to a second-factor prompt; must exist before the flag is flipped.
- source_spec: `_bmad-output/implementation-artifacts/spec-22-5-super-admin-second-factor-enrollment-flag-off.md`
  summary: apps/super-admin Vitest is not run by scripts/ci-local.sh stage_unit (only dashboard and mobile), so the new security tests and the env-gated provider test are ungated.
  evidence: stage_unit filters @gymos/dashboard and @gymos/mobile only; pre-existing gap.
- source_spec: `_bmad-output/implementation-artifacts/spec-22-5-super-admin-second-factor-enrollment-flag-off.md`
  summary: custom_access_token_hook exception handler returns the original event unchanged, which could echo an incoming app_role at aal1 when the flag is on.
  evidence: maybe-false, medium if true; settle by forcing a hook error at flag on and decoding the minted claims.

- source_spec: `_bmad-output/implementation-artifacts/spec-22-6-super-admin-bootstrap-second-device-and-recovery.md`
  summary: No audited way to turn super_admin_aal2 off without destroying factors (only the destructive reset script).
  evidence: review (blind hunter); real gap if enable misfires with a working factor; a `--disable` mode would settle it. Medium, unverified.
- source_spec: `_bmad-output/implementation-artifacts/spec-22-6-super-admin-bootstrap-second-device-and-recovery.md`
  summary: scripts/super-admin-aal2.test.sh exits 1 on its SKIP paths (pg module missing, other Super Admins present) and needs `npm i pg@8` over the network in CI.
  evidence: review (verification gap); an environment-dependent red in ci-local/ci.yml; first CI run on the epic PR settles it.
- source_spec: `_bmad-output/implementation-artifacts/spec-22-6-super-admin-bootstrap-second-device-and-recovery.md`
  summary: Enable checks factor counts, then waits on a typed confirmation inside the open transaction without re-checking or locking auth.mfa_factors.
  evidence: review (edge-case hunter); only a concurrent factor change by the sole operator can hit it; low-medium, unverified.

## Deferred from: code review of spec-22-6-super-admin-bootstrap-second-device-and-recovery (2026-10-15)

- Enable's all-Super-Admins refusal loop is tested only with one admin (`scripts/super-admin-aal2.test.sh` SKIPs when another Super Admin exists). A second fixture admin holding one factor would prove the loop; breaking it to check only the first admin keeps CI green. Medium if the loop regressed, unverified.

## Deferred from: code review of spec-22-7-session-limits-and-step-up (2026-10-16)

- Gate scoping paths untested in pgTAP: non-Super-Admin `session_gate_touch` writes no state; a session id owned by another user returns `session_expired`. Low probability; add alongside the 22-7 pgTAP patches.
- No component tests for `StepUpPrompt`, the `AddAdminModal` / `SecurityClient` step-up retry loop, or the `?expired=1` login notice. Covered by manual browser QA today.
- A still-live aal2 access token used directly against PostgREST is checked for session existence only, not idle/absolute age, until the next app request ends the session (unverified severity, bounded by JWT expiry). Add to the runbook "not done" list.

## Deferred from: code review of spec-23-1-support-role-assignment-live-gate (2026-10-20)

- support_assignments has no CHECK tying `activated_at`/`ended_at` to `state`, and no transition rules (the pgTAP test revives `ended` -> `active`). Add in 23.5, which owns the transitions. (The `updated_at` trigger landed in 23.3.) **Resolved 2026-10-21 (Story 23.5, 0139): CHECK `support_assignments_state_facts_chk` and the transition trigger `guard_support_assignment_transition` (ended is terminal); the 23-1 test now switches the trigger off only for its gate-leg flips.**
- "Active support membership implies active assignment and switch on" holds only on `members` writes; every consumer checks live. Resolved in 23.3 for the switch (0137 calls `private.support_set_membership(.., false)`); 23.5 must do the same on unassign/remove and put that in its acceptance criteria before it starts. **Resolved 2026-10-21 (Story 23.5): unassign, deactivate and the switch end or suspend the assignment and call `support_set_membership(.., false)` under the per-gym lock; pgTAP checks the invariant and the two-session race (`scripts/support-assignments-race.test.sh`).**
- source_spec: `_bmad-output/implementation-artifacts/spec-23-1-support-role-assignment-live-gate.md`
  summary: Rollback scripts for 0134/0135 are hand-copied function bodies that were only applied once on the local DB and never compared with the 0124/0061/0129/0065/0074/0133 bodies.
  evidence: Review (verification gap and blind hunter) found no test or drill; add a rollback round trip that diffs the restored definitions against the pre-0135 ones before the Epic 23 production deploy.

## Deferred from: code review of spec-23-2-support-excluded-from-counts-caps-notifications-metrics (2026-10-20)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-2-support-excluded-from-counts-caps-notifications-metrics.md`
  summary: The quiet-gym "no dispatch to support" pgTAP proof has no positive control showing the job does dispatch to a member in the same fixture.
  evidence: Medium if real (unverified): the job needs a low occupancy band and an open window, so zero dispatches could pass vacuously; the structural check that the body filters `m.role = 'member'` is the actual guarantee. A control assertion would settle it.

## Deferred from: code review of spec-23-2-support-excluded-from-counts-caps-notifications-metrics (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-2-support-excluded-from-counts-caps-notifications-metrics.md`
  summary: Rollback `scripts/rollback-0136-support-excluded-from-staff-counts.sql` restores six hand-copied function bodies and was never drilled; the 23-1 entry above names only 0134/0135.
  evidence: Extend the 23-1 rollback round trip to 0136 (apply 0136, run the rollback, diff `pg_get_functiondef` of the six functions and the ACLs against the pre-0136 definitions, assert `private.staff_roles()` is gone) before the Epic 23 production deploy.

## Deferred from: code review of spec-23-3-allow-gymos-support-switch-and-gymos-support-row (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-3-allow-gymos-support-switch-and-gymos-support-row.md`
  summary: Switching the Owner switch on restores every switch-suspended assignment without re-checking the support account (deactivated, locked or reset-pending while the gym was off).
  evidence: Low today (nothing deactivates accounts yet); 23-10/23-11 must end or lock the assignment (not only the account) so the restore skips it, and `set_allow_gymos_support` should then skip rows whose account is not activated.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-3-allow-gymos-support-switch-and-gymos-support-row.md`
  summary: Nothing stops an assignment going pending -> active while the switch is off except the membership trigger.
  evidence: 23-5 must refuse activation while `allow_gymos_support` is false (put it in its acceptance criteria); the live gate already denies in the meantime. **Resolved 2026-10-21 (Story 23.5): `confirm_support_assignment` re-checks switch, account and gym and refuses with a typed code; nothing activates automatically.**

## Deferred from: code review of spec-23-3-allow-gymos-support-switch-and-gymos-support-row (2026-10-21, round 2)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-3-allow-gymos-support-switch-and-gymos-support-row.md`
  summary: Rollback `scripts/rollback-0137-allow-gymos-support-switch.sql` was never drilled, and dropping `suspended_by_switch` loses which assignments the switch suspended.
  evidence: Extend the 0134/0135/0136 rollback round trip to 0137 before the Epic 23 production deploy; decide what happens to assignments left `suspended` by the switch.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-3-allow-gymos-support-switch-and-gymos-support-row.md`
  summary: Switch-on restore calls `support_set_membership(.., true)` per row; if one switch-suspended assignee gained a non-support membership in the gym while off, it raises and the whole Owner toggle rolls back.
  evidence: Fails loud and closed, unreachable until 23-10/23-11; when they land, make the setter skip or tolerate such rows together with the account-state check above.

## Deferred from: build of spec-23-4-create-support-account-and-invite (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: Which gym is active right after a multi-gym support sign-in.
  evidence: 23-6 decides; recommend forcing a pick (no default gym) so a request always acts on exactly one explicit gym. CLOSED by 23-6 (2026-10-21): decided as recommended and moved to 23-6b (explicit gym picker, no default gym), see the 23-6 planning entry below.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: The dashboard sign-in does not yet ask for the TOTP code for a support account, and nothing wires `session_gate_touch` for support requests.
  evidence: 23-6 owns the support request path; until then a support user signs in at aal1 and the live gate denies (aal2 required), so nothing leaks. CLOSED by 23-6 (2026-10-21): the database half shipped in 0140; the TOTP sign-in and the `session_gate_touch` wiring moved to 23-6b, see the 23-6 planning entry below.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: Removing a support account (Super Admin deletes the auth user) is blocked by the `support_accounts` foreign key; no remove or re-invite-after-activation flow exists.
  evidence: 23-5 (remove) and 23-11 (factor reset reuses the invite) own it; `issue_support_invite` currently refuses an activated account. **Remove half resolved 2026-10-21 (Story 23.5): `remove_support_account` deletes a never-activated account, its invites, assignments and auth user; an activated one is deactivated (`deactivate_support_account`), never deleted. The 23-11 re-invite after factor reset remains open.**
- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: Invite emails depend on MAIL_* and DASHBOARD_APP_URL being set in the Super Admin app's production environment.
  evidence: Check both before the Epic 23 production deploy; without DASHBOARD_APP_URL the invite action refuses (not_configured) and issues nothing.

## Deferred from: review of spec-23-4-create-support-account-and-invite (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: Invite-state labels `used` and `dead` in `get_support_accounts` are not asserted by any test.
  evidence: Add pgTAP assertions for both labels (consumed invite; superseded or attempt-locked invite).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: No end-to-end test of the invitee flow against a real GoTrue; it was exercised once by hand against the local stack.
  evidence: Add a scripted run (create user, invite, password, enrol, verify, activate) to the e2e or a local QA script.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: No component tests for `SupportInviteFlow` (dashboard) or `SupportPageClient` (Super Admin).
  evidence: Add render tests for the step transitions, the retry paths and the generic failure screen.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: No IP or edge rate limit on the four public invite actions; only the per-invite attempt counters limit guessing.
  evidence: Add an edge or per-IP limit before the Epic 23 production deploy; the 256-bit secret makes guessing impractical but unauthenticated calls are unbounded.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-4-create-support-account-and-invite.md`
  summary: A mistyped @gymosapps.com address leaves a stuck, never-activatable account (the mailbox is the binding).
  evidence: 23-5/23-11 own removal; until then the Super Admin cannot delete it (support_accounts foreign key). **Resolved 2026-10-21 (Story 23.5): `remove_support_account`.**

## Deferred from: review of spec-23-5-assign-unassign-and-remove (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-5-assign-unassign-and-remove.md`
  summary: No test shows a banned (deactivated) support user is refused a real password sign-in against GoTrue; the ban is covered only by a mocked admin client.
  evidence: The live gate denies once assignments end, so nothing leaks; add to the scripted invitee/e2e run deferred from 23-4.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-5-assign-unassign-and-remove.md`
  summary: Rollback `scripts/rollback-0139-support-assign-unassign-remove.sql` was proven once by hand and re-embeds hand-copied 0138 function bodies.
  evidence: Extend the 0134-0137 rollback round trip to 0139 before the Epic 23 production deploy.

## Deferred from: code review of spec-23-5-assign-unassign-and-remove (2026-10-21)

- `support_invite_check` deactivated leg is not pinned by a test of its own: the pgTAP case also supersedes the invite, so dropping the clause still passes. Add a live-invite plus `deactivated_at` case.
- No way to reverse a wrong deactivation or reuse the @gymosapps.com address (irreversible by design in 23-5). Record it in 23-11 (re-invite after factor reset).
- AC1/AC3 are proven indirectly: enrollment and the Owner switch are simulated with direct UPDATEs, and "next request denied" is asserted after unassign only. Add the real `activate_support_account` / `set_allow_gymos_support` paths and the gate check after deactivate and remove.
- No component tests for `SupportAssignmentsPanel`, `GymSupportPanel` and the new `SupportPageClient` branches.
- AC6: no ci-local GREEN recorded for the final tree; run `scripts/ci-local.sh` before the merge to epic/23.

## Deferred from: planning of spec-23-6-capability-allow-list-and-denied-set-matrix (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: 23-6b dashboard support request path: TOTP sign-in at aal2, `session_gate_touch` on every dashboard request and server action, explicit gym picker (no default gym), `support` accepted in the shell and nav, session-expired banner.
  evidence: Split from 23-6 by owner decision 2026-10-21. Until it ships no support session passes the live gate (no `support_session_state` row). Closes the two 23-4 deferrals that name 23-6 (active gym after sign-in; TOTP and gate wiring). Must ship before support is enabled for any gym.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: CLOSED by 23-6c: dashboard step-up for support: issue/consume UI and server actions for refunds, waivers and staff creation, reusing the Super Admin pattern.
  evidence: Split from 23-6 by owner decision 2026-10-21. The database half (step-up required, action names added to the 0127 list) stays in 23-6; the dashboard cannot yet obtain a grant, so these three writes are unusable by support until 23-6c. Closed: services/support-stepup.ts (verify/issue split), the refund, waiver and staff-creation actions, the three dialogs, vitest beside each, and smoke.mjs (real JWTs, real TOTP: no grant refused, valid code accepted, single-use, bound to the subject).

## Deferred from: build of spec-23-6-capability-allow-list-and-denied-set-matrix (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: Dashboard service paths that gate on `private.capability_roles` / `authorize_action` (`staff.create`, `member.provision`, `member.registration_fee_state`, `payment.initiate_staff`) do not list support; the live role helper returns NULL for support, so the dashboard cannot reach the allow-listed database objects through those paths.
  evidence: 0140 opts in the database objects only. 23-6b must decide how `authorize_action` resolves a live support caller (likely a `support_capabilities`-backed branch) when it wires the request path.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: Audit rows written by an allow-listed RPC still carry the real support person as `actor_id` and `actor_display_name` (the support user's `display_name`, or "GymOS Support" when unset).
  evidence: Proxy actor is 23-7, audit under the individual is 23-8. Do not enable support for any gym before 23-7 ships. `log_audit_event` now accepts the support gym (0140), so these rows are written today. CLOSED by 23-7 (2026-10-21, migration 0141): a live support caller now writes the gym proxy id and "GymOS Support"; the real individual is recorded by 23-8.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: The pre-existing policy `read gyms of own active memberships` still admits a support membership row without the live gate (it reads `members` directly).
  evidence: Gives a support person with a stale active membership read access to the gym row only (name, settings, `allow_gymos_support`). Memberships are deactivated by the writer when the switch goes off or the assignment ends, so the window is only drift. Tighten with the gym-picker work in 23-6b.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: Owner review queue for support-created staff (`members.created_by_support` is written; nothing reads it yet), and the `created_by_support` tag is visible to every gym staff reader of `members`.
  evidence: Queue and Owner-facing wording belong to 23-10 (Owner visibility). The tag names no individual.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: Decision to confirm: direct writes to `subscriptions` (insert, update) and deleting a plan are inside the allow-list under "member records and plans"; support also reads and verifies pending payments by direct UPDATE (amount pinned).
  evidence: Chosen to match what a Supervisor can do through the dashboard today. Remove the matching `support_*` policy and its `support_capabilities` row to narrow.

## Deferred from: review of spec-23-6-capability-allow-list-and-denied-set-matrix (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: `members.created_by_support` has no pin trigger (any role with member UPDATE can clear it) and `create_staff_member` replace-in-place also tags a pre-existing row.
  evidence: Fix with the 23-10 Owner review queue, the first reader of the tag: pin the column to a bypass GUC set only by `create_staff_member`, and tag only the insert branch.

## Deferred from: code review of spec-23-6-capability-allow-list-and-denied-set-matrix (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: `protect_payment_columns_on_staff_verify` does not pin `purpose`/`voided_at` for support.
  evidence: Same as the owner/manager/receptionist rule it extends; pre-existing.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: `log_audit_event` lets a live support caller write arbitrary action types into its own gym.
  evidence: Same for Supervisor today; restrict action types when 23-8 reworks audit actor identity. MOVED by 23-8 (2026-10-21, migration 0142): the accountability half is closed (every support-written audit row now has a `support_action_identity` row holding the real individual, Super Admin read only). Restricting which action types support may write is not in the 23-8 spec; it moves to the 23-10 criteria with the Owner visibility work, and support stays off for every gym until then.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: CLOSED by 23-6c: step-up grants are bound to (action, subject) only, not to role, phone, amount or reason.
  evidence: Settled as the recorded decision (spec-23-6c): the subject binding (payment id, member id, new staff user id) plus the 5-minute single-use window is the limit; confirmed by smoke.mjs (a grant for payment A does not authorise payment B).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: Unverified medium: "subscription status" in the denied set may mean member subscription status as well as `saas_billing_status`.
  evidence: Settled by the owner decision on support subscription writes (review round 2).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: Unverified medium: callers of `current_gym_status()` not enumerated for the role-before-suspension rule.
  evidence: Enumerate callers and add a catalog test in 23-6b.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: "No support session passes the live gate until 23-6b" is prose only.
  evidence: Owner rejected a kill-switch; 23-6b must ship before support is enabled for any gym.

## Deferred from: build of spec-23-7-hidden-identity-per-gym-proxy-actor (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-7-hidden-identity-per-gym-proxy-actor.md`
  summary: Screens that show "recorded by" resolve the actor name through `members`; the proxy has no `members` row, so a support-recorded payment, refund or audit entry shows no name there until 23-8 resolves "GymOS Support". The audit rows themselves already carry `actor_display_name = 'GymOS Support'`.
  evidence: By design (spec Never list). 23-8 also adds `support_action_identity` (the real individual, Super Admin read only). Do not enable support for any gym before 23-8 ships. CLOSED by 23-8 (2026-10-21, migration 0142): `services/actorNames.ts` (dashboard) and `getPaymentReceipt` (mobile) resolve the proxy through `get_gym_support_proxy_id()`; payments, refunds, guest-session recorders, waived-by and the audit actor filter read "GymOS Support", the member app shows the gym. `support_action_identity` is written with every action. Support still stays off until 23-9..23-11 and the master merge.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-7-hidden-identity-per-gym-proxy-actor.md`
  summary: Super Admin and support lifecycle writers still store the real `auth.uid()` (`assign_support.created_by`, `escalate_gym_data_access`, `revoke_gym_data_access`, and the `gym_id IS NULL` audit rows of 23.4/23.5). They are named exemptions in `support_proxy_actor.test.sql`.
  evidence: None of these is gym visible (gym_id NULL or Super Admin only). If one ever becomes gym visible it must move to `private.actor_id()`; the scan lists them so the decision is visible.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-7-hidden-identity-per-gym-proxy-actor.md`
  summary: Deleting a gym cascades to its proxy `users` row but not to the banned `auth.users` row (no gym delete path exists today; `users.support_proxy_gym_id` is `on delete cascade`).
  evidence: Harmless orphan (banned, no password, no identity). Clean up in whatever story adds a gym delete.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-7-hidden-identity-per-gym-proxy-actor.md`
  summary: Direct non-support inserts into `payments` / `refunds` still accept a client-supplied `actor_id` (the trigger forces the actor only for a live support caller, per spec).
  evidence: Pre-existing; no policy pins it. A forged actor by an Owner/Manager names a user of their own choosing. Consider pinning to `auth.uid()` for all callers in a later hardening pass.

## Deferred from: code review of spec-23-7-hidden-identity-per-gym-proxy-actor (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-7-hidden-identity-per-gym-proxy-actor.md`
  summary: Behavioral (not source-text) tests for the converted writers `connect_gym_payment_credentials`, `update_messaging_instance`, `front_desk_alerts_protect_columns` and `initiate_*`.
  evidence: Support cannot reach them today; 23-9 must add an assertion that the stored actor is the proxy when it opens the payment connection to support.

- Historic `payments`/`refunds`/`audit_log` rows may hold a support person's real `users.id` from 0140 (unverified, medium). Settle with a prod query joining the actor columns to support `members`; do before 23-8 enables support. CLOSED by 23-8 (2026-10-21): checked read-only on local (0 rows in every actor column) and on production (migrations at 0133: the `support` role value and `private.support_accounts` do not exist there, so no row can hold a support id). Recorded in docs/decisions.md.
- Raw `auth.users` insert in `ensure_support_proxy` leaves token columns NULL; GoTrue admin `listUsers`/`findUserByEmail` may fail (unverified, medium). Settle by running the real admin API against a local DB with proxies, before the master merge.

## Deferred from: build of spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces.md`
  summary: Behavioral tests that a live support session writes `connected_by` and `updated_by` identity rows are not possible yet: support cannot reach `connect_gym_payment_credentials` (Owner only) or `update_messaging_instance` (Super Admin only). Only the `dismissed_by` writer is exercised end to end; the other two are covered by the identity-cover scan (the body must call `private.record_support_identity`).
  evidence: 23-9 opens the payment connection to support and must add a pgTAP assertion that a support connect writes the proxy as `connected_by` and one `gym_payment_credentials` identity row.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces.md`
  summary: Error logs (Sentry) and CSV exports are app code, not database surfaces, so the per-surface pgTAP scan does not reach them. They are covered by dashboard unit tests (CSV outputs and the services' read lists) and by the fact that no service reads the identity table, not by a scan of Sentry payloads.
  evidence: Unverified medium: a thrown database error that embeds a user id in its message would be logged by `mapAndLog`. No current function raises a message with the support person's id (`support_proxy_missing` and `support_identity_missing` carry none). Re-check when 23-10 adds new raise sites.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces.md`
  summary: The disclosure answer is delivered outside the product; there is no notification to the Owner when it is stored, and no reminder to the Super Admin before `answer_due_at`.
  evidence: By design (spec Design Notes). The Super Admin inbox marks overdue requests; a reminder job can come with the 23-10 digest.

- source_spec: `_bmad-output/implementation-artifacts/spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces.md`
  summary: The Owner's disclosure request panel shows only "Entry <uuid prefix>" and offers "Ask about this entry" on rows that already have an open request.
  evidence: Real but cosmetic (review 23-8, low); show the audit action and date and hide the button for open rows before support is enabled for any gym.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces.md`
  summary: The Super Admin disclosure inbox shows no Owner contact to deliver the answer to.
  evidence: Owner contact is reachable from the gym detail page (review 23-8, low); add it to the inbox row.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces.md`
  summary: Reading the real identity through get_support_action_identity is not audited, and a disclosure answer is free text that could name the individual.
  evidence: Not required by the 23-8 spec (review 23-8, low); decide in 23-10 whether an identity lookup writes an audit row, and give the answer form guidance not to name the person.

## Deferred from: code review of spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces (2026-10-21)

- The "restrict action types support may write" deferral is moved to 23-10 only in this file; add it to the 23-10 criteria in the epics file (retro 67).
- `private.record_support_identity` is granted EXECUTE to `authenticated` because `front_desk_alerts_protect_columns` is not SECURITY DEFINER; private schema is unexposed and the function is a no-op outside a live support session. Consider making the trigger definer and revoking the grant.
- Per-surface leak proof is narrower than the 23-8 spec list: no error-log test, TS leak test is Owner-only, notifications and member-notes unseeded in the SQL scan, RPC returns unscanned, member message templates untested (review 23-8, medium, decided 1a). Reason: no error-log table; scan controls already show it can fail.
- Super Admin reads the real person only for audit_log rows via a "GymOS Support" display-string match; payments, refunds, gym_payment_credentials and messaging_provider_config identity rows have no reader (review 23-8, medium, decided 2b). Widen the reader and key it on the proxy id in 23-9/23-10.

## Deferred from: code review of spec-23-9-support-connects-the-payment-account (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-9-support-connects-the-payment-account.md`
  summary: Support step-up has no local lockout or failure audit; only Supabase's MFA rate limit applies to wrong codes.
  evidence: Accepted in docs/decisions.md (the 22.7 counter is Super Admin only). Medium; add a per-user counter and audit row before support is enabled for any gym (23-10 or 23-11).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-9-support-connects-the-payment-account.md`
  summary: The Settings payment form for support is unreachable until 23-6b admits the support role in the dashboard shell; close before support is enabled for any gym (belongs in 23-6b criteria).
  evidence: decisions.md 23-9 entry; the database function, action and form are tested but no end-to-end path exists.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-9-support-connects-the-payment-account.md`
  summary: Email retry is daily only (Vercel Hobby cron) and `payment_connection_email` is not in the job-runs alert list; a backlog or rows stuck at `failed` are not alerted.
  evidence: Review 23-9 (low); add an alert row when a paid cron plan or a second trigger exists.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-9-support-connects-the-payment-account.md`
  summary: Webhook credential-mismatch guard skips payments with a NULL credentials_id; the Super Admin NoticeBell has no component test; check-credentials-id scan is regex based; database.ts was hand-edited.
  evidence: Review 23-9 (low each); regenerate database.ts at the next type generation.

## Deferred from: build of spec-23-10-revocation-owner-visibility-and-velocity-lock (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: CLOSED by 23-10 (migration 0144): created_by_support pin and insert-only tagging; log_audit_event allow-list for a live support caller; get_support_action_identity audits each read; per-user wrong step-up counter with audit row for support; set_allow_gymos_support restore skips accounts that are not activated / locked / reset-pending / deactivated and people who gained another membership.
  evidence: docs/decisions.md 23-10 entry; support_revocation_velocity_lock.test.sql.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: The velocity lock (and the idle/absolute limits) only run when `private.session_gate_touch` is called for a support session; the dashboard request path does not call it yet.
  evidence: 23-6b must wire it before support is enabled for any gym; the database side and its tests are complete.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: The Owner review queue lists staff support CREATED (members.created_by_support). Staff support merely edited (create_staff_member replace-in-place) are not queued; they appear only in the daily digest count.
  evidence: Replace-in-place no longer tags a pre-existing row (23-6 deferral); queueing edits would need an identity row for members, which 0142 does not write.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: Velocity counts one action as one transaction (count of distinct recorded_at over support_action_identity). A support action that writes no audit, payment or refund row is not counted; two actions inside one transaction count once.
  evidence: Every allow-listed write audits, so none is known to be missed; revisit if an allow-listed write without an audit row is added.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: Limits are all [ASSUMPTION] (10/h per gym, 20/h per account, 3 payment-connection changes/day, 60 s); the 60 s cutoff is a stored value, not an enforced timer (access ends on the next request).
  evidence: 23.0 confirms or changes them in private.session_limits_config. The "restrict audit action types" criterion (retro 67) is now in the 23.10 criteria in epics.md.

## Deferred from: review of spec-23-10-revocation-owner-visibility-and-velocity-lock (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: The velocity lock and the 60 s cutoff are inert until the dashboard request path calls `session_gate_touch` (23-6b); `support_revocation_cutoff_seconds` is stored but nothing reads it.
  evidence: Add a dashboard test that a support request goes through the gate and is denied on `locked`, and test any Realtime or signed-link path against the cutoff, in 23-6b criteria (retro 67). Support stays off for every gym until then.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: A switch-suspended assignment skipped on restore (account locked, not activated or reset-pending) stays suspended after unlock.
  evidence: Low-medium; the Owner toggle or a Super Admin re-assign recovers it. Revisit with 23-11 (lifecycle).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: No catalog scan proves every audit action type written by an allow-listed support RPC is in `private.support_audit_actions`.
  evidence: Unverified medium: a missing type makes that support action raise at runtime. Add the scan in 23-6b.

## Deferred from: code review of spec-23-10 (2026-10-21)

- Digest failure status and suspended-gym exclusion are unasserted in section H of support_revocation_velocity_lock.test.sql; force a notice-insert error and a suspended gym with a countable action.
- Rollback-0144 drops unlock but leaves `locked_at` set (UNVERIFIED medium): read the rollback and add a preflight that raises when any support account is locked.
- Unlock sends no Owner "resumed" notice (23-11 with the restore deferral).
- Replace-in-place staff edits bypass the review queue (digest counts them only); revisit if "support-touched" is wanted.
- Velocity lock/60 s cutoff inert and allow-list catalog scan: already recorded above for 23-6b.
- Gym-wide velocity alert (a burst across several support people) is not built; the lock now counts only the toucher's own actions (23-10 review decision). Add a Super Admin alert if wanted.

## Deferred from: code review of spec-23-11-lifecycle-inactivity-recertification-and-factor-reset (2026-10-21)

- Backfill of `recorded_email` / `recertify_due_at` on pre-0145 rows is untested: run the two statements in a rolled-back transaction on a pre-0145-shaped row before the production migration, assert `support_live` is true.
- `change_support_contact` hardcodes `@gymosapps.com` (UNVERIFIED medium): check whether the invite path enforces the same domain; if not, align them or move the domain to config.
- Stray bullet about `support_audit_action_not_allowed` in epic-23-context.md belongs to 23-10; move or drop at merge.

## Closed by 23-6b: dashboard support request path (2026-10-21)

Every entry above that names 23-6b is closed here or re-homed with a reason (migration 0146, `support_request_path.test.sql`, `proxy.gate.test.ts`, `scripts/epic23-qa/smoke.mjs`).

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6b-dashboard-support-request-path.md`
  summary: CLOSED by 23-6b: TOTP sign-in at aal2 (`/auth/mfa`), `session_gate_touch` on every aal2 request in the proxy (pages, Server Actions, route handlers), explicit gym picker (hook fallback excludes support, `support_begin_session`), `support` admitted in the shell, nav and role lists, session-expired banner. Closes the 23-4 deferrals on active gym after sign-in and on TOTP/gate wiring.
  evidence: docs/decisions.md 23-6b entry; support_request_path.test.sql A-B, proxy.gate.test.ts, mfa-form / support-gym-picker / login-form tests, smoke.mjs.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: CLOSED by 23-6b: `authorize_action` resolves a live support caller through `support_live_for(user, gym, session)` and `capability_roles` lists support for the four service-path capabilities.
  evidence: 0146; support_request_path.test.sql section C (live, locked, recertification, reset pending, idle, absolute, switch off, assignment inactive, no session).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: CLOSED by 23-6b: the "read gyms of own active memberships" policy no longer admits a support membership; support reads its gym through `support_read_own_gym` (live gate).
  evidence: 0146; support_request_path.test.sql section D.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: CLOSED by 23-6b: callers of `current_gym_status()` are enumerated and the role-before-suspension rule is a catalog test.
  evidence: support_request_path.test.sql E1-E3 (six callers with no role helper are named in the test).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6-capability-allow-list-and-denied-set-matrix.md`
  summary: "No support session passes the live gate until 23-6b" is no longer prose only: a support session now passes it through the proxy gate, and the proxy test fails if a path can bypass it. Support is still enabled for no gym; the owner-rejected kill switch stays rejected.
  evidence: proxy.gate.test.ts (scan of the gate position and of the matcher); smoke.mjs.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-9-support-connects-the-payment-account.md`
  summary: CLOSED by 23-6b for the shell: a live support person reaches Settings and the 23-9 connect dialog. The step-up code the dialog asks for is the existing 23-9 flow; refunds, fee waivers and staff creation need the 23-6c step-up UI.
  evidence: SettingsForm already passes `isSupport`; Sidebar/role tests; browser row S6 in scripts/epic23-qa/README.md.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: CLOSED by 23-6b: the velocity lock and idle/absolute limits now run because the proxy calls `session_gate_touch` for every aal2 request, and a locked answer signs the session out (proxy.gate.test.ts, smoke.mjs "locked").
  evidence: proxy.gate.test.ts; smoke.mjs.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: Re-homed (60 s cutoff, Realtime and signed links): the cutoff is enforced per event by RLS (a Realtime row for a session that is idle, unassigned or locked is not delivered, tested for `payments` and `front_desk_alerts`) and per request by the gate and the picker check, both immediate. The stored `support_revocation_cutoff_seconds` is still read by nothing; no support-specific signed link exists. Re-home: remove the unused setting or wire it if a long-lived subscription is ever added (23-10 owner).
  evidence: support_request_path.test.sql E7-E12.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: CLOSED by 23-6b: audit-action completeness scan. Every action type reachable from an allow-listed RPC or a trigger is in `support_audit_actions`, apart from three named ones no support capability triggers.
  evidence: support_request_path.test.sql E4-E6.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6b-dashboard-support-request-path.md`
  summary: Not done (re-homed): the dashboard e2e (Playwright) has no support scenario; the browser run is the manual section S of scripts/epic23-qa/README.md (the owner runs browser QA). Wrong authenticator codes at the dashboard sign-in are limited only by Supabase's MFA rate limit (no local counter, as for the 23-9 step-up).
  evidence: CLOSED by 23-6c: the sign-in form reports a rejected code to recordMfaFailureAction (stepup_record_failure), so sign-in and the three dialogs share one per-user counter; at the threshold the account locks and the person lands on the login page with the expired notice (mfa-form.test.tsx, smoke.mjs lock section).

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6b-dashboard-support-request-path.md`
  summary: A support person who passes the authenticator code and leaves before `support_begin_session()` runs keeps the last-used gym in the next token (the hook honours `users.active_gym_id`), so the picker is skipped in that window.
  evidence: Unverified medium (review of 23-6b). It is only ever a gym they are still assigned to. Settle with a per-session pick (the hook honours a support gym only when `switch_active_gym` recorded it for that session id); that changes the frozen "clears after the code is verified" wording, so it needs an owner decision. Before support is enabled for any gym.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6b-dashboard-support-request-path.md`
  summary: `private.support_live_for` repeats every leg of `private.support_live` (0145) with the session passed in; the two can drift.
  evidence: Review of 23-6b. Add a parity pgTAP test (same answer for lock, recertification, idle, absolute and switch-off), or make `support_live` call `support_live_for` once a story may touch the gate.
- source_spec: none
  summary: `supabase/tests/loyalty_subscriber_rule.test.sql` fails between 23:00 and 24:00 UTC (tests 8, 14, 20: expiry dates one day off).
  evidence: Found 2026-10-21 23:13 UTC while gating 23-6b. The gym timezone is Africa/Douala (UTC+1), so from 23:00 UTC the gym's local date is already tomorrow while the test's `current_date` is still today. The same test passes at any other hour and nothing in 23-6b touches it. Fix the test to take today from the gym's own timezone.

- source_spec: `_bmad-output/implementation-artifacts/spec-23-12-support-page-tabs-and-modals.md`
  summary: The support page status message is never cleared, so a success or error line survives tab switches and later actions.
  evidence: Pre-existing behaviour of SupportPageClient and GymSupportPanel; more visible now that sections are tabs.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-12-support-page-tabs-and-modals.md`
  summary: SupportLifecyclePanel treats every non-null resetState as an open reset and hides Reset and Change address for it.
  evidence: Logic unchanged from the original panel. Marked unverified (medium if wrong): confirm the resetState values returned by the lifecycle RPC, e.g. whether an executed or cancelled reset should keep the actions hidden.

## Deferred from: code review of spec-23-12-support-page-tabs-and-modals (2026-10-22)

- Status message never cleared and `resetOpen` hiding actions after `executed`: both already recorded above from the build session; nothing new. For `resetOpen`, `executed` is documented as waiting for re-enrolment, so the hiding may be intended.

## Closed by the Epic 23 retrospective closure (2026-10-22)

Migrations 0148 and 0149, `scripts/rollback-rehearsal-epic23.sh`, `support_retro_closure.test.sql`, `docs/runbooks/deploy-epic-23.md`. Source: `epic-23-retro-2026-10-22.md`.

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6b-dashboard-support-request-path.md`
  summary: CLOSED by 0148: `support_live` and `support_live_for` repeated every leg of the live gate; both now call `private.support_live_core`, and `support_retro_closure.test.sql` section A asserts they agree on every leg.
  evidence: 0148; support_retro_closure.test.sql A1-A15 (negative run against the pre-0148 functions fails B4, B5, C1).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: CLOSED by 0148: `support_revocation_cutoff_seconds` was read by nothing; the setting is removed and the epic context says the guarantee is the next request.
  evidence: 0148 section 3; support_retro_closure.test.sql C1; epic-23-context.md "As built".
- source_spec: `_bmad-output/implementation-artifacts/spec-23-7-hidden-identity-per-gym-proxy-actor.md`
  summary: CLOSED by 0149: raw `auth.users` proxy rows had NULL GoTrue token columns, which made the Admin API user listing answer HTTP 500. Reproduced locally (500), fixed (200). Production had not applied 0141 yet.
  evidence: 0149; support_retro_closure.test.sql D1-D2 (D2 fails with 0149 rolled back).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-11-lifecycle-inactivity-recertification-and-factor-reset.md`
  summary: PROVEN: the 0145 backfill of `recorded_email` and `recertify_due_at` on rows that pre-date 0145 (rolled-back transaction on the local DB): before, `support_live_for` is false (fails closed); after, the e-mail is recorded in lower case, the due date is 90 days out and the account is live.
  evidence: scratch proof 2026-10-22, recorded in docs/runbooks/deploy-epic-23.md gate G5. Production has no support accounts, so the backfill touches no row there.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: CLOSED: rollback of 0144 left `locked_at` set with no unlock function. The script now refuses while any support account is locked.
  evidence: scripts/rollback-0144-support-revocation-velocity-lock.sql guard; rehearsal clears locks inside its rolled-back transaction.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-1-support-role-assignment-live-gate.md`
  summary: CLOSED: rollbacks for 0134-0149 were never rehearsed as a set. `bash scripts/rollback-rehearsal-epic23.sh` runs all 16 in reverse in one rolled-back transaction (16 of 16 pass; Epic 22 objects kept).
  evidence: scripts/rollback-rehearsal-epic23.sh. It proves the scripts run and remove the Epic 23 objects; it does not prove they equal production's prior definitions (production has none of 0134-0149 yet).
- source_spec: `_bmad-output/implementation-artifacts/spec-23-9-support-connects-the-payment-account.md`
  summary: CLOSED in code by 23-10 and 23-6c (not marked at the time): the support step-up counter before support is enabled; one per-user counter shared by sign-in and the three dialogs.
  evidence: deferred-work.md entries marked CLOSED by 23-6c; 0147; mfa-form tests.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: CLOSED in code by 23-11 (not marked at the time): restore of switch-suspended assignments on unlock and recertify.
  evidence: 0145 `private.support_restore_assignments`; support_lifecycle.test.sql. A related gap, the switch-on restore skipping the recertification leg, was fixed in 0148.
- source_spec: `_bmad-output/implementation-artifacts/epic-23-context.md`
  summary: CLOSED: the stray `support_audit_action_not_allowed` bullet is labelled as 23.10's rule, and the context file has an "As built" block for the divergences the owner decided.
  evidence: epic-23-context.md line 37 and the final section.

## Deferred from: Epic 23 retrospective closure (2026-10-22)

- source_spec: `_bmad-output/implementation-artifacts/epic-23-retro-2026-10-22.md`
  summary: The `loyalty_subscriber_rule.test.sql` clock failure (tests 8, 14, 20) is not only a test artefact. `confirm_renewal` sets `start_date` and the carry of remaining days from the database's `current_date` (UTC), while the loyalty rule judges "on time" in the gym's local date (`now() at time zone gyms.timezone`, 0119 line 153; Douala is UTC+1). Between 23:00 and 24:00 UTC the two dates differ by one day, so a renewal made in the first local hour of a day can carry or stamp one day differently from what the rule assumes.
  evidence: Reproduced 2026-10-22 23:05 UTC: the file fails at M1 (`new_expiry` is not `start_date + 30`); it passes at any other hour. `0121_early_renewal_carries_remaining_days.sql` lines 106 and 342-345 use `current_date`. Not changed here: it is subscription-date logic in a live path and needs an owner decision (move `confirm_renewal` to the gym-local date, or accept UTC). Until then, run the full `ci-local.sh` outside 23:00-24:00 UTC.

## Deferred from: owner browser QA S15 (2026-10-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6c-dashboard-support-step-up.md`
  summary: A support person who adds staff (Settings > Staff > Add staff) never sees them, or any other staff, in the Staff list. The row is created (member `A New Staff`, role manager, `created_by_support = true`, step-up code consumed) but the list stays empty.
  evidence: Reproduced 2026-10-23 as `qa23-active` in Gym A. Cause: policy `support_read_own_members` limits a live support session to `role = 'member'` rows, so the staff query in `apps/dashboard/services/staff.ts` (`listStaff`) returns nothing for support, not even the Owner. Read as that session: 5 `members` rows, 0 staff-role rows. This is least privilege working as written, not a leak; the open question is the UX. Options: leave it (the Owner sees the new person and the review card), show support a confirmation and a count, or add a narrow read of only the staff it created. Owner decision.

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6b-dashboard-support-request-path.md`
  summary: A support person is sent to the generic `/auth/update-password` page the first time they enter a gym, even though they already set a password in the invite. `users.must_change_password` defaults to true (0016) and neither the invite flow (`supportInvite.ts`, 0138) nor `activate_support_account` clears it. Whatever new password they type there replaces the one from the invite.
  evidence: Reproduced 2026-10-23 in owner browser QA: `qa23-active` (seeded with the flag true like every other seeded support account) was redirected to `/auth/update-password` after picking Gym A, changed the password, and the seeded `Epic23Support!` then failed with `invalid_credentials` at the auth service while `qa23-second`, `qa23-idle` and `qa23-reset` still accepted it. The layout redirect is `app/(dashboard)/layout` (`redirect("/auth/update-password")`). `qa23-new` never saw it because it had no gym to enter. CONFIRMED on the real invite flow, 2026-10-23: `qa23-fresh` was created, invited, given a password on the invite page and enrolled an authenticator (activated, one verified factor) and still has `must_change_password = true`, so it would be sent to `/auth/update-password` on first entering a gym. Fix options: clear the flag in `activate_support_account` (database) or in `verifyTotpAndActivate`, or exempt support from the gate. Owner decision; README S1-S4 currently assume no such page.

- source_spec: `_bmad-output/implementation-artifacts/spec-23-11-lifecycle-inactivity-recertification-and-factor-reset.md`
  summary: A support person whose recertification is overdue signs in, passes the code, can pick the gym, and then sees the generic "Something went wrong on our end" error on every gym page. No data is exposed (the live gate denies every row), but there is no message saying why and no redirect to the login page. README row S10 had promised a redirect.
  evidence: Reproduced 2026-10-23 as `qa23-recert` (assignment active, recertification overdue). Dashboard log: `switchActiveGym` succeeded, then `[gym-settings] resolved to not_found: gym row not found for read (stale claim or RLS-denied)` and the Overview error. `smoke.mjs` asserts the same at the database level ("recert: the gate itself is ok (recertification is a live-check leg)"; "sees nothing in Gym A"). Fail-closed as designed in 23-11; the open question is UX. Options: leave it, or let the proxy gate answer a distinct "recertification overdue" state (as it already does for `locked`) and show a clear page. Owner decision.

## Closed by the Epic 23 retro decisions (2026-10-23)

Migrations 0150-0153, the dashboard proxy and labels, `docs/decisions.md` (2026-10-23 entry). Source: the owner QA findings above.

- source_spec: `_bmad-output/implementation-artifacts/spec-23-6b-dashboard-support-request-path.md`
  summary: CLOSED by 0150: a support person is no longer sent to `/auth/update-password` on first entering a gym; activation clears `must_change_password` (and activated accounts are backfilled).
  evidence: support_account_invite.test.sql 66 and 68 (68 fails with 0150 rolled back); seeded accounts now show the flag false.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-11-lifecycle-inactivity-recertification-and-factor-reset.md`
  summary: CLOSED by 0153 and the proxy: an overdue recertification shows a clear "Recertification overdue" page instead of the generic error. The denial itself is unchanged (the live gate).
  evidence: support_retro_closure.test.sql E1-E4; proxy.gate.test.ts "proxy overdue recertification" (5 cases); README S10. Browser check pending.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6c-dashboard-support-step-up.md`
  summary: DECIDED, unchanged: a support person still cannot read the staff list (least privilege). The toast after adding someone now says so and that the Owner reviews the account.
  evidence: StaffPageClient.supportNote.test.tsx; docs/decisions.md 2026-10-23.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-8-audit-under-the-individual-disclosure-and-member-facing-surfaces.md`
  summary: CLOSED by 0151: a support refund writes a `refund_recorded` audit row, so the Owner can file a disclosure on it and the Super Admin reader shows the real person (this was the identity-reader gap, G7).
  evidence: smoke.mjs "refund: a support refund writes one refund_recorded audit row" and "that audit row has the real person behind it".
- source_spec: `_bmad-output/implementation-artifacts/spec-23-10-revocation-owner-visibility-and-velocity-lock.md`
  summary: CLOSED by 0152: unlock tells the Owner access is back (audit row `gymos_support_access_resumed` and a notice, naming nobody); the audit page labels `ended` and `resumed` in EN and FR.
  evidence: support_lifecycle.test.sql 145-147 (145 and 146 fail with 0152 rolled back); auditLabels.epic23.test.ts.
- source_spec: `_bmad-output/implementation-artifacts/spec-23-6b-dashboard-support-request-path.md`
  summary: DECIDED, accepted: the picker window (G6) and the invite rate limit (G2). Reasons are in docs/decisions.md; the firewall rule for G2 is a setting to add if the plan allows.
  evidence: docs/decisions.md 2026-10-23; docs/runbooks/deploy-epic-23.md.

## Split at build of 26.1 (2026-10-23)

- source_spec: none
  summary: Story 26.2, the members-only CSV import (no plan, members left awaiting the registration fee, fee 0 allowed with a warning), is deferred to follow 26.1.
  evidence: Split from the Epic 26 request: 26.2 reads and writes the three profile fields that 26.1 adds, so it builds on 26.1's migration and forms; its acceptance criteria are in epics.md (Epic 26) and in the spec the build creates for it after 26.1 is done.

## Deferred from: review of spec-26-1-member-profile-fields (2026-10-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-26-1-member-profile-fields.md`
  summary: The privacy policy has no stated route for a member to ask staff to correct or delete their year of birth, profession or neighborhood, and a change of the policy date has no notice to existing members.
  evidence: Review finding (blind hunter). It concerns the whole policy text and the product's handling of policy changes, not the three fields alone, so it is a legal and product decision. The EN wording of the Identity row was tightened in 26.1; the owner should read the policy changes before release.
- source_spec: `_bmad-output/implementation-artifacts/spec-26-1-member-profile-fields.md`
  summary: `csvEscape` in `apps/dashboard/services/members.export.ts` neutralises a leading `=`, `+`, `-` or `@` but not a leading tab or carriage return, which spreadsheet formula-injection guidance also lists.
  evidence: Pre-existing guard (names were already free text in the export). 26.1 adds two more free-text columns through it, so the exposure grew slightly. One-line change to the guard's character class plus a test.
- source_spec: `_bmad-output/implementation-artifacts/spec-26-1-member-profile-fields.md`
  summary: The members export (`exportMembersCsv`) has no role check of its own beyond row security, and writes no audit row for an export.
  evidence: Pre-existing: the action calls the service directly. The export now carries more personal data to the same population (whoever can read members of the gym). Decide whether exports should be limited by role and audited.

## Deferred from: review of spec-26-2-members-only-csv-import (2026-10-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-26-2-members-only-csv-import.md`
  summary: The `onImported(count, awaiting, warning)` to toast mapping in `MembersPageClient` is not covered by any page-level test.
  evidence: Review finding (verification gap). No test renders `MembersPageClient`'s import handler; the modal test mocks `onImported`, and the locale test only keeps the placeholders. A swapped `count` and `awaiting` would show a wrong number in the toast (data is correct).
- source_spec: `_bmad-output/implementation-artifacts/spec-26-2-members-only-csv-import.md`
  summary: The import preview does not show birth year, profession or neighborhood, so a shifted column among those three is not visible before confirming.
  evidence: Review finding (blind hunter). The preview shows name, phone, plan, status, join date and expiry for the first 5 rows. Mitigated for the case that matters (a mis-mapped plan column) by the new "N rows have no plan" line.

## Deferred from: code review of spec-24-3-staff-session-cookies-host-prefix-host-only (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-3-staff-session-cookies-host-prefix-host-only.md`
  summary: The Playwright baseline run against a deliberately unprefixed cookie (last acceptance criterion) is not evidenced by the 24-3 diff.
  evidence: Review finding (acceptance auditor, blind hunter), maybe-false, would be medium if true. The only negative case in the diff is a vitest test; no e2e files changed. Settle by finding the negative Playwright run in the 24-3 ci-local log, or running it once and recording it.

- source_spec: `_bmad-output/implementation-artifacts/spec-24-4-public-site-schema-and-hardened-reader-role.md`
  summary: `net._http_response` (pg_net) is readable by PUBLIC, so by `anon`, `authenticated` and `public_site_reader`; webhook response bodies may be exposed.
  evidence: Confirmed locally on 2026-11-08 (`has_table_privilege` true, ACL `=arwdDxtm/supabase_admin`). Pre-existing, owned by supabase_admin; verify on production and mitigate there (revoke as supabase_admin or accept) before the landing role goes live (24.10).
- source_spec: `_bmad-output/implementation-artifacts/spec-24-4-public-site-schema-and-hardened-reader-role.md`
  summary: Prove `default_transaction_read_only` and `statement_timeout` on a real login as `public_site_reader`, and confirm `REVOKE USAGE ON SCHEMA public FROM PUBLIC` breaks no platform role on production.
  evidence: Unverified locally (SET ROLE does not apply role settings; hosted platform roles absent). Settle with the production pooler probe on the pre-release checklist.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-4-public-site-schema-and-hardened-reader-role.md`
  summary: Landing no-Supabase check does not scan lockfile, workspace dependencies, `next.config` env or `turbo.json`; `gym_pages.content` has no value-type or size limits, `page_name_id` no uniqueness.
  evidence: Low-severity gaps beyond the spec's manifest scope; content and name constraints belong to 24.7/24.8.
  closed: [Partly closed in 24.8, see "Closed by build of spec-24-8" at the end.]

## Deferred from: code review of spec-24-4 (2026-11-08)

- [Closed 2026-11-10/11: production roles check passed, `docs/decisions.md` "G2 read-only findings" and "G2 closed".] `REVOKE USAGE ON SCHEMA public FROM PUBLIC` effect on platform roles `authenticator`, `supabase_storage_admin`, `supabase_realtime_admin`, `pgbouncer`, `dashboard_user` is unverified (medium if true). Settle with a production role-by-role USAGE probe before release (pre-release checklist item 4).
- `gym_pages.content` CHECK limits top-level keys only; nested type and size limits belong to 24-7/24-8. [Closed in 24.8, see "Closed by build of spec-24-8" at the end.]

## Deferred from: code review of spec-24-5 (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-5-page-content-fields-and-public-plans.md`
  summary: Close before 24.8 ships: the publish gate must also require lat and lng together, and decide what `open == close` and an empty `{}` hours object mean; the snapshot renderer must escape all gym text (the `<` `>` check is a blocklist only, control characters and entity-encoded markup are stored as typed).
  evidence: Setter and CHECKs accept a lat without a lng, `open == close` and `{}` hours; page completeness is FR-199 (24.8).
  closed: [Partly closed in 24.8, see "Closed by build of spec-24-8" at the end.]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-5-page-content-fields-and-public-plans.md`
  summary: Close before 24.9 ships: add one shared valid/invalid fixture that both the Zod schema (vitest) and `set_gym_page_content` (pgTAP) must agree on, covering emoji length (UTF-16 vs code points) and the lat/lng rounding edge (SQL rounds to 6 places before the range check, Zod rejects 90.0000004).
  evidence: The two layers are tested only against themselves; whitespace trimming already diverged once and was patched.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-5-page-content-fields-and-public-plans.md`
  summary: `gyms` INSERT is not pinned, so a super admin insert can write page fields without the setter or an audit row; also `gym_page_content.test.sql` checks the setter's admitted roles by regexp over `prosrc` rather than looping over the role enum, and `scripts/rollback-0161-gym-page-content.sql` is not run by any test.
  evidence: `super_admin_insert_gyms` is the only gyms insert path, so no Owner can reach it; the rollback was applied, rolled back and re-applied by hand once.

## Deferred from: code review of spec-24-5-page-content-fields-and-public-plans (2026-11-08)

- **Lat/lng can be stored independently** (`supabase/migrations/0161_gym_page_content.sql:95`). A half-set coordinate can reach the 24.8 gate. Fix: require the pair in the 24.8 publish gate / 24.9 form, or add CHECK `(page_lat is null) = (page_lng is null)`. [Closed in 24.8, see "Closed by build of spec-24-8" at the end.]
- **`pin_plan_public` silently makes directly inserted plans private** for every writer including `service_role`. Audit seeds, imports, plan-duplicate and `scripts/demo-gym/` for inserts that expect `is_public = true` before 24.8. [Closed in 24.8, see "Closed by build of spec-24-8" at the end.]
- **`gyms` INSERT is not pinned** (`pin_gym_page_content` is BEFORE UPDATE only). A super admin insert can write page fields with no setter or audit row. Owner confirmed keep deferred at the 24-5 review (2026-11-08).

## Deferred from: code review of spec-24-6-page-media-private-originals-re-encoded-derivatives (2026-11-08)

- **`public_site.page_media` has no per-page join key** (`supabase/migrations/0162_gym_page_media.sql`, view). It exposes only `derivative_key`, `kind`, `sort_order`, so a reader sees every published gym's media in one list. Close before 24.8: tie media to the page snapshot (24.8 owns this; use a non-leaking key such as `page_name_id`, not `gym_id`) and update `public_site_reader_privileges.test.sql` deliberately. [Closed in 24.8, see "Closed by build of spec-24-8" at the end.]
- **Deleted and replaced derivatives stay fetchable by URL, originals keep their metadata, until the 24.11 purge.** Known and accepted in the spec; 24.11 must land before any public launch of landing pages. Close before the landing-page feature flag is on. [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]
- **Registering after a lost RPC response removes live objects** (`apps/dashboard/services/page-media.ts` `storeAndRegister`). If `register_page_media` commits but the response is lost, the catch deletes the objects the row points at. Fix: on an ambiguous failure look up the derivative key before removing. Rare; not seen.
- **Concurrent uploads, real Storage and Vercel sharp bundling are unverified.** [Real Storage and Vercel sharp: closed, logo, banner and gallery uploads work on the production deploy (SmartSana pilot page, 2026-11-11); concurrent uploads remain unverified.] Storage uploads and `Cache-Control: max-age=300` were checked against mocks only; sharp's native binary on Vercel is first exercised at the first deploy. Verify on the first preview deploy that uploads 24.9 sends work end to end.

## Deferred from: code review of spec-24-6-page-media-private-originals-re-encoded-derivatives (2026-11-08, pass 2)

- **Gym deletion orphans page media objects** (`supabase/migrations/0162_gym_page_media.sql`, `gym_id ... on delete cascade`). Deleting a gym drops the rows but leaves every original (EXIF/GPS intact) and derivative in both buckets, with no key left to find them. A failed rollback removal in `removeObjects` is also only `console.error`, with no durable record. Close before 24.11 ships: the purge must cover gym deletion and include an orphan sweep. [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]
- **No bound on deleted rows or upload rate per gym.** Upload/delete cycles of logo, banner or gallery grow `gym_page_media` and the buckets until the 24.11 purge exists; each upload costs a sharp decode and encode. Decide a rate limit or per-gym storage ceiling with the 24.9 editor. [Rate limit closed in 24.9 (30 uploads per gym per 24 hours); tombstone rows re-deferred in 24.11, see "Closed by build of spec-24-11" at the end.]

## Deferred from: code review of spec-24-6-page-media-private-originals-re-encoded-derivatives (2026-11-08, pass 3)

- **No test that the page media error copy exists in both locales** (`apps/dashboard/locales/en.json`, `fr.json`, `pageMedia.errors.*`). All nine keys are present today, but nothing fails if one is dropped or a code is added without copy; `page-media.test.ts` mocks `t` as identity. Add a key-parity test in 24.9, where the editor renders these messages.

## Deferred from: build of spec-24-7-page-names-claim-hold-rename-redirect (2026-11-08)

- **Word-list screen for Super Admin is not built.** `add_page_name_word`, `remove_page_name_word` and `list_page_name_words` exist, audited and tested, but there is no UI; until one exists a Super Admin changes words through the API or SQL. Zone words cannot be removed by the function (migration only). Build with the Owner/Super Admin name work in 24.9 or 24.11. [Re-deferred in 24.11: the frozen 24.11 spec does not include SA-22; see "Deferred from: build of spec-24-11" at the end.]
- **`gym_pages.content` nested value limits move to 24.8.** The 24-4 item "content has no value-type or size limits" is not closed here; 24.7 closed only `page_name_id` uniqueness (foreign key and unique index). 24.8 builds the snapshot and owns the content shape. [Closed in 24.8, see "Closed by build of spec-24-8" at the end.]
- **Redirect lookup and the name-active predicate are not wired.** `public_site.pages` does not yet join `page_names` (24.8) and nothing serves a redirect (24.10); until then a `redirect` row has no reader. [Partly closed in 24.8, see "Closed by build of spec-24-8" at the end.]
- **A gym going back to its own redirected name loses that redirect if the hold is then rejected.** The redirect is released at claim time so the held row can take the unique name. Rare; revisit if rejections of returning names are common.
- **Near-match scan reads every non-released name and folds it per claim.** Fine at hundreds of gyms; add a functional index on the folded name or a stored fold column if claims slow down.
- **A suspended gym with a published page keeps its name past 12 months** (literal spec: the sweep releases only with no published page). Confirm with 24.8, which decides whether suspension unpublishes the page. [Closed in 24.8, see "Closed by build of spec-24-8" at the end.]

## Deferred from: code review of spec-24-7-page-names-claim-hold-rename-redirect (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-7-page-names-claim-hold-rename-redirect.md`
  summary: The `page_names_sweep` partial-failure path (a row that raises, `job_runs.status = 'failure'`, other rows still processed) has no test.
  evidence: Verification-gap review: nothing asserts `failure`; a handler that swallowed the error or always logged success would pass every sweep assertion. Needs a fixture that makes the update or `log_audit_event` raise (medium if true, unverified).
- source_spec: `_bmad-output/implementation-artifacts/spec-24-7-page-names-claim-hold-rename-redirect.md`
  summary: Close before 24.9: `PAGE_NAME_ERROR_CODES` lists `not_admitted` and `gym_not_active`, but `claim_page_name` raises `permission denied` and `claim_page_name: gym <uuid> is not active`, so no message carries those codes.
  evidence: The Owner screen (24.9) must map the two messages in its service (as 24.6 does for `permission denied`) or the database must raise typed suffixes; add one mapper test per code against the real message. The gym UUID in the message is the 0161 pattern.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-7-page-names-claim-hold-rename-redirect.md`
  summary: The `page_name_*` audit action types (claimed, renamed, held, withdrawn, approved, rejected, released) have no labels in the dashboard audit map.
  evidence: `apps/dashboard/app/(dashboard)/audit/auditLabels.ts` falls back to the raw string; 24.5 and 24.6 types are unlabeled too. Do one Epic 24 labels pass with an `auditLabels.epic24` test.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-7-page-names-claim-hold-rename-redirect.md`
  summary: Brand words are matched as substrings and refuse (not hold) a name, so `orange-boxing` or `insecure-gym` cannot be claimed and Super Admin cannot override.
  evidence: FR-202 says "names containing a credential or brand word cannot be claimed" and the build follows it literally. A product call: match whole hyphen parts, or hold short brand words (`mtn`, `tara`, `momo`, `orange`) for review. Decide before the first real gym claims a name.

## Deferred from: code review of spec-24-7-page-names-claim-hold-rename-redirect, pass 2 (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-7-page-names-claim-hold-rename-redirect.md`
  summary: Close before 24.8 publishes: `gym_pages.page_name_id` has a plain foreign key only, so a page could reference another gym's name or a held/redirect/released row.
  evidence: Nothing writes the column yet. 24.8's publish/snapshot writer must require the gym's own `active` name (or add a composite FK `(gym_id, page_name_id)`); put it in the 24.8 acceptance criteria.
  closed: [Closed in 24.8, see "Closed by build of spec-24-8" at the end.]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-7-page-names-claim-hold-rename-redirect.md`
  summary: Close before 24.9 / 24.11: the Owner is not told when a Super Admin claim replaces their name (old links die at once) or when the sweep releases an idle name after 12 months; no pre-release warning.
  evidence: Only `decide_held_page_name` writes a notice. Not in the 24.7 spec. Add notice copy (EN/FR) and an optional 11-month warning to the 24.9 or 24.11 acceptance criteria.
  closed: [Partly closed in 24.8, see "Closed by build of spec-24-8" at the end.]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-7-page-names-claim-hold-rename-redirect.md`
  summary: Brand-word check runs on the unfolded name, so `s3cure-l0gin` (folds to `securelogin`) is not refused or held; extends the brand-word substring item above.
  evidence: `private.page_name_has_brand_word` uses `position(word in name)` on the raw name; near-match only compares the whole folded name to a brand word. Decide with the substring product call before the first real gym claims a name.

## Closed by build of spec-24-8 (2026-11-08)

Migration `0164_publish_gate_snapshot.sql` (provisional number). Each line says what closed an earlier item and where the evidence is.

- **24-4 / 24-7: `gym_pages.content` value limits.** CHECK `gym_pages_content_keys` now also requires `plans` and `gallery` to be arrays, `hours` an object and the whole value at most 64 KiB; `name` joins the allowed keys. Evidence: `gym_page_publish.negative.test.sql` (the table's own walls). A snapshot over the cap is a gate code (`too_large`, limit 65000 bytes) so a trigger never raises the CHECK.
- **24-5: publish gate requires lat and lng together; `open == close` and `{}` hours.** The gate reports `map_incomplete` for a half coordinate and `no_hours` unless one day is non-null. `open == close` and `{}` were already refused by the 24-5 CHECK (patched there). The CHECK `(page_lat is null) = (page_lng is null)` was not added: the setter may still store a half pair while the Owner is typing, and the gate (publish and refresh) is the wall. The renderer-escaping half of that item moves to 24.10 (below).
- **24-5: `pin_plan_public` insert audit (read-only, nothing changed).** Plans are inserted by `apps/dashboard/services/plans.ts` (`insertPlan`, no `is_public`), `apps/dashboard/scripts/dev-seed.mjs`, `apps/dashboard/e2e/fixtures/seed.ts`, `scripts/epic18-qa`, `epic19-qa`, `epic20-qa`, `epic23-qa` seeds, `scripts/session-refund-race.sh` and the untracked `scripts/demo-gym/seed.mjs`. None sets `is_public` or a public label, and no plan-duplication code exists, so nothing expects a plan to arrive public. Consequence to know: a seeded demo gym has no public plan until `set_gym_page_content` marks one, so its page fails the gate with `no_public_plan`.
- **24-6: `public_site.page_media` per-page join key.** The view is now a projection of the snapshot (`logo`, `banner`, `gallery` keys) with `page_name_id` as the join key to `public_site.pages`; `gym_id` is not a column. Evidence: `public_site_reader_privileges.test.sql`, `gym_page_publish.test.sql`.
- **24-7: name-active predicate.** One private view `private.gym_page_visible` (published, not unpublished, not taken down, name active and not taken down, gym active) feeds both public views. The redirect lookup is still 24.10.
- **24-7: `gym_pages.page_name_id` ownership.** Composite foreign key `(gym_id, page_name_id)` to `page_names`, backed by a unique index on `page_names (gym_id, id)`; the single-column key was replaced. Publish and refresh write the gym's own `active` name.
- **24-7: a suspended gym with a published page keeps its name past 12 months.** Owner decision 2026-11-08 (option B): suspension keeps the snapshot (the predicate hides it); once the active name passes `reserved_until` for a gym that is not active, the sweep unpublishes the page (reason `name_released`), tells the Owners and releases the name and its redirects. Tests: suspended gym at 11 and 13 months and reactivation after release.
- **24-7: Owner notice when the sweep releases a name.** Done for the new case (a non-active gym with a live page). Still open: the sweep releases the name of an ACTIVE gym whose page is not published, a Super Admin forced rename replaces a name, and there is no 11-month warning.

## Deferred from: build of spec-24-8-publish-gate-snapshot-and-unpublish (2026-11-08)

- **Renderer escaping moves to 24.10.** The snapshot is plain text from tenant columns; the database blocks `<` and `>` and (via the gate) control characters, but entity-encoded markup and other lookalikes are stored as typed. The 24.10 templates must escape every string they print and print none as HTML; add a conformance case with hostile snapshot text.
- **Gate-checklist read function for 24.9.** `private.gym_page_gate_missing` is private and only reachable through `publish_gym_page`, which writes when the gate holds. The "what becomes public" screen and a live checklist need a read-only function (Owner, Supervisor, live support, Super Admin) that returns the missing codes and the would-be snapshot without writing. The shared Zod/SQL fixture from the 24-5 item also stays with 24.9.
- **Normalise CR and LF in the editor (24.9).** The gate rejects any control character except newline and tab, so a carriage return (CRLF from a pasted Windows text) fails the gate with `bad_text`. The editor must store LF only.
- **`<` and `>` in a gym or plan name block publishing (`bad_text`).** Gym names and plan names have no CHECK against them (the 24-5 CHECKs cover page fields only). 24.9 should say which field is at fault; consider a CHECK on `plans.name` and `gyms.name`.
- **Deferred triggers and DDL.** The refresh triggers are deferred constraint triggers, so `ALTER TABLE` on `gyms`, `plans`, `gym_page_media` or `page_names` in a transaction that already changed a watched column fails ("pending trigger events"). Tests call `set constraints all immediate` first. A migration that updates those columns and then alters the table in one transaction must do the same.
- **Lock order on plan edits.** A bare plan update takes the plan row and then, at commit, the gym row (`refresh_gym_page` locks the gym first); `set_gym_page_content` takes the gym row and then plan rows. Two such transactions can deadlock (PostgreSQL aborts one). Rare; not observed.
- **Auto-unpublish is attributed to whoever made the change.** The audit row for a gate-driven unpublish uses `log_audit_event`'s actor (the Owner whose edit broke the gate) with metadata reason `gate`; only a change with no session (the sweep, service role) shows a `system:` label. A reader of the audit log can mistake it for a manual unpublish; the Epic 24 labels pass (24-7 item) should show the reason.
- **`gym_page_published` / `gym_page_unpublished` have no labels in `auditLabels.ts`.** Same Epic 24 labels pass as the `page_name_*` types.
- **Takedown writer (24.11) obligations.** It must set `taken_down_at` on `gym_pages` (the predicate and publish already honour it), be added to the writer allowlist in `gym_page_publish.test.sql`, and, when it sets `page_names.taken_down_at`, the existing page-name trigger already judges the page (it unpublishes with `no_name`). Decide whether a taken-down name should unpublish or only hide. [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]
- **Template names are not validated against a registry.** `publish_gym_page` checks only the name shape; 24.10 owns the registry and should refuse an unknown template at render time and in the publish screen.
- **`gym_pages.schema_version` is never bumped.** The snapshot shape is version 1; the first change to the key list must bump it and the 24.10 reader must branch on it.
- **Concurrency is argued, not tested.** The gym row lock in publish and refresh is exercised in one session only; a two-session publish-versus-edit race test (like `session-refund-race.sh`) was not written. **Closed in review pass 2 (2026-11-08):** `refresh_gym_page` took an unlocked early exit when no live page existed, so an edit that committed while a concurrent publish was still running was not re-judged; it now takes the gym row lock first again, as specced, at the cost of a gym row lock on every watched plan, media and gym change. The lock-first form is still not proven by a two-session test.

## Deferred from: code review of spec-24-8-publish-gate-snapshot-and-unpublish (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-8-publish-gate-snapshot-and-unpublish.md`
  summary: Close before 24.9 ships: the 24.9 editor must normalise CRLF to LF before saving about, services and address text, because the 24.8 gate rejects a carriage return (`bad_text`) while the 24.5 setter stores it as typed.
  evidence: The frozen rule is "control characters other than newline and tab"; a browser textarea posted as a form can carry CRLF, so every multi-line About would fail the gate with a misleading "control characters" message. Add a test that a CRLF input saves and publishes.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-8-publish-gate-snapshot-and-unpublish.md`
  summary: Close before 24.10 ships: the snapshot carries no timezone, so a template cannot label opening hours or show an "open now" state; decide whether 24.10 needs a `timezone` content key.
  evidence: The hours are bare `HH:MM` strings. Adding a key means changing the `gym_pages_content_keys` CHECK, the pinned key-path test and `public_site_reader_privileges.test.sql` together; not required by FR-196 to FR-207.

## Deferred from: UX update 3 (2026-11-08, bmad-ux; owner: languages and currencies are open sets)

- source_spec: `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/EXPERIENCE.md`
  summary: Close before 24.9 ships: build the landing-page editor sections, the language link and the completeness check from one supported-content-languages list (today English and French), not from hard-coded EN/FR pairs, and show the completeness rule in the publish screen.
  evidence: Owner decided 2026-11-08 that EN and FR are the current languages, not a fixed pair, and that a language is offered only when every required language-bound field is filled (today About, 100 characters or more). The UX spines now state this; a hard-coded pair in 24.9 would make a third language a rewrite.
- source_spec: `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/EXPERIENCE.md`
  summary: Before a third content language ships: the content model is `about_en/fr`, `services_en/fr`, `public_label_en/fr` columns and fixed snapshot keys (and the `gym_pages_content_keys` CHECK), so a new language needs a language-keyed model, a `gym_pages.schema_version` bump and a reader that branches on it (24.10 already owns that branch).
  evidence: 0161 columns and the 0164 snapshot builder name the two languages; the 24.10 template contract should read languages from the snapshot's language list, not assume two. Currency is already per plan (`plans.currency`); the page shows it as stored with no conversion, so a new currency needs only formatting and fixtures.
- source_spec: `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/EXPERIENCE.md`
  summary: Future feature, not in Epic 24: automatic currency from the gym's country (the country sets the default currency for new plans, e.g. Cameroon to XAF), instead of choosing the currency by hand.
  evidence: Owner request 2026-11-08. Plan currency is already per plan and the page never converts, so this is a default-setting feature at plan creation plus a country-to-currency table; it needs its own story and a decision on gyms that already have plans in another currency.
- source_spec: `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/EXPERIENCE.md`
  summary: Close before 24.10 ships: the template must render a plan as the plan name exactly as entered plus translated details derived from `plan_type`, `billing_interval` and `duration_days` (per session, monthly, coach included, classes only; per month, per year), from the template's own language dictionary.
  evidence: Owner decision 2026-11-08: names are not translated, details are. The built snapshot carries `type`, `interval` and `duration_days`, so no schema change; its `label_en/fr` keys (name fallback) stay unused.
- source_spec: `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/EXPERIENCE.md`
  summary: Close before 24.10 ships: the built snapshot carries any non-empty `about_xx`/`services_xx` text even when that language is not complete (About under 100 characters), so either the snapshot builder omits an incomplete language or the template and the publish list apply the same completeness rule.
  evidence: UX update 3 (2026-11-08): a language is offered only when every required language-bound field is filled; 0164 `gym_page_snapshot` copies whatever is stored and the gate only needs one language at 100 characters. Decide the owner of the rule (SQL or renderer) and test a half-filled French About on a live page.

## Deferred from: code review of spec-24-8-publish-gate-snapshot-and-unpublish, pass 2 (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-8-publish-gate-snapshot-and-unpublish.md`
  summary: Close before 24.11 ships (acceptance criterion): `private.refresh_gym_page` must skip the gate-failure reason write and the Owner notice for a page whose `taken_down_at` is set, so a takedown is never rewritten as "fix and publish again" (publish refuses `taken_down`).
  evidence: review pass 2 (edge-case hunter); `refresh_gym_page` (0164) never reads `taken_down_at`; unreachable today because no takedown writer exists.
  closed: [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-8-publish-gate-snapshot-and-unpublish.md`
  summary: Close before 24.11 ships (acceptance criterion): `page_names_sweep` must not release the name of an active gym whose page is taken down while the `gym_pages` row stays published; either unpublish with `name_released` too or exclude taken-down pages from the sweep.
  evidence: review pass 2 (edge-case hunter); the sweep unpublishes only when `g.status <> 'active'`, and `page_name_has_published_page` treats a taken-down page as not published, so such a name can reach `reserved_until` and be released. Unreachable until `taken_down_at` is written.
  closed: [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-8-publish-gate-snapshot-and-unpublish.md`
  summary: Close before 24.11 ships (acceptance criterion): the rollback of 0164 (`delete from public.gym_pages`) also deletes `taken_down_at`; once takedowns exist, the rollback must preserve takedown rows or abort when any exist.
  evidence: review pass 2 (blind hunter); `publish_gym_page` refuses `taken_down` only while the row exists, so a rollback and re-apply would let a taken-down gym publish again.
  closed: [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-8-publish-gate-snapshot-and-unpublish.md`
  summary: When stories 24.9 and 24.10 are created, copy every "Close before 24.9" and "Close before 24.10" line in this file into their acceptance criteria in epics.md (CRLF normalisation, renderer escaping with a hostile-text case, timezone key, gate-checklist read function, shared Zod/SQL fixture, language completeness rule).
  evidence: review pass 2 (blind hunter); Epic 22 retro 67: a deferral that names a later story is an acceptance criterion of that story. Today they live only here.

## Closed by build of spec-24-9 (2026-11-08)

- The shared Zod/SQL fixture (emoji length, lat/lng rounding) exists and runs on both sides: `packages/types/src/fixtures/pageContentCases.json`; Zod now counts code points. The `90.0000004` difference is deliberate and written in the fixture.
- The gate-checklist read function exists: `get_gym_page_status` (0165) returns the missing codes, the bad-text fields and the would-be snapshot.
- CRLF is normalised to LF (and control characters removed) in the editor before the save; the field shows the cleaned text.
- `permission denied` and `claim_page_name: gym ... is not active` are mapped to typed name errors in `services/landing-page.ts`, with one test per code against the real message.
- `pageMedia.errors.*` and `pageEditor.*` have a key-parity test in both locales (`lib/landingPage.test.ts`).
- A `<` or `>` in a gym or plan name now names the field (banner, publish list, `bad_text_fields`); the CHECK on `gyms.name` and `plans.name` is still not added.
- An upload rate bound is decided and built: 30 uploads per gym per rolling 24 hours (0165).
- The editor, the language tabs, the completeness line and the publish rows are built from one content-language list (`PAGE_CONTENT_LANGUAGES`, `private.gym_page_languages()`); the snapshot omits an incomplete language's text (owner decision 1).
- The 24.8 line "the built snapshot carries any non-empty about_xx/services_xx text even when that language is not complete" is closed by the same 0165 change.

## Deferred from: build of spec-24-9-landing-page-editor-and-publish-screen (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: Close before 24.11 ships (acceptance criterion): the Owner is told when a Super Admin claim or forced rename replaces the page name (old links die at once, SA-17) and when the sweep releases an idle name after 12 months. Notice copy EN and FR is in `EXPERIENCE.md` AD-28 ("Owner notices for names"); the optional 11-month warning needs a change in the sweep. Moved here from 24.9 (owner, 2026-11-08); the sweep already writes the `name_released` unpublish notice (0164), but not a page-name notice.
  evidence: Only `decide_held_page_name` and `notify_page_unpublished` write notices today.
  closed: [Closed in 24.11, see "Closed by build of spec-24-11" at the end; only the optional 11-month warning is re-deferred, see "Deferred from: build of spec-24-11".]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: Dropped: "Describe this image" (alt text) for gallery images. The media table and the snapshot have no field for it, and adding one changes the pinned key list. If wanted, it needs a column, a snapshot key, the content CHECK, the privileges test and the 24.10 renderer together.
  evidence: EXPERIENCE.md AD-27 Images line; owner not asked again.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: Close before 24.11 ships (acceptance criterion): the taken-down banner has no reason label and no Appeal button because `gym_pages` has no takedown reason column and no writer; 24.11 adds the reason code, the label copy (EXPERIENCE.md AD-27 table) and the Appeal modal (Owner only, 500 characters). Until then `taken_down` shows the generic banner and no publish control.
  evidence: `get_gym_page_status` reports `taken_down` from `gym_pages.taken_down_at` or any `page_names.taken_down_at`; nothing else.
  closed: [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: A live page's stored snapshot still holds an incomplete language's text until its next refresh or republish (the 0165 builder omits it only when it runs). Nothing is published in production yet. Before the first production deploy, check `select count(*) from gym_pages where published_at is not null` is 0, or re-run `private.refresh_gym_page` for each live page.
  evidence: 0165 changes the builder only.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: Not covered by an automated test: the browser flows (fill, upload, claim, publish, unpublish, auto-unpublish banner, EN and FR, as Owner, Supervisor and assigned support), real image upload on a preview deploy (sharp on Vercel, the 5 MB Server Action limit), and the Playwright E2E stage (not run in this build). `scripts/support-assignments-race.test.sh` failed once in the full `ci-local` run (timing assertions on lock waits) and passed on two re-runs; unrelated to this change.
  evidence: owner QA item in the spec ("Manual checks (owner)").
- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: The status banner for `offline_gate` lists only the recorded reasons that still hold; the audit log labels for `gym_page_published` / `gym_page_unpublished` / `gym_page_content_changed` (`auditLabels.ts`) are still missing. Same Epic 24 labels pass as the `page_name_*` types.
  evidence: carried from the 24.8 list; no audit UI change in 24.9.

## Deferred from: code review of spec-24-9-landing-page-editor-and-publish-screen (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: Close before 24.11 ships (acceptance criterion): the 24.11 media purge must not lower the 30-uploads-per-24-hours count in `register_page_media`; either keep a tombstone row or count from an append-only source (the `gym_page_media_registered` audit rows).
  evidence: review pass 1 (edge-case hunter); 0165 counts `gym_page_media` rows created in the last 24 hours, deleted rows included, so a hard delete of recent rows resets the cap. Unreachable until 24.11 hard-deletes rows.
  closed: [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]

## Deferred from: code review of spec-24-9-landing-page-editor-and-publish-screen, pass 2 (2026-11-08)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: Close before a third content language is added (acceptance criterion of that story): `GYM_COLUMNS`, `toContent`, `CLEANED_CONTENT_KEYS`, the strict snapshot schema (`about_xx`, `services_xx`, `label_xx`), `private.gym_page_gate_missing` (about_short), the `bad_text` concatenation and the refresh trigger column lists (0164) still name the EN/FR pair; the 100-character threshold is a literal in 0164 and 0165. Add a pgTAP check that iterates `private.gym_page_languages()` against the gate, `bad_text` and the triggers.
  evidence: review pass 2 (blind, auditor, verification-gap); the owner kept the gate and the snapshot key list untouched on purpose, so the "third language" matrix row holds for tabs, completeness and publish rows only.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: Refresh `epic-24-context.md` before 24.10 starts: line 60 still says gallery "up to 10" and an optional "Describe this image" (shipped: 12, no alt text); line 47 lists the 24.9 open items as open.
  evidence: review pass 2 (blind); the fix edits an agent-context file.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-9-landing-page-editor-and-publish-screen.md`
  summary: Unverified (medium if true): `getLandingPageData` reads `gyms` page columns and `plans` with plain table selects after the admission RPC; an assigned-support caller may get no row from RLS and see `load_failed`. Settled by the owner's browser pass as assigned support; if it fails, read both through the status function or a new read RPC.
  evidence: review pass 2 (blind); no pgTAP or vitest case covers a support read of those tables.

## Closed by build of spec-24-10 (2026-11-09)

- Template names are validated against a registry: `@gymos/page-templates` registers Classic only, an unregistered `template` renders the uniform not-found, and a cross-package test fails when `PAGE_TEMPLATES` in the dashboard names a template the registry does not have. (The publish screen still checks only the name shape server-side; it offers only registered names.)
- `gym_pages.schema_version`: the reader accepts exactly version 1 and fails closed otherwise. The version stays 1 in 0166 (nothing is in production); the first key change after release must ship version 2 plus a migration of stored snapshots.
- Renderer escaping with hostile text: every gym string is a React text node, `dangerouslySetInnerHTML` is a lint error in both packages, and the conformance suite renders entity-encoded and literal hostile markup in every language and asserts that no element is created.
- Timezone key: decided NO. Hours are bare text, there is no "open now" and no `timezone` content key (decisions.md, 24.10).
- Plans render as the name exactly as entered plus details from the template dictionary (type, interval, duration); pay-per-session shows no interval chip (its interval is always "monthly" by CHECK and would read as "billed monthly").
- The redirect lookup is wired: `public_site.page_redirects` (0166) feeds a one-hop 301 that exists only while the current page is visible.
- The language rule is built from `PAGE_CONTENT_LANGUAGES`: complete languages from the snapshot, Accept-Language then `default_language` then list order, `/{code}`, hreflang only for two or more complete languages, block fallback with its own `lang`.
- `net._http_response` on production remains an owner release gate (below), no longer a landing-code item.

## Deferred from: build of spec-24-10-public-page-route-and-launch-template (2026-11-09)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: Seed templates A (dark) and B (light) are not built (owner decision 2026-11-09: Classic only). Library growth: each is one added module under `packages/page-templates/src/templates`, one registry entry, its chrome dictionaries and a pass of the conformance suite (the suite and the known-bad fixtures are generic).
  evidence: mocks stay in `_bmad-output/planning-artifacts/ux-designs/ux-gym_os-2026-07-04/mockups/template-seed-{a-dark,b-light}.html`.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: Release gate (owner): before release set `PUBLIC_SITE_ROOT_DOMAIN`, `PUBLIC_SITE_MEDIA_ORIGIN` (the storage origin) and `PUBLIC_SITE_READER_{HOST,PORT,DATABASE,USER,PASSWORD}` in the landing Vercel project, size `public_site_reader` CONNECTION LIMIT as instances plus one, and verify and revoke `net._http_response` access for the reader on production.
  evidence: no production change in 24.10; the code answers the uniform not-found when the media origin is unset and gym hosting is off when the root domain is unset in production.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: Preview deploy checks (owner, not a CI gate): the CDN honours `Vary: Accept-Language` on `/` (Next adds its own `Vary: rsc, next-router-state-tree, ...` to the same response); a real HTTPS request on a wildcard host works; the `Cache-Control` of the page is kept as written. If `Vary` is not honoured the fallback is in the spec's Design Notes.
  evidence: observed locally against `next start`: our `Vary: Accept-Language` and Next's `Vary` are two header lines on the same response.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: [CLOSED 2026-11-11 by the Epic 24 retro closure: the reader now verifies the pooler certificate against the pinned Supabase Root 2021 CA, `apps/landing/lib/gym-site/supabaseCa.ts`, expires 2031-04-26, listed in `docs/runbooks/secret-rotation.md`.] The reader's TLS is encrypted but the pooler's certificate is not verified (`rejectUnauthorized: false`, the Supabase CA is not in Node's store). Pin the CA (a variable or a bundled file) before the first real gym is published.
  evidence: `apps/landing/lib/gym-site/db.ts`.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: Not built here (24.11): `/robots.txt`, `/sitemap.xml` and `/report` answer the uniform not-found; the "Report this page" link in the footer already points at `/report` and the epic releases together. No takedown writer, purge or sitemap in this story.
  evidence: spec Boundaries, "Never".
  closed: [Closed in 24.11, see "Closed by build of spec-24-11" at the end.]
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: Not built (Epic 25): JSON-LD (`HealthClub`), canonical links, directory. The pipeline has no JSON-LD block and emits no canonical.
  evidence: AD-51.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: The editor shows no thumbnail preview of the template, and there is still no alt-text field for gallery images (the page prints "Photo N of M").
  evidence: spec Boundaries, "Never".
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: Layout decisions that differ from the UX text and need the owner's eye on a real phone: the three contact tiles sit in ONE row at every width (DESIGN.md says stacked full width under 641 px; stacked tiles pushed the contact actions out of the first screen at 360 x 640 for a 60-character gym name); the language link is a plain underlined text link (the Classic table says "pill", the general rule says never a pill); the mobile banner is 2:1.
  evidence: `packages/page-templates/src/templates/classic/styles.ts`; the conformance layout stage proves the first-screen rule at 360 x 640, 768 x 1024 and 1366 x 768.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: Fonts: Barlow 700 and 800 are Latin subsets (Basic Latin, Latin-1, a few punctuation and currency glyphs) converted from `@expo-google-fonts/barlow` with fonttools; a gym name with characters outside that subset falls back to the system font for those glyphs. Regenerate with `pyftsubset` from the same TTFs to widen the subset.
  evidence: `apps/landing/public/fonts/` (OFL.txt beside them).
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: The landing app has no `.env.example`; the `PUBLIC_SITE_*` names are in `turbo.json` and documented in `apps/landing/README.md`. A page whose gym name is longer than about 60 characters may push the contact tiles below the first screen on a 360 x 640 phone (the suite proves 60).
  evidence: conformance fixture `long-name-and-about`.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: `private.gym_page_snapshot` writes `default_language` as the first language when the gym's own value is not in the language list; the Settings schema already allows only en and fr, so this only matters for a hand-edited row.
  evidence: 0166.

## Deferred from: code review of spec-24-10-public-page-route-and-launch-template, pass 1 (2026-11-09)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-10-public-page-route-and-launch-template.md`
  summary: Owner decision for the frozen spec: a transient database, render or config error answers the same cached 404 (`s-maxage=30`) as a missing page, so a live gym can look unpublished for up to 30 s per edge during a blip.
  evidence: review pass 1 (blind, edge-case); the frozen spec orders this response. A `503` with `no-store` for operational errors would need the frozen block changed.

## Closed by build of spec-24-11 (2026-11-09)

Migration `0167_page_takedown_reports_media_purge.sql` (provisional number). Each line says what closed an earlier item and where the evidence is.

- **24-6: deleted and replaced derivatives stay fetchable, originals keep their metadata.** The `page-media-purge` edge function (pg_cron every 5 minutes) deletes the derivative of a deleted image or of an offline page's image and the original of a deleted image through the Storage API. Evidence: `page_takedown.test.sql` section G, `supabase/functions/page-media-purge/purge.test.ts`. Needs the owner's deploy (edge function, Vault secrets) to run for real.
- **24-6: gym deletion orphans page media objects; a failed removal leaves no durable record.** The orphan sweep (objects with no row, older than an hour) removes both objects of a deleted gym, a bounded page per run; every run writes one `job_runs` row, and a row is marked purged only after a confirmed delete, so a failed or killed run is simply listed again on the next tick. Evidence: `page_takedown.test.sql` (gym deletion case), `purge.test.ts`.
- **24-6: no bound on deleted rows.** The upload rate was bounded in 24.9 (30 per gym per 24 hours). The purge never deletes a row (they are the tombstones that keep that count), so rows still accumulate by at most 30 per gym per day. Re-deferred: prune tombstones older than 24 hours with objects purged, only if the table grows (nothing reads them but the count and the status read of live rows).
- **24-8: takedown writer obligations.** `take_down_gym_page` sets the page flag, the reason and the name flags; the writer allowlists in `gym_page_publish.test.sql` and `page_names.test.sql` gain it and `lift_gym_page_takedown` deliberately. Decision: a takedown HIDES and does not unpublish (docs/decisions.md 24.11).
- **24-8 review pass 2: refresh skips a taken-down page.** `refresh_gym_page` returns before the gate for a page whose `taken_down_at` is set (no reason write, no "fix it" notice). Evidence: `page_takedown.test.sql` section D (with a known-bad run).
- **24-8 review pass 2: the sweep and the idle clock never release or age the name of a taken-down page.** Both read `private.gym_page_taken_down`. Evidence: section D (with known-bad runs, including the shared helper).
- **24-8 review pass 2: rollback of 0164 deleted takedowns.** `rollback-0164` aborts when any `gym_pages` row is taken down (only the page row is judged: a lift leaves old-name redirect rows flagged). Evidence: run by hand against a row with `taken_down_at` set (the guard raises before the delete).
- **24-9: taken-down banner without reason or Appeal.** The banner shows the reason label and the Owner's Appeal modal (500 characters); the sent, upheld and non-Owner states are tested (`StatusBanner.test.tsx`, `LandingPageEditor.test.tsx`, whose old no-Appeal assertion was changed on purpose).
- **24-9 review: the purge must not lower the 30-uploads count.** Rows are never deleted; `page_takedown.test.sql` asserts no function deletes a Storage object or a media row and that the 24-hour count of a purged gym is unchanged.
- **24-9 / 24-7: Owner notices for names.** (a) A Super Admin claim that replaces the page name tells the Owner (`page_name_replaced`, EN and FR); (b) the sweep tells the Owner when it releases an idle active name and the page was not live (`page_name_released`; no second notice when `notify_page_unpublished` already told them). Evidence: `page_takedown.test.sql` section H. The 11-month warning is re-deferred (owner).
- **24-11 review: a rename during a takedown.** `claim_page_name` refuses an Owner with `page_taken_down` while the page is taken down; known-bad run in section D.
- **24-10: `/robots.txt`, `/sitemap.xml` and `/report`.** Built in apps/landing and packages/page-templates; every hidden-page case is the byte-identical uniform not-found (`report.test.ts`, `gymSite.test.ts`, `wiring.test.ts`).

## Deferred from: build of spec-24-11-takedown-reports-sitemap-and-media-purge (2026-11-09)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: Re-deferred (owner decision 2026-11-09): the optional 11-month warning before the sweep releases an idle name (EXPERIENCE.md AD-28). It needs a second pass in the sweep and a "warned" mark per name.
  evidence: AD-28 marks it "recommended; not built".
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: Re-deferred (not in the frozen spec): the Super Admin word-list screen (SA-22) and the "Force rename" action of SA-17. Both have database functions; neither has a screen.
  evidence: spec Boundaries list `/pages` tabs Held names, Reports, Appeals only.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: After an unpublish or a takedown the editor's thumbnails of the page's images 404 within 5 minutes (the derivatives are purged) until the page is republished, which rebuilds them. The editor could show a placeholder instead of a broken image.
  evidence: `ImagesSection.tsx` renders the public derivative URL.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: Not built: a count dot on Pages with the 3-business-day and 1-business-day clocks (the tabs show counts), a notice to Super Admins when a report or an appeal arrives (an overdue report is only visible on the Reports tab), a retention rule for report text (a visitor's message can contain personal data; `private.page_reports` is kept until the gym is deleted) and the audit-label pass for the new action types (`gym_page_taken_down`, `gym_page_takedown_lifted`, `gym_page_appeal_submitted`, `gym_page_appeal_decided`, `page_report_closed`).
  evidence: spec Boundaries; `auditLabels.ts` has none of them.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: Owner checks, not CI gates: the report form on a phone; `/sitemap.xml` and `/robots.txt` over real HTTPS; the edge function deploy with its Vault secrets and a real purge run clearing an unpublished page's image; `x-real-ip` / `x-forwarded-for` carrying the visitor's address on Vercel (the rate limit shares one bucket if neither is set); the report page at 360 px (the Chromium layout stage covers templates, not this page).
  evidence: spec Verification, Manual checks.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: The Super Admin `page-names` action returns the message key `common.invalidInput` for a malformed request, but no such key exists in the Super Admin locales (a pre-existing slip from 24.7; the new `pages` actions use their own key). Add the key or switch that action to `pageNames.errors.generic`.
  evidence: `apps/super-admin/app/(admin)/page-names/actions.ts`.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: Flagged redirect rows of a lifted takedown stay in the `redirect` state (flagged, not served) until their 12 months end, so the old names stay reserved to the gym for that time. Intended (FR-203: redirects drop and stay dropped), noted so nobody is surprised by a "taken" old name.
  evidence: `lift_gym_page_takedown` clears only the active, held and reserved rows.

## Deferred from: review of spec-24-11-takedown-reports-sitemap-and-media-purge (2026-11-09)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  closed: [Closed by code review of 24-11 (2026-11-09, chunk a): confirmed against EXPERIENCE.md SA-17 and refused for the Super Admin too; known-bad run in `page_takedown.test.sql` section D.]
  summary: Unverified (medium if true): a Super Admin forced `claim_page_name` on a taken-down gym lets `page_name_promote(forced)` release the flagged old name, against "a taken-down name is never released" (AD-45); the new name is unflagged. The owner's rename rule (refuse) covers the Owner path only.
  evidence: `claim_page_name` in 0167 refuses only `not v_is_super_admin and gym_page_taken_down`; settles when the owner says whether a Super Admin forced rename may free a taken-down name (then refuse it too, or keep the flagged row reserved).
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: Unverified (medium if true): candidates and orphans are listed oldest first with no back-off, so about 100 rows (or 50 orphans) whose Storage delete keeps failing would pin the head and starve later purges; the orphan listing also scans `storage.objects` with `NOT EXISTS` every 5 minutes.
  evidence: review pass 1 and 2; needs a key Storage persistently rejects, and a query plan on a production-size bucket. Add an attempts/last_failed_at order or skip-this-run set if it ever shows.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: Thumbnails of an offline page (unpublished or taken down) 404 in the Owner's editor within about 5 minutes of going offline, and new uploads on an offline page are purged until republish; the status media rows carry no purged flag.
  evidence: review pass 1 and 2; the frozen purge rule; `ImagesSection.tsx` renders every media row. Show a placeholder when the page is offline, or decide a different rule for images the Owner is still editing.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: Residual purge windows kept by owner decision: the delete-to-mark gap of one run (a republish inside it leaves a missing image until re-upload), two failed `page_media_rederive_done` calls after a successful publish (stale marks delay a later purge), and an ambiguous publish error followed by `discard()`.
  evidence: review pass 2 edge findings, rejected as low; recorded in docs/decisions.md 24.11. Settle by making `page_media_derivative_due` compare `purged_at` with the page's `published_at` if any ever shows in production.

## Deferred from: code review of spec-24-11-takedown-reports-sitemap-and-media-purge (2026-11-09, chunk a: SQL core)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: The `page_media_purge_tick` does nothing and records nothing when a Vault secret is missing and never reads the `net.http_post` response; an edge function that is down or answers 401/5xx leaves no `job_runs` row and no alert, so the purge can stop unnoticed. Add a heartbeat check (no `page_media_purge` `job_runs` row for N minutes) or a failure row from the tick.
  evidence: `supabase/migrations/0167_page_takedown_reports_media_purge.sql:1441-1463`; deferred because it is a new monitoring feature; the owner's function deploy and real purge run (Owner checks) will show it.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: The `page_name_replaced` Owner notice has no "Reason: …" line (AD-28 `[ASSUMPTION]`); `claim_page_name` has no reason parameter. Add it together with the Super Admin "Force rename" action.
  evidence: `0167:554-563`; Force rename is already re-deferred (no screen).
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: `rollback-0164` and `rollback-0167` (and their guards) are verified only by a manual rolled-back rehearsal; no script applies them.
  evidence: `scripts/rollback-rehearsal*.sh` cover other epics only; same as every earlier epic's rollbacks.

## Deferred from: code review of spec-24-11-takedown-reports-sitemap-and-media-purge (2026-11-09, chunk c: Super Admin and dashboard)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: The Super Admin report and appeal rows lack the detail EXPERIENCE.md SA-17 and SA-18 list: the page as currently published, the gym's other names, the takedown's actor and the page as it was when taken down. The Reports expand shows each report's reason, time and text; the Appeals row shows reason, note, appeal text and decision.
  evidence: `ReportsPanel.tsx`, `AppealsPanel.tsx`; `PageReportRow` and `AppealDbRow` carry neither field. Not in the frozen spec's Boundaries.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-11-takedown-reports-sitemap-and-media-purge.md`
  summary: No count dot on the Pages sidebar item (EXPERIENCE.md: reports older than 3 business days plus held names older than 1 business day). The tabs show counts; the sidebar link does not.
  evidence: `apps/super-admin/app/(admin)/layout.tsx` only points the link at `/pages`. Joins the already-deferred Super Admin notice of new and overdue reports and appeals.

## Closed by build of spec-24-12 (2026-11-09)

Lab, local results only (one machine runs the server, the database, the load and the probes). Each line says what closed an earlier item and where the evidence is; `docs/decisions.md` 24.12 holds the numbers.

- **24-10 review pass 1: the reader pool is one connection per instance.** Settled by `scripts/landing-gate/load.mjs`: 8179 requests at 2, 8, 24 and 64 concurrent clients against one landing instance: 0 errors, 0 real pages answered with the cached not-found, peak role connections 1 of a limit of 20 (read from `pg_roles`). Pool max 1 holds; throughput is about 150 requests per second per instance and latency queues behind the one connection (p95 612 ms at 64 clients, local). No pool or `CONNECTION LIMIT` change. This is local lab evidence only; the same run against the real pooler stays OPEN (last item of this section).
- **24-10 review pass 1: two serial reads per unknown label.** Measured in the same run: unknown label median 133 ms and p95 524 ms against 67 ms and 289 ms for a real page; the scan did not move the core probes (Overview load median +14%, check-in -23%, both far inside the budgets). Accepted for launch; a combined query or a platform rule stays an option if staging shows otherwise. The unverified part that remains is the real pooler under the same scan (staging checklist).
- **24-10 review pass 2: no `next build` of `@gymos/landing` in CI.** The E2E stage (`ci-local.sh`, `ci.yml` e2e job) now builds and starts `apps/landing` as the second Playwright webServer, so a build that breaks on the lazy `react-dom/server` import or on `transpilePackages` fails the stage. Evidence: `apps/dashboard/playwright.config.ts`, `landing-page-gate.spec.ts` (a wrong reader password fails it; shown).
- **24-11: no check that the media purge job runs.** `scripts/landing-gate/purge-staleness.sql` fails when no successful `page_media_purge` `job_runs` row finished in the last 15 minutes (shown failing on the local database, which has none; shown passing with a fixture row, rolled back). It is a staging checklist step, because the job only exists once the edge function and the Vault secrets are deployed; no deployed-stack evidence exists yet (last item of this section).

## Deferred from: build of spec-24-12-landing-page-gate-isolation-headers-speed-baseline (2026-11-09)

- source_spec: `_bmad-output/implementation-artifacts/spec-24-12-landing-page-gate-isolation-headers-speed-baseline.md`
  summary: Supabase's default privileges give `anon` (and `authenticated`) TRUNCATE, REFERENCES and TRIGGER on every `public` table, and migrations never revoked them. PostgREST cannot issue them, so it is not an API exposure, but the spec's "zero table privileges for anon" cannot be asserted as written. `public_site_anon_isolation.test.sql` pins the residue (any OTHER privilege fails the test) and asserts nothing at all on `public_site` and `private`.
  evidence: the same query on the hosted project is the owner's staging/production step (decisions.md 24.12 checklist). A migration revoking the three from `anon` on all `public` tables, with a default-privilege change, would close it; not done here (a migration, and it touches every table).
- source_spec: `_bmad-output/implementation-artifacts/spec-24-12-landing-page-gate-isolation-headers-speed-baseline.md`
  summary: The local lab LCP of the Classic launch page is about 3.5 s p75 (3520 ms), over the 3 s [ASSUMPTION] target. The banner finishes at about 3.4 s because the first three gallery images (loading="lazy", but inside Chromium's lazy-load distance at 360x640) download at the same time and share the 1.6 Mbps link.
  evidence: resource timings in decisions.md 24.12. Candidates, none built (template and conformance changes are not this story): a smaller gallery derivative, a lower fetch priority for the gallery, fewer gallery images in the first screenful. Staging must confirm before the target is judged.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-12-landing-page-gate-isolation-headers-speed-baseline.md`
  summary: OPEN: the label scan and the pool behaviour on the REAL pooler, and the purge-job staleness on the deployed stack, have not been run. The "Closed by build of spec-24-12" entries above are local lab evidence only (one machine, no pooler, no deployed edge function) and are not that evidence.
  evidence: the OPEN rows 8 (load on the real pooler) and 9 (purge job staleness) of the checklist in `docs/decisions.md` 24.12; closes when the owner runs `load.mjs` and `purge-staleness.sql` on staging and signs.
- source_spec: `_bmad-output/implementation-artifacts/spec-24-12-landing-page-gate-isolation-headers-speed-baseline.md`
  summary: `scripts/landing-gate` probes the Overview page load and the check-in RPC only; there is no probe of the other core paths (payments, class booking) while a scan runs, and the load check has never run against the real pooler or Vercel.
  evidence: scope of the story's Boundaries; the staging run is the owner's.

- source_spec: `_bmad-output/implementation-artifacts/spec-24-12-landing-page-gate-isolation-headers-speed-baseline.md`
  summary: Real-HTTP header checks for /sitemap.xml, /robots.txt and /report (content type, cache rules, AD-44 set) are not in the landing gate kit.
  evidence: check-http and the E2E spec exercise only `/`; the 24.11 handler unit tests pin these headers on the Response object, not on what `next start` emits. Review of 24-12 (low).
- source_spec: `_bmad-output/implementation-artifacts/spec-24-12-landing-page-gate-isolation-headers-speed-baseline.md`
  summary: The hosted-database anon enumeration may list platform schemas beyond the exclusion list (pgsodium, pgmq, _supabase ...); derive the list per environment when staging step 7 runs.
  evidence: public_site_anon_isolation.test.sql skips a fixed local list; the hosted run is an OPEN checklist row in decisions.md. Review of 24-12 (low).
- source_spec: `_bmad-output/implementation-artifacts/spec-24-12-landing-page-gate-isolation-headers-speed-baseline.md`
  summary: gym_page_publish.negative.test.sql asserts that no page audit rows exist database-wide, so any E2E run on a shared local database breaks the next `supabase test db`; scope that assertion to its own rows.
  evidence: ci-local.sh works around it by deleting orphaned rows around the pgtap stage. Pre-existing test, found in review of 24-12 (low).

## Deferred from: code review of spec-24-12-landing-page-gate-isolation-headers-speed-baseline (2026-11-09)

- The OVER-3 s LCP (p75 3520 ms, lab, local) may be an artifact of `scripts/landing-gate/lib/media-stub.mjs`, which serves one 1600x900 image (~147 KB) for every key except the logo, including the three gallery images; real derivative sizes were not checked. Medium, unverified. Settled by the owner's staging LCP run, and by sizing the stub's gallery images like the real derivatives.
- "Pool of one holds" (peak 1 of 20 role connections) is true by construction for one local landing instance. It does not exercise many Vercel instances against `CONNECTION LIMIT 20`, the 2 s checkout timeout under overlap, or the transient-error cached 404, and only p95 is reported. Medium, unverified. Settled by the staging load run; the decisions.md closing text should name what the local run cannot show.
- No real-HTTP check sends spoofed `x-tenant-name` / `x-tenant-path` headers to the apex or to `/gym-site`; only `gymSite.test.ts` and `wiring.test.ts` cover it. Medium, unverified. Settled by adding the request to `scripts/landing-gate/check-http.mjs` and running it against a real `next start`.

- **A draft template choice that survives a reload.** For a page that is not live the choice lives in the editor session and the `?template=` handoff. A real draft needs a `gyms.page_template` column (or a content key), `set_gym_page_content` and the draft-change trigger to carry it, `publish_gym_page` to read it, the shared fixture and pgTAP updates, and a migration to production. Not done: too large to add to epic 24 at the merge.
- **Thumbnails from the gym's own content.** The picker draws wireframes. A real preview needs the dashboard to render the template module over the unpublished content (AD-48), with the page's CSP and media origin handled in an iframe.
- **Per-template speed numbers.** [Volt on production measured 2026-11-11, p75 1,164 ms; Classic locally p75 3,488 ms; Classic on production and load still open.] The 24.12 LCP/load table covers the old Classic only. Run `scripts/landing-gate/run-local.sh lcp` against Classic and Volt before the gate is signed.

- source_spec: `_bmad-output/implementation-artifacts/spec-25-1-country-and-city-controlled-lists-gym-city-selection.md`
  summary: Before applying the 25.1 migration to production, run a rolled-back proof of its backfill and live-page re-judge on pre-0169 data and list every live page that will unpublish for want of a mapped city.
  evidence: The backfill and `do $refresh$` loop in the migration are never executed by pgTAP (it tests a pasted copy on an empty DB). Live pages with unmapped or free-text cities unpublish at deploy; the owner should hand-map first.
- source_spec: `_bmad-output/implementation-artifacts/spec-25-1-country-and-city-controlled-lists-gym-city-selection.md`
  summary: Settings country picker offers AC, TA and XK, which are not in the seeded `countries` table, so such a gym can never get a city.
  evidence: `libphonenumber-js` getCountries() includes them, the ISO seed from Intl.DisplayNames does not; set_gym_location answers unknown_country. Cameroon pilot unaffected.
- source_spec: `_bmad-output/implementation-artifacts/spec-25-1-country-and-city-controlled-lists-gym-city-selection.md`
  summary: An Owner changing country in Settings clears the gym's city and unpublishes its page with no warning before the save.
  evidence: Trigger `gyms_z_clear_city_on_country_change` (by the approved intent); `predictedBreaks` no longer models `no_city`, and Settings has no live-page warning.
- source_spec: `_bmad-output/implementation-artifacts/spec-25-1-country-and-city-controlled-lists-gym-city-selection.md`
  summary: RESOLVED 2026-11-12 by 25-3 (migration 0171 corrects 22 names, pinned by supabase/tests/directory_country_names.test.sql). Close before story 25.3: review the seeded country names (Intl.DisplayNames short forms such as "Congo - Kinshasa", "Antigua & Barbuda", "St. Barthélemy") before they become public directory headings.
  evidence: `countries.name_en/name_fr` come straight from ICU; no UI edits them. Added to the 25.3 acceptance criteria in epics.md.
- source_spec: `_bmad-output/implementation-artifacts/spec-25-1-country-and-city-controlled-lists-gym-city-selection.md`
  summary: The Super Admin /cities read (select with `city_aliases` and `gyms(count)` embeds) is tested only against a mock that ignores the select string.
  evidence: apps/super-admin has no e2e; a mistyped embed would show LoadError. Covered by the owner's browser QA of /cities.

## Deferred from: code review of spec-25-1-country-and-city-controlled-lists-gym-city-selection (2026-11-12)

- source_spec: `_bmad-output/implementation-artifacts/spec-25-1-country-and-city-controlled-lists-gym-city-selection.md`
  summary: RESOLVED 2026-11-12 (both documents corrected on epic/25). Close before the 25-2 spec is written: `epic-25-context.md` (line 31) and the Story 25.1 acceptance criteria in `epics.md` (line 3857) still describe `cities.aliases text[]` and `numeric(8,5)`; the shipped schema has a `city_aliases` table and `numeric(9,6)`.
  evidence: Migration 0169 and the spec ("AD-49 wins over the epic's text[]"). 25-2 builds the directory views from these documents, so a story written from the old text will target a column that does not exist. Fix is to edit the two documents, not the code.

- source_spec: `_bmad-output/implementation-artifacts/spec-25-2-directory-views-and-listing-correctness.md`
  summary: RESOLVED 2026-11-12 by 25-3 (the country page and the top-page cards count the directory_city rows, S; noindex while S differs from the country view). Close before 25-3 is done (acceptance criterion for 25.3): the country page's displayed count and its `indexable` must come from the same rows it lists (the `directory_city`/`directory_gym` rows), not from `directory_country.published_count` alone.
  evidence: `directory_country` counts by the snapshot's country while the city and gym views join the live `gyms.city_id`, so inside the AD-46 refresh window a country can show a count with no listed gym, and can read `indexable` true while none of its cities is (the Ghana and Kenya cases in `supabase/tests/directory_views.test.sql`). Review of 25-2, 2026-11-12.
- source_spec: `_bmad-output/implementation-artifacts/spec-25-2-directory-views-and-listing-correctness.md`
  summary: Before the production apply of 0170, rehearse `scripts/rollback-0170-directory-views.sql` (and 0169) in a rolled-back transaction and compare the restored `pages`, `page_media` and `page_redirects` definitions, reloptions and grants with the pre-0170 state; extend or retire `scripts/rollback-rehearsal-epic24.sh`.
  evidence: The rollback was proven only by one manual local run; the script holds hand-copied 0164/0166 view text; `rollback-rehearsal-epic24.sh` runs 0168..0160 and its `drop view private.gym_page_visible` step cannot succeed while the 0170 directory views (and 0169 objects) depend on it, so it needs 0170 and 0169 rolled back first. Review of 25-2, 2026-11-12.

- source_spec: `_bmad-output/implementation-artifacts/spec-25-3-directory-pages-country-city-category-filter.md`
  summary: CLOSED 2026-11-13 by 25-7 (inline SVG from Natural Earth 110 m, generator and committed module, local projection proven equal to d3, dots, CSS-only labels, caption; docs/decisions.md 25.7). Was: Africa map on the top directory page: CARRIED by story 25.7 (epics.md, sprint-status 25-7; decided in the 25-3 re-review, 2026-11-12). build-time inline SVG from Natural Earth 110 m (generator script, committed generated module, local Natural Earth projection proven equal to d3, one dot per city with coordinates, CSS-only labels, halo under prefers-reduced-motion, caption, `aria-hidden` with `tabindex=-1` links), exactly as in the 25.3 epic criteria and DESIGN.md "Africa map".
  evidence: Split from 25.3 at the size gate (2026-11-12): independently mergeable, adds devDependencies and a generator, and is the largest risk in the story. The 25.3 top page ships without a map; the hero must leave room for it (copy left, map right from 1024 px).
- source_spec: `_bmad-output/implementation-artifacts/spec-25-3-directory-pages-country-city-category-filter.md`
  summary: CLOSED 2026-11-13 by 25-7 (migration 0172 view `directory_city_redirect`, grant tests, redirect branch in the directory handler; 0172 must be applied before the first production city rename). Was: Old city slugs do not 301 for 12 months: CARRIED by story 25.7 (epics.md, sprint-status 25-7; decided in the 25-3 re-review, 2026-11-12). the reader role cannot read `city_slug_history`, so a renamed city's old `/gyms/{cc}/{old-slug}` URL is the uniform not-found until a `public_site` view exposes the redirects.
  evidence: 25.1 promised the 301; 25.3 reads only the 25.2 views (owner chose to defer, 2026-11-12). Needs a fourth reader view, a grant-test edit and a redirect branch in the directory handler. Nothing is renamed at launch.

## Deferred from: code review of spec-25-3-directory-pages-country-city-category-filter (2026-11-12)

- source_spec: `_bmad-output/implementation-artifacts/spec-25-3-directory-pages-country-city-category-filter.md`
  summary: PARTLY CLOSED 2026-11-13 by 25-6 (`load.mjs` mixes directory requests, default 20%, with random `?x=`, `?page=` past the last page and `?category=` values against the same connection ceiling and reports their latency separately; unit-tested in `__tests__/pure.test.mjs`, run locally). The open half is the per-query-string CDN-key effect, which only a staging load run can show: decisions.md 25.6 checklist item 8. Extend the landing-gate load check (`scripts/landing-gate/load.mjs`) to the directory routes, including random `?x=` query strings and `?page=` values, before the 25.6 release gate.
  evidence: Unverified medium. The route is `force-dynamic` with `s-maxage=60`; every distinct query string is a new CDN key and a city page runs four reads on the reader's one-connection pool (`CONNECTION LIMIT` sized for gym pages with one read). Review of 25-3, 2026-11-12.
- source_spec: `_bmad-output/implementation-artifacts/spec-25-3-directory-pages-country-city-category-filter.md`
  summary: No test that CI runs requests a directory page through the real Next route, reader and renderer; `scripts/landing-gate/check-http.mjs` (which now does) is owner-run through `run-local.sh`, not in ci-local or GitHub Actions.
  evidence: Same design as the 24.x gate kit. The implementer ran `run-local.sh http` against a built server (lazy `react-dom/server` import worked). A swap to a static import or a dropped `deps()` field would pass vitest. Review of 25-3, 2026-11-12.
- source_spec: `_bmad-output/implementation-artifacts/spec-25-3-directory-pages-country-city-category-filter.md`
  summary: `apps/mobile/src/constants/countryNames.ts` (phone picker) still holds the ICU short forms that migration 0171 corrected in `public.countries`.
  evidence: A separate generated list, so the directory is unaffected; the two country-name sources now disagree. Review of 25-3, 2026-11-12.

## Deferred from: code review of spec-25-4-structured-data-serializer-and-validation (2026-11-12)

- source_spec: `_bmad-output/implementation-artifacts/spec-25-4-structured-data-serializer-and-validation.md`
  summary: AD-44 in `ARCHITECTURE-SPINE.md` (line 287) is titled and worded "gym pages are script-free static HTML"; since 25.4 a gym page and a directory page carry one inert `application/ld+json` block (executable scripts are still banned and `script-src 'none'` is unchanged).
  evidence: AD-51's "As built (Story 25.4)" bullet records the relaxation, so the architecture is not wrong, only AD-44's wording is stale. Fix is a one-line reword of AD-44 at the next architecture touch-up. Review of 25-4, 2026-11-12.

## Deferred from: code review of spec-25-5-sitemaps-robots-and-plain-text-summary (2026-11-12)

- source_spec: `_bmad-output/implementation-artifacts/spec-25-5-sitemaps-robots-and-plain-text-summary.md`
  summary: `/llms.txt`, `/sitemap-index.xml` and `/sitemaps/{n}.xml` each read the database on every request that misses the CDN, so a varying query string (`?x=N`) or a well-formed but nonexistent chunk number can reach the one pooled connection at will, and `llms.txt` reads up to 5,001 full snapshots each time.
  evidence: Every dynamic public route has the same exposure; `llms.txt` is the heaviest read. Needs a platform answer (a rate or query-string rule at the CDN, or a short per-instance memo) rather than a handler guard. Unverified at load. Review of 25-5, 2026-11-12.
- source_spec: `_bmad-output/implementation-artifacts/spec-25-5-sitemaps-robots-and-plain-text-summary.md`
  summary: A full sitemap file (50,000 entries with three alternates each, about 20 MB) and a large `llms.txt` (bounded by gym count, not bytes) exceed Vercel's 4.5 MB non-streamed function response limit.
  evidence: Reachable only at tens of thousands of listings or a few thousand gyms with many plans. When a platform approaches it, lower `SITEMAP_CHUNK_SIZE` (the handler already takes it as a dep) and cap `llms.txt` by bytes. Review of 25-5, 2026-11-12.

## Deferred from: code review of spec-25-5-sitemaps-robots-and-plain-text-summary, second review (2026-11-12)

- source_spec: `_bmad-output/implementation-artifacts/spec-25-5-sitemaps-robots-and-plain-text-summary.md`
  summary: PARTLY CLOSED 2026-11-13 by 25-6 (`run-local.sh http` was run again on the final tree of 25-6 and its result is in docs/decisions.md; the stage in ci-local/CI is still not built). The real-server proof of the four crawler routes is not in `ci-local.sh` or CI. Next's routing of `/robots.txt`, `/sitemap-index.xml`, `/sitemaps/{n}.xml` (the `[file]` segment) and `/llms.txt`, the 200 and no-`noindex` answer of the marketing `/en` and `/fr` entries, and the presence of the fixture's indexable city (with its thin city and thin country absent) are checked only by `bash scripts/landing-gate/run-local.sh http`. Renaming a route folder keeps vitest and ci-local green.
  evidence: Same arrangement as 25.3 and 25.4; the implementer ran it and it passed. Close by adding a stage that serves the built landing app and runs `check-http`, or at the latest by running it again at the epic end before 25.6. Also: nothing compares the marketing pages' hreflang with the sitemap's `/en` and `/fr` alternates (the values match today). Review of 25-5, 2026-11-12.
- Refinement of the response-size entry above: the 4.5 MB limit is hit near 11,000 entries (about 5,600 places), not at "tens of thousands of listings"; lower `SITEMAP_CHUNK_SIZE` to about 5,000 before a place count nears that. The spec says "at most 50,000", so the owner picks the number.

## Deferred from: code review of spec-25-6-directory-gate-seo-verification-and-removal-timing (2026-11-13)

- source_spec: `_bmad-output/implementation-artifacts/spec-25-6-directory-gate-seo-verification-and-removal-timing.md`
  summary: The directory wiring of the landing-gate kit has no automated check. `seed.mjs --directory` (`seedDirectory`), the directory share in `load.mjs`, the `GATE_LCP_TARGET` targets in `lcp.mjs` and the `JOBS`/`SEED_ARGS` logic in `run-local.sh` are covered only by the unit tests of the pure helpers in `lib/load.mjs`; making `load.mjs` pass `expected: false` keeps all 101 kit tests green.
  evidence: Owner-run kit by design; decisions.md 25.6 records a passing local run (7229 requests, 1464 directory). Would settle it: a thin test of `seedDirectory` or a `ci-local` stage that runs `run-local.sh load` with a short `GATE_LOAD_STEPS`.

## Deferred from: code review of spec-27-1-protected-attendance-counting (2026-11-15)

- source_spec: `_bmad-output/implementation-artifacts/spec-27-1-protected-attendance-counting.md`
  summary: The Attendance page "today" count is gym-local after 27.1, but the Daily Log's date filter and its default "today" still use the UTC day, so for a Douala gym a check-in from 00:00 to 01:00 local counts in the header but not in the log filtered to today.
  evidence: `apps/dashboard/services/attendance.ts` `listAttendanceLog` still builds its range from `todayUtcDate()`; 27.1's frozen Never excludes changing it. Settled by filtering the log on `visit_day` (default date from `gym_local_period_bounds()`); do it before Epic 30 reads the same days, or accept the one-hour window.
- source_spec: `_bmad-output/implementation-artifacts/spec-27-1-protected-attendance-counting.md`
  summary: Migration 0173 was proven only applied alone on a local database sitting at 0159 (`supabase migration up` stops at 0160), not in sequence after 0160 to 0172.
  evidence: grep shows 0160 to 0172 do not touch `attendance_events`, its policies or `private.gym_occupancy_band`, so the risk is low. Settled by `supabase db reset` followed by the full `scripts/ci-local.sh` before epic/27 reaches master; the reset needs the owner's `!` line because the permission classifier refused it for the subagent.

## Deferred from: code review of spec-27-1-protected-attendance-counting (2026-11-15, second pass)

- source_spec: `_bmad-output/implementation-artifacts/spec-27-1-protected-attendance-counting.md`
  summary: Migration 0173 backfills `visit_day` in one UPDATE with a per-row function call (own exception sub-block and `gyms` lookup) while holding ACCESS EXCLUSIVE on `attendance_events`; unmeasured, marked medium unverified.
  evidence: `lock_timeout = '5s'` bounds only the wait for the lock, not the hold time. The first pass estimated tens of thousands of production rows at microseconds per call. Would settle it: `select count(*) from attendance_events` on production and a timed local run of the backfill at that size before the prod apply; if the count is large, backfill in a join (`update ... from gyms`) or in batches.

## Deferred from: code review of spec-27-2-one-check-in-insert-path (2026-11-15)

- source_spec: `_bmad-output/implementation-artifacts/spec-27-2-one-check-in-insert-path.md`
  summary: Story 27.3 must make `check_out()`, `check_out_member(uuid)` and `run_check_in_auto_timeout_job()` read "the open row" with `voided_at is null` (or prove it unneeded), because after 0174 a voided open row can sit beside a live open row for one member.
  evidence: 0174 narrows the one-open index to `voided_at is null`; the three updater bodies (0124, 0111) still match `checked_out_at is null` only, and 27.2's frozen Always keeps them unchanged. Unreachable until 27.3 adds `void_staff_check_in`. Belongs in 27.3's acceptance criteria (epic-27-context.md Cross-Story Dependencies carries it); a pgTAP case should run each updater with a voided open row present.
- source_spec: `_bmad-output/implementation-artifacts/spec-27-2-one-check-in-insert-path.md`
  summary: `private.record_check_in` checks `private.current_gym_status()`, which resolves the gym from the session or the support proxy, not from `p_gym_id`; story 27.3 must prove or enforce that a support caller's resolved gym is the `p_gym_id` it passes.
  evidence: identical for a scan (the gym comes from the same session). Only the 27.3 `staff_check_in` support path can differ. Flagged in the spec Design Notes and `docs/decisions.md`; belongs in 27.3's acceptance criteria.

## Deferred from: code review of spec-27-4-correct-plan-and-annual-plan-wording (2026-11-18)

- source_spec: `_bmad-output/implementation-artifacts/spec-27-4-correct-plan-and-annual-plan-wording.md`
  summary: A full `scripts/ci-local.sh` GREEN after the 27-4 review patches and an owner-run `supabase db reset` are still owed before epic/27 goes to master.
  evidence: migration 0176 was applied by hand to the local DB; the implementer's green run predates the review patches that changed the migration, race script, tests and locales. Read the per-stage lines, not only the final GREEN.
- source_spec: `_bmad-output/implementation-artifacts/spec-27-4-correct-plan-and-annual-plan-wording.md`
  summary: `renew_subscription` reads `deactivated_at` in its unlocked member lookup and takes the member lock afterwards, so a deactivation committed in between is not seen.
  evidence: pre-existing shape from 0157 (no lock at all); 0176 adds the lock after the lookup. Fix when the function is next touched: one `select gym_id, deactivated_at ... for no key update`.
- source_spec: `_bmad-output/implementation-artifacts/spec-27-4-correct-plan-and-annual-plan-wording.md`
  summary: `scripts/correct-plan-race.sh` uses fixed sleeps (0.6 s, 0.8 s against a 2 s hold, an `elapsed >= 1000` ms assert), a `pg_stat_activity` LIKE on query text, and greps `ERROR:  <code>`; medium, unverified.
  evidence: not read in this review; older race scripts share the shape. Would settle it: run it ten times under CPU load and see whether a case flakes; if so poll for the blocked waiter and match SQLSTATE/detail.
  update 2026-11-18 (after merge): confirmed flaky in practice. The first full ci-local on c6b3e1b failed at case 1a; alone, 17 of 21 back-to-back runs passed, the 4 failures including a run that collapsed from its first case (rows=0, invalid uuid) and one with no verdict, consistent with overlapping detached `docker exec -d` copies (not proven); 6 of 6 passed when each run waited for the container to be idle. Fix: poll `pg_stat_activity` for the blocked waiter instead of `sleep 0.6/0.8`, and make the launcher refuse to start while `ci-cp-race.sh` is already running.
- source_spec: `_bmad-output/implementation-artifacts/spec-28-1-session-validity-setting-and-session-record-changes.md`
  summary: `platform_session_config.single_use_visit_limit_minutes` can only be changed by a Super Admin running SQL; there is no Super Admin UI or runbook step for it.
  evidence: Story 28.1 only adds the column, its audit and the Owner read function; the tests change it with a direct UPDATE. Decide before or at Story 28.2 whether the limit needs a Super Admin control.

## Deferred from: code review of spec-28-1-session-validity-setting-and-session-record-changes (2026-11-19)

- source_spec: `_bmad-output/implementation-artifacts/spec-28-1-session-validity-setting-and-session-record-changes.md`
  summary: `guest_sessions.covered_booking_id` references `class_bookings(id)` with no ON DELETE action, and class_bookings rows are hard-deleted in 0058, 0090 and 0124; medium.
  evidence: nothing in 28.1 writes the column, so no failure today. Once Story 28.3 writes class-cover rows, deleting a booking that covers a consumed session raises FK 23503. Put the cancel / member-delete behaviour into Story 28.3's acceptance criteria with a pgTAP case.
- source_spec: `_bmad-output/implementation-artifacts/spec-28-1-session-validity-setting-and-session-record-changes.md`
  summary: the platform visit-limit control entry above says "decide before or at Story 28.2"; by the Epic 22 retro rule (deferrals naming a later story are acceptance criteria) it belongs in Story 28.2's criteria.
  evidence: deferred-work.md entry for 28-1 (no Super Admin UI or runbook for `single_use_visit_limit_minutes`). Fix edits epics.md, so it is recorded here rather than patched.

## Deferred from: build of spec-29-1-class-schedule-slots-foundation (2026-11-20)

- **Clean-up migration: drop `classes.recurrence_days` and `classes.recurrence_time`.** Story 29.1 keeps both columns (spine AD-57): `create_class` and `update_class` still write them next to the slots, `list_my_classes` (0096) and the dashboard still read them, and the recurring-class CHECK now lets them be null. Drop them only after Story 29.2 has moved every reader and writer to the slots (`list_my_classes` output, `services/classes.ts`, the Classes page and the Coach My Classes page), and after `scripts/rollback-0180-class-schedule-slots.sql` is retired (it needs the columns to restore). Until then a class that has a second time on one weekday or a different time per day (possible from 29.2) has slots that the legacy columns cannot describe.
- **The materializer's rolling window is the server date, not the gym's local day.** `private.materialize_sessions_for_class` still builds `current_date .. current_date + 4 weeks` from the database server's date (UTC) and compares gym-local dates inside it, so for a gym far from UTC the window's first and last local day can be off by one around midnight. Existing behaviour since 0057, deliberately unchanged by 29.1 (the daily job at 02:00 UTC makes it rarely visible); fix by deriving the window from the gym's local date if a gym ever reports a missing first or last session.
- **A migrated class whose `recurrence_time` has seconds, or is 24:00 or later, or has a day outside 0..6, is refused by 0180's pre-flight.** The slot CHECK is minute precision (UX AD-19) and the expansion copies `recurrence_time` as is, so such a legacy row cannot be expanded. The `$preflight$` block at the top of 0180 refuses before any DDL and names the class ids, so nothing is half-applied. The create form only offers minutes, so none is expected; the snapshot rehearsal before the production apply is where it would show (see the pre-flight test entry under the code review heading below).

## Deferred from: review of spec-29-1-class-schedule-slots-foundation (2026-11-20)

- source_spec: `_bmad-output/implementation-artifacts/spec-29-1-class-schedule-slots-foundation.md`
  summary: a direct UPDATE of `classes.recurrence_days`, `recurrence_time` or `recurrence_start_date` does not refresh the slots. `classes_derive_slots` is AFTER INSERT only; every app writer goes through `create_class` / `update_class`, which write both.
  evidence: 0180 trigger list. Story 29.2 stops writing the legacy columns, so decide there whether to revoke column UPDATE on them or add an UPDATE trigger.
- source_spec: `_bmad-output/implementation-artifacts/spec-29-1-class-schedule-slots-foundation.md`
  summary: after a gym time-zone change, a later slot edit (`private.apply_class_slots`) judges existing sessions in the NEW zone. Unbooked sessions generated in the old zone are deleted and regenerated at the new zone's instants, and booked ones are all listed as left unchanged. The daily job alone moves nothing (proved in `class_schedule_slots.test.sql`).
  evidence: 0180 `apply_class_slots` match rule (instant of `(local date + slot time) at time zone <current gym zone>`). Decide in 29.2 whether the editor's result view needs to say why many sessions are listed after a zone change.
- source_spec: `_bmad-output/implementation-artifacts/spec-29-1-class-schedule-slots-foundation.md`
  summary: `apply_class_slots` compares `recurrence_start_date` with the gym-local date of each session, while the materializer's window is built from the server date (`current_date`). Around local midnight in a gym far from UTC the two can disagree by a day at the window edges.
  evidence: 0180 sections 7 and 8; related to the existing "rolling window server-date imprecision" entry for this story.
- source_spec: `_bmad-output/implementation-artifacts/spec-29-1-class-schedule-slots-foundation.md`
  summary: `update_class`'s type-change branch and the one-off `materialize_class_sessions(id, true)` reschedule check for bookings and then delete future sessions without locking them. A booking landing between the check and the delete gives an FK error. Pre-existing since 0058; the recurring path through `apply_class_slots` locks and re-checks and is not affected.
  evidence: 0180 `update_class` else-branch and `materialize_class_sessions` one-off branch. Lock the sessions in `scheduled_at` order after the class lock (AD-21) if one-off reschedules over bookings stay reachable.
- source_spec: `_bmad-output/implementation-artifacts/spec-29-1-class-schedule-slots-foundation.md`
  summary: the backfill INSERT is proven only by the migration's own `do $verify$` block (the pgTAP test re-runs the same statement on fixtures, and local databases have no recurring classes). Before production, rehearse the migration file against a snapshot that has recurring classes with bookings, and rehearse `scripts/rollback-0180-class-schedule-slots.sql` once (apply, rollback, re-apply). The local apply, rollback and re-apply on an empty database was done 2026-11-20.
  evidence: `docs` runbook for prod migrations (nightly R2 dump is the backup; trigger it before the migration).
- source_spec: `_bmad-output/implementation-artifacts/spec-29-1-class-schedule-slots-foundation.md`
  summary: the materializer equivalence test crosses a daylight-saving transition only when the 4-week window contains one (`current_date` cannot be injected). The DST gap case is covered separately by `apply_class_slots` matching a session inserted at the next real transition, which is date-independent.
  evidence: `supabase/tests/class_schedule_slots.test.sql` equivalence and DST sections.
- source_spec: `_bmad-output/implementation-artifacts/spec-29-1-class-schedule-slots-foundation.md`
  summary: `private.apply_class_slots` does no payload validation beyond what the table constraints give (a null, empty or non-array payload is refused; weekday, seconds and 24:00 are refused by CHECKs with raw constraint messages; duplicates are collapsed). Story 29.2 must validate the slot payload and return its stable messages before calling it.
  evidence: 0180 `apply_class_slots`; the 29.2 acceptance criteria list the stable messages.

## Deferred from: code review of spec-29-1-class-schedule-slots-foundation (2026-11-20)

- source_spec: `_bmad-output/implementation-artifacts/spec-29-1-class-schedule-slots-foundation.md`
  summary: the `$preflight$` block at the top of 0180 (seconds or 24:00 in `recurrence_time`, a day outside 0..6) has no automated test: pgTAP databases have no recurring classes when the migration runs, so the refusal never has a row to reject. Low; a one-shot guard.
  evidence: 0180 `$preflight$`. Would settle it: on the pre-deploy snapshot rehearsal, insert a recurring class with `recurrence_time` `18:00:30` and one with a day of 7 and confirm the migration refuses and names both ids.

## Deferred from: bmad-build of spec-29-2-per-day-slot-editor-and-cancel-class (2026-11-20)

- source_spec: `_bmad-output/implementation-artifacts/spec-29-2-per-day-slot-editor-and-cancel-class.md`
  summary: a direct UPDATE of `classes.recurrence_days` / `recurrence_time` still does not refresh the slots (29.1 deferral). 29.2 stops the dashboard writing them (the new overloads store null, the old `update_class` wrapper still writes them for the rollout window), so the legacy columns are now dead weight; the clean-up migration that drops them (and revokes column UPDATE meanwhile) is still owed.
  evidence: 0181 `update_class` old signature; `deferred-work.md` 29.1 entry.
- source_spec: `_bmad-output/implementation-artifacts/spec-29-2-per-day-slot-editor-and-cancel-class.md`
  summary: the previous dashboard release reads `recurrence_days`/`recurrence_time` directly. Until the new dashboard is deployed, (1) a per-day class created by the new release shows no days on its admin Classes page, (2) its Coach My Classes page shows a blank schedule for every class, because `list_my_classes()` no longer returns those two columns, and (3) its edits go through the old `update_class`, which follows the new slot rule on a one-off/recurring switch and returns void, so it never shows the sessions an edit left on their old time. Accepted for the rollout window; deploy the dashboard right after the migration.
  evidence: 0181 header (comments); `docs/decisions.md` 2026-11-20 entry.
- source_spec: `_bmad-output/implementation-artifacts/spec-29-2-per-day-slot-editor-and-cancel-class.md`
  summary: after a gym time-zone change the result view lists many sessions with no explanation (the 29.1 deferral on `apply_class_slots` judging sessions in the new zone). Not addressed in the result view.
  evidence: 29.1 deferral "after a gym time-zone change".
- source_spec: `_bmad-output/implementation-artifacts/spec-29-2-per-day-slot-editor-and-cancel-class.md`
  summary: `update_class` re-runs `apply_class_slots` on every edit of a recurring class, so a name-only edit of a class that holds booked old-time sessions shows the result view listing them again. Idempotent by design (the spec's repeat-edit rule); a quieter result view for an unchanged time list is a UX call.
  evidence: 0181 `update_class` (p_slots).
- source_spec: `_bmad-output/implementation-artifacts/spec-29-2-per-day-slot-editor-and-cancel-class.md`
  summary: Time fields of the weekly-times editor are text inputs (HH:MM, tidied on blur) rather than `<input type="time">`, to guarantee 24-hour entry on every OS locale. Check on a real phone browser during the Epic 29 browser QA.
  evidence: `WeeklyTimesEditor.tsx`.

- source_spec: `_bmad-output/implementation-artifacts/spec-29-2-per-day-slot-editor-and-cancel-class.md`
  summary: Nothing tests that the Classes page passes `getClassesGymTimezone()` through to the modal, so the "Times are in the gym time zone" line can disappear unnoticed.
  evidence: Review pass 1 (verification-gap): `ClassesPageClient.weeklyTimes.test.tsx` passes `gymTimezone` as a prop and `class-weekly-times.spec.ts` never asserts the line; dropping the prop in `classes/page.tsx` fails no test. Cosmetic; one e2e assertion on the open dialog closes it.

## Deferred from: code review of spec-29-2-per-day-slot-editor-and-cancel-class, chunk 2 (2026-11-20)

- **`listClasses()` reads every future session of the gym in one PostgREST query (`max_rows = 1000`, `supabase/config.toml:18`), and the Cancel class dialog count now depends on it.** The fetch is ordered by `scheduled_at` ascending, so a gym with more than 1000 sessions from now minus the grace window (about 40 classes at five sessions a week over the four-week window) loses its latest sessions silently. Before 29.2 that only cost a class its next-session label; now `upcomingBookingCount` undercounts and the dialog can say "3 bookings are cancelled" when the server cancels more (the toast and audit carry the real count). Pre-existing query, new consequence. What would settle it: a gym fixture or a count query showing more than 1000 rows. Fix when it matters: count bookings per class in an RPC, or read the number when the dialog opens. (EC, BH)

## Deferred from: build of spec-29-3-coaches-create-edit-and-cancel-their-own-classes (2026-11-20)

- **The audit label for `class_created` (Manager, Supervisor, Owner) does not exist.** `AUDIT_ACTION_TYPE_LABEL_KEY` has no `class_created` or `class_edited` entry, so the audit log shows the raw action name for them (and the generic `key: value` Details cell). Story 29.3 adds only `class_created_by_coach` (label "Class created", Details "NAME · capacity N"), as the story asks, although its text says the other roles "use the existing class-created label". Add `class_created` and `class_edited` labels in one pass if the owner wants the two reads to look alike.
- **`/classes` for a Coach shows the shared `errors.permissionDenied` text ("You don't have permission to do this."),** not the story's "do that" wording (another key). Either is accepted as the "global" message; align the wording if the owner cares.
- **`coachPortal.classes.emptyNoClasses` is still used** (for a reader who is not the signed-in Coach, the future read-only picker), alongside the new `classes.coach.empty` for the Coach.
- **Browser QA for Epic 29 (owner, once at the end of the epic):** the Coach modal and Cancel dialog layout on a narrow phone width, focus return to the row's [Edit] after [Done], and the [+ Create class] button placement beside the Coach Portal sub-navigation (the UX sketch puts it at the right of the tab row; this build puts it above the list).

## Deferred from: code review of spec-29-3-coaches-create-edit-and-cancel-their-own-classes (2026-11-20, pass 2, chunk 1 of 2)

- **The 0182 rollback script is never executed by any test or CI stage.** `scripts/rollback-0182-coach-own-classes.sql` has its own `do $verify$` block, but nothing runs it; its function bodies were diffed equal to 0181 by the review layer. Repo-wide convention (0181 and earlier). Before any production deploy: apply 0182, run the rollback, check a Coach `cancel_class` is `permission denied` and `list_my_classes` has no `description` column, then re-apply 0182, on the local DB and on a snapshot with recurring classes. [scripts/rollback-0182-coach-own-classes.sql]

## Deferred from: code review of spec-29-3-coaches-create-edit-and-cancel-their-own-classes (2026-11-20, pass 2, chunk 2 of 2)

- **Focus return on the Coach My Classes page is not asserted, and not implemented after a create or a completed cancel.** `CoachClassDialogs` restores focus to the row's [Edit] after an Edit save and to [Cancel class] or [Edit] after [Keep class], with no test (the admin page has one, `ClassesPageClient.weeklyTimes.test.tsx:440`); after a create (no ref on [+ Create class]) and after a cancelled class's buttons are removed, focus drops to the body. Closes with the Epic 29 browser QA item on focus return; add `waitFor(() => expect(button).toHaveFocus())` cases to `CoachClassesPageClient.coachControls.test.tsx` and a ref on the create button. [apps/dashboard/app/(dashboard)/coach/classes/components/CoachClassesPageClient.tsx]
- source_spec: none
  summary: `supabase/tests/single_use_check_in.test.sql` test 124 ("whole_day: the day row links the first entry (0175 behaviour)") can fail under the real pg_prove when the machine is busy.
  evidence: Seen once in a full ci-local run on chore/next-16-4-6 (have 8becbca8..., want c3680ad0...); 6 of 6 runs of the file alone under pgprove-run.sh pass. Both attendance rows come from scans inside one transaction, so `now()` gives them the same checked_in_at and created_at and `order by checked_in_at, created_at limit 1` is a tie decided by heap or plan order. Settle by ordering on what the function links (its own first-entry rule) or on `id`/ctid after checking which.
- source_spec: none
  summary: `apps/dashboard/e2e/class-weekly-times.spec.ts` (Story 29.2) fails its first attempt whenever it runs after the first slot of the day has passed, and only passes on the CI retry.
  evidence: Seen on 2026-11-21 at 12:12 gym time (Saturday) in four full ci-local runs and alone with retries off; the spec books the class's soonest bookable session and then expects the expanded row's first session to carry the Old time tag. At 12:12 on a Saturday the class's Sat 09:00 and 09:30 sessions are past, so the soonest session is Monday's and the first listed one is the new, tag-less Saturday session. It passed first time around 02:00 gym time the same day. Settle by booking the session that the row lists first, or by choosing the weekday and times relative to now.

- ~~Story 30.4 must consume the one-shot `pendingToast` on Home as well as Profile, or stamp it with a time and ignore an old one, because Home's "Goal: N days" button opens `/goal` too.~~ **Closed 2026-11-23 by Story 30.4** (source: `_bmad-output/implementation-artifacts/spec-30-1-engagement-configuration-weekly-goal-and-wording-catalog.md`): Home consumes it through the shared `useFocusToast` hook (`apps/mobile/src/hooks/use-focus-toast.ts`, also used by Profile), pinned by a source scan in `weeklyRing.source.test.ts`.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-1-engagement-configuration-weekly-goal-and-wording-catalog.md`
  summary: Story 30.2 must decide whether `platform_engagement_config.release_week_start` can be moved earlier or cleared once any week has been settled.
  evidence: 30.1 only requires a Monday or NULL and audits every change; the operator can set it back to NULL or move it after settle has written week facts, which would change which weeks count. Unverified: no settle exists yet. Close in 30.2's acceptance criteria (a guard or a documented rule).

## Deferred from: code review of spec-30-1-engagement-configuration-weekly-goal-and-wording-catalog (2026-11-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-30-1-engagement-configuration-weekly-goal-and-wording-catalog.md`
  summary: Story 30.2 must decide how the goal in force is recorded for a member with no `member_weekly_goals` row, because `set_weekly_goal` and `my_weekly_goal` read `platform_engagement_config.goal_default` live.
  evidence: `0184_engagement_config_weekly_goal.sql` lines 266 and 370 return `coalesce(v_cur, v_cfg.goal_default)`; an operator edit to `goal_default` changes the goal in force for every default member, past weeks included, and the sheet cannot record an explicit 3 (spec deviation 12). The epic rule says the goal in force is recorded per week and never rewritten. Unverified: no settle exists yet. Close in 30.2's acceptance criteria (snapshot the default per week, or refuse a `goal_default` change once any week has settled).
- ~~Catalog wording hard-codes operator-tunable values: `engage.ring.goalHint.default` ("3 days a week") and `engage.shield.explainer.body` ("Every 4 weeks"), and `engage.streak.daily` has no plural form.~~ **Closed 2026-11-23 by Story 30.4** (source: `_bmad-output/implementation-artifacts/spec-30-1-engagement-configuration-weekly-goal-and-wording-catalog.md`): `engage.ring.goalHint.default` is plural and takes `{{count}}`; `engage.test.ts` fails on a literal day or week count in any `engage.*` value. The Shield explainer's "Every 4 weeks" stays the one named exception and is still open for Epic 31 (`shield_every_weeks`), as is the missing plural of `engage.streak.daily`.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-1-engagement-configuration-weekly-goal-and-wording-catalog.md`
  summary: ~~Epic 31 acceptance line (open remainder of the closed entry above): `engage.shield.explainer.body` must take the Shield interval as a `{{count}}` placeholder instead of the literal "Every 4 weeks" (`shield_every_weeks`), `engage.test.ts` must then drop its named exception for that key, and `engage.streak.daily` needs a plural form (`daily_streak_min`).~~ **Closed 2026-11-23 by Story 31.1** (source: `_bmad-output/implementation-artifacts/spec-31-1-streak-shields-and-comeback.md`): `engage.shield.explainer.body` is a plural key taking `{{count}}` (the row's `shield_every_weeks`) and `{{max}}` in EN and FR, `engage.test.ts` no longer has `KNOWN_LITERALS` and pins both placeholders, and `engage.streak.daily` has `one` and `other` forms (the daily streak itself stays deferred).
  evidence: 30.4 closed only the goal-hint half; its `engage.test.ts` literal-config check excludes the Shield explainer by key, so the exception outlives its reason unless Epic 31 removes it. Close before the Shield explainer ships.
- ~~Story 30.4's Home hint must read the same `markGoalHintSeen` flag that `goal.tsx` writes on open, and a test must pin that contract.~~ **Closed 2026-11-23 by Story 30.4** (source: `_bmad-output/implementation-artifacts/spec-30-1-engagement-configuration-weekly-goal-and-wording-catalog.md`): `weeklyRing.source.test.ts` pins that `goal.tsx` writes the flag in its open effect and that Home reads it (`readGoalHintSeen`) and clears it on tap (`markGoalHintSeen`).

- ~~Story 30.3 must remove the stand-in `dirty_from` mark from `scripts/engagement-race.sh` (its check-in session inserts into `engagement_state` itself) once `record_check_in` and `void_staff_check_in` mark `dirty_from` under the member lock, and must prove the mark with a pgTAP case and the race.~~ **Closed 2026-11-22 by Story 30.3** (source: `_bmad-output/implementation-artifacts/spec-30-2-engagement-facts-the-fold-and-settle.md`): the stand-in is gone from `scripts/engagement-race.sh` (the check-in session runs only the real `private.record_check_in`, which marks), `record_check_in` and `void_staff_check_in` mark `dirty_from` (migration 0186), and the mark is proven by `engagement_dirty_mark.test.sql`, `engagement_journey.test.sql` and the race. `engagement_settle` and `engagement_determinism` keep direct marks on purpose (fixed March 2026 fixtures the real clock cannot reach); their headers say so.

## Deferred from: build of spec-30-3-settle-triggers-and-the-at-risk-state (2026-11-22)

- ~~Story 30.4 must call `open_engagement()` once per open when `needsSettle` is true, never in a retry loop on the flag.~~ **Closed 2026-11-23 by Story 30.4** (source: `_bmad-output/implementation-artifacts/spec-30-3-settle-triggers-and-the-at-risk-state.md`): `loadEngagement` (`apps/mobile/src/lib/weeklyRing.ts`) calls it at most once per focus and renders the returned row as it is; `weeklyRing.test.ts` proves one call even when the flag stays true and no retry after a failure; a source scan pins no loop.

## Deferred from: code review of spec-30-3-settle-triggers-and-the-at-risk-state (2026-11-22)

- ~~Reconcile `epics.md` Story 30.3 with the owner-approved candidate and `needs_settle` rule (earliest visit day's Monday on or before the last closed Monday, not before the epoch).~~ **Closed 2026-11-23 by Story 30.4** (source: `_bmad-output/implementation-artifacts/spec-30-3-settle-triggers-and-the-at-risk-state.md`): epics.md Story 30.3 was reconciled with the owner-approved candidate and `needs_settle` rule on 2026-11-23, before 30.4 was specced.

- source_spec: `_bmad-output/implementation-artifacts/spec-30-3-settle-triggers-and-the-at-risk-state.md`
  summary: Unverified medium: the hourly `engagement_settle_candidates` query may be slow at scale (a `min(visit_day)` subselect over the `member_visit_days` view per non-dirty member of every active gym, re-run per 200-row batch).
  evidence: no EXPLAIN or timing exists. Settle it with `EXPLAIN (ANALYZE, BUFFERS) select * from private.engagement_settle_candidates(null, 200)` on a seeded DB of about 50k members over 50 gyms, before `release_week_start` is set on production.

## Deferred from: build of spec-30-4-weekly-ring-and-streak-on-home (2026-11-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-30-4-weekly-ring-and-streak-on-home.md`
  summary: ~~Story 30.5 acceptance line: the "This week" card on Home is tappable as a whole and opens `/calendar`.~~ **Closed 2026-11-23 by Story 30.5** (`onPressCard` on `WeeklyRingSection`, card-level button with `engage.ring.cardHint`, the goal button and goal hint stay separate targets; pinned by a source scan in `weeklyRing.source.test.ts`).
  evidence: 30.4 leaves the card without an `onPress` because the route does not exist until 30.5 (an absent route shows an unmatched screen). 30.5 must add the card's `onPress` in `apps/mobile/src/components/WeeklyRingCard.tsx` (the `WeeklyRingSection` Card), a card-level accessibility role and the `engage.ring.cardHint` hint (key already in both locale files), and keep the goal button and the Shield chip as their own targets.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-4-weekly-ring-and-streak-on-home.md`
  summary: Offline overlay counts one dashed segment per queued scan today even when the cached row already says `visitedToday`. **OPEN for Home's ring.** (The calendar half was closed 2026-11-23 by Story 30.5: a queued scan lights today dashed only while `!visitedToday`, pinned by `calendarView.test.ts`. Home's ring still counts one dashed segment per queued scan beside a visited day; that half is not changed.)
  evidence: The spec fixes "one dashed segment per queued scan whose scannedAt is at or after the cached dayStartsAt, capped at the goal". A member who visited online earlier today and scans again offline sees one extra dashed segment until the sync corrects it (two scans on one day are one visit day). Decide in a later pass whether the overlay should skip the day when `visitedToday` is true.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-4-weekly-ring-and-streak-on-home.md`
  summary: The Home engagement hook (`use-home-engagement.ts`) and the shared toast hook (`use-focus-toast.ts`) are covered only by source-text scans, so their cache write, cached fallback, settle-failure flag, hint dismissal, queued overlay and toast timing can regress with a green Vitest run.
  evidence: The mobile app has no render tooling (node-env Vitest, accepted in the 30-4 spec's Design Notes). Fix when a renderer exists, or sooner by moving the hook's state transitions into a pure reducer in `lib/weeklyRing.ts` (previous state, load outcome, cache result in; next state and cache-write intent out) and testing it. The verification-gap reviewer demonstrated five single-line mutants that all pass today.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-4-weekly-ring-and-streak-on-home.md`
  summary: Unverified medium: a cached `my_engagement()` row from an earlier gym day or week is shown as the current week when the phone stays offline past the week's end (last week's ring, closed state and streak).
  evidence: The spec shows the last stored result and the device does no week arithmetic; the at-risk hint is hidden once the cached `dayEndsAt` has passed, but the ring, caption and streak are not. Would be settled by opening Home offline on a phone whose cache is older than its `weekEnd`; a fix could hide the card or the counts once the device clock is past the cached `dayEndsAt` by more than a day, which needs an owner call on what to show.

## Deferred from: code review of spec-30-4-weekly-ring-and-streak-on-home (2026-11-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-30-4-weekly-ring-and-streak-on-home.md`
  summary: Unverified medium: Home does not reload when the app resumes on Home after the gym's midnight or Monday, so the ring, caption and streak show the closed day or week until the next tab focus or pull to refresh.
  evidence: `use-home-engagement.ts` loads on `useFocusEffect`, which does not fire on an AppState resume; the at-risk hint hides itself once `left` is not positive, nothing else does. Settle it with a device pass: background the app Sunday night, open it Monday on Home. A fix is an AppState reload for the whole Home (a Home-level change, not engagement alone).
- source_spec: `_bmad-output/implementation-artifacts/spec-30-4-weekly-ring-and-streak-on-home.md`
  summary: The Home engagement hook and the shared toast hook still have no behavioural test (second review, same gap as the build entry above).
  evidence: The verification-gap reviewer's mutants (delete `writeEngagementCache`, the cached fallback commit, `gym_id` in the `members` select, the `latest()` guard in `finally`, the `Platform.OS === 'web'` or `offline` condition on the queued-scan read) all leave Vitest green. Close with the pure reducer in `lib/weeklyRing.ts` proposed in the build entry.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-4-weekly-ring-and-streak-on-home.md`
  summary: The offline card (cached ring, dashed queued-scan segments, `engage.home.error`) is unreachable: Home's own `users`, `gyms` and `members` queries run first and a failure sets Home's `loadError` before `loadEngagementForHome` is called.
  evidence: `apps/mobile/src/app/(tabs)/index.tsx` lines 236-252 return on any query error, the section sits inside `!loadError && hasLoadedOnce`, and the cache key needs `gym_id` from the `members` query. Review decision 2026-11-23 (delegated to the reviewer): accept for 30.4, because showing the card offline means Home itself must work offline (a last-known `gym_id` on the device, and a decision on what Home shows around the ring), which is a Home-wide change and not mobile engagement alone. The hook's cached fallback stays as written. Close in the story that makes Home usable offline, or in the epic-end device QA if the owner wants the AC met earlier.

## Deferred from: build of spec-30-5-attendance-calendar (2026-11-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: ~~Story 30.6 acceptance line: its load script records the NFR-029 server time of `public.my_visit_days(date)` and `public.my_first_visit_day()` for a member with two years of attendance at the largest tier's member cap.~~ **Closed 2026-11-23 (Story 30.6):** `scripts/engagement-load.sh` records p50 and p95 of `my_visit_days(date)` and `my_first_visit_day()` (and `gym_leaderboard` and `my_engagement`) at max(member_cap) and at 2,000 members, two years of attendance each; the figures are in the docs/decisions.md entry of 2026-11-23 (Story 30.6).
  evidence: Owner decision 2026-11-23: the figure moves from 30.5's Definition of Done to 30.6, whose load script already seeds the leaderboard at that scale. 30.5 recorded only a one-off local timing (1,000,000 events over 2,000 members and two years: 13 to 23 ms per call as measured through psql, see the spec's Implementation Notes), which is not the NFR-029 baseline.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: The calendar hook (`use-calendar.ts`) and the screen are covered only by the pure view model's tests and source-text scans, so its fallback to the device cache, month sequencing, reconnect reload and the pull to refresh can regress with a green Vitest run.
  evidence: The mobile app has no render tooling (node-env Vitest). Same remedy as the Home hook entry above: move the hook's transitions into a pure reducer in `lib/calendarView.ts` once a renderer exists or sooner. The owner's end-of-epic device pass covers it by hand.


## Deferred from: code review of spec-30-5-attendance-calendar.md (2026-11-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: The open calendar does not follow gym midnight: today, the current-month bound and the next chevron stay on yesterday until the screen is refocused or pulled to refresh.
  evidence: `apps/mobile/src/hooks/use-calendar.ts` ticks only `deviceNowMs`; it never reloads when the server-adjusted clock passes `dayEndsAt`. Same shape as the Home deferral from 30-4 (no AppState or `dayEndsAt` reload); settle both together with a device pass (background on Sunday night, open Monday) and fix with one shared reload-at-`dayEndsAt` rule. Medium.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: The week group label ("Week of 10 November, 3 visit days") is a 1x1 `opacity: 0` text that VoiceOver may not read.
  evidence: `CalendarGrid.tsx` draws it as a zero-alpha element. Unverified (maybe-false, medium if true): settle with a VoiceOver pass on the calendar during the owner's end-of-epic device QA; if skipped, give the week row an `accessibilityLabel` on a real grouping view instead.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: `use-calendar.ts` transitions are covered only by source scans; mutants pass.
  evidence: Dropping the `monthRef.current === target` half of `current()` (a slow October answer overwrites November), the cached fallback, or the `shift` bounds keeps Vitest green (verification-gap review). Fix with a pure reducer in `lib/calendarView.ts`, the same fix as 30-4's hook deferral; do both at once.

## Deferred from: code review pass 2 of spec-30-5-attendance-calendar.md (2026-11-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: ~~The `invalid_month` bound of `my_visit_days` (gym month, via `private.gym_today`) is not pinned by a test that controls the clock.~~ **Closed 2026-11-23 (Story 30.6):** `leaderboard_ranking.test.sql` replaces `private.gym_today` inside its rolled-back transaction with a fixed date (2031-01-15, then 2020-06-15) and asserts the `invalid_month` bound of both `my_visit_days` and `gym_leaderboard` follows it; both functions were shown failing with `current_date` in place of the gym clock (mutants applied, test failed, restored).
  evidence: Replacing `private.gym_today(v_gym_id)` with `current_date` keeps every assertion in `my_visit_days.test.sql` and `.negative.test.sql` green; the two agree except around a month edge for a non-UTC gym. A deterministic test needs an injectable clock (`gym_today` reads the transaction clock). Record with Story 30.6's load/clock work; patch sooner if a cheap seam exists.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: Add two mutants to the `use-calendar.ts` hook-transitions entry above: `connected: offline` in `buildCalendarView` (restores the wrong "isn't saved on your phone" face on a server error) and `else next = null` on a failed refresh (restores the grid-to-error swap) both keep Vitest green.
  evidence: Verification-gap review pass 2. The planned pure reducer for the hook's transitions would close these with the others.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: Unverified medium: the at-risk live region sits inside Home's button-role `Pressable` (30.5 made the card one button); Android may swallow it or announce the hint twice (card label plus live region).
  evidence: `WeeklyRingCard.tsx` wraps `CardBody` (which holds `AtRiskHint`) in an accessible Pressable. Settle with a TalkBack pass on Home with an at-risk member at the end-of-epic device QA.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: Unverified medium: the grid's `Intl.DateTimeFormat` use (`timeZone: 'UTC'`, narrow weekdays, French month names) is proven only under Node's ICU, not Hermes on iOS and Android.
  evidence: Settle with the French-locale pass on both platforms at the end-of-epic device QA (narrow weekday letters, month and weekday names, week labels).
- source_spec: `_bmad-output/implementation-artifacts/spec-30-5-attendance-calendar.md`
  summary: ~~Story 30.6's acceptance criteria in `epics.md` do not yet carry the NFR-029 baseline line (record the server time of `my_visit_days` and `my_first_visit_day` for a member with two years of attendance at the largest tier's member cap).~~ **Closed 2026-11-23 (Story 30.6):** the line is carried by the 30.6 spec and `scripts/engagement-load.sh`; `epics.md` is deliberately NOT edited by 30.6 (it would stale `epic-30-context.md`), and the owner may add the NFR-029 line to Story 30.6 there. Nothing further for the story.
  evidence: Per the owner decision of 2026-11-23 the figure moved to 30.6, but only this file records it. Add the line to `epics.md` Story 30.6 (a planning spec, so not edited by this review) before 30.6 is built.

## Deferred from: build of spec-30-6-gym-leaderboard-and-anonymous-choice (2026-11-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-30-6-gym-leaderboard-and-anonymous-choice.md`
  summary: `public.my_engagement()` takes about 1.25 s for one call and about 5 s (p50) to 9 s (p95) ten at a time at 2,000 members with two years of attendance (384,000 check-ins), so Home's ring card misses the 2-second NFR-029 target at that gym size.
  evidence: `scripts/engagement-load.sh` (run 2026-11-23, figures in docs/decisions.md under Story 30.6). The plan (auto_explain on the kept fixtures) shows one sub-plan of `private.engagement_state_view_at` (migration 0186), the `first_week` sub-select `select private.week_start_of(min(d.visit_day)) from member_visit_days d where d.member_id = ... and d.gym_id = ...`, run as an uncorrelated HashAggregate over a sequential scan of all 384,000 counted check-ins (19 MB temp spill); it is evaluated only for a member with no visit yet this week, which is the common case. A member who has visited this week is fast (about 40 ms). Not fixed in 30.6 (it is 30.3's function and the spec forbids other edits); fix in the next story that re-creates the function (bound the sub-select by the member with an index-friendly `order by visit_day limit 1` on `attendance_counted`, or store the member's first visit day) and re-run the load script. Medium, becomes high as gyms approach 2,000 members.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-6-gym-leaderboard-and-anonymous-choice.md`
  summary: The leaderboard hooks (`use-leaderboard.ts`, `use-home-leaderboard.ts`, `use-leaderboard-notice.ts`) and the three screens are covered by the pure view model's tests and by source scans only; their sequencing, cache fallbacks and notice flow can regress with a green Vitest run.
  evidence: The mobile app has no render tooling (node-env Vitest); same remedy and same entries as the Home and calendar hooks above (a pure reducer once a renderer exists). The owner's end-of-epic device pass covers it by hand.
- source_spec: `_bmad-output/implementation-artifacts/spec-30-6-gym-leaderboard-and-anonymous-choice.md`
  summary: Owner decision needed: a staff member row (Owner, Manager, Coach, Receptionist) with counted visits is ranked on the gym leaderboard, but all four leaderboard RPCs refuse non-member callers, so that person can never open the notice or choose and stays "Anonymous" for good, occupying a place and a `ranked_total` slot.
  evidence: Review pass 1 of 30-6 (2026-11-23). The eligibility rule `role is distinct from 'support'` is the epic's literal text (epics.md Story 30.6) and is pinned in `leaderboard_ranking.test.sql`. The alternative is `role = 'member'` only (one WHERE clause in `gym_leaderboard` plus the pinned test), which would also change `ranked_total`. Not changed without the owner's yes.

## Deferred from: code review of spec-30-6-gym-leaderboard-and-anonymous-choice (2026-11-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-30-6-gym-leaderboard-and-anonymous-choice.md`
  summary: Extra consequence for the staff-eligibility owner decision above: a staff row with counted visits is a permanent "Anonymous" row that also counts toward `ranked_total` and the fewer-than-3 rule, so a gym with two members and a visiting owner reaches "3 ranked" and shows the two members' names (the threshold is met by someone who can never choose).
  evidence: Re-raised by Blind Hunter in review pass 2. `0188_gym_leaderboard.sql` `eligible` CTE (`role is distinct from 'support'`) feeds `summary.total` and the `s.total >= 3` branch. Same one-WHERE-clause fix as the entry above (`role = 'member'`), which would also change `ranked_total`; not changed without the owner's yes.

## Deferred from: code review of spec-31-1-streak-shields-and-comeback (2026-11-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-31-1-streak-shields-and-comeback.md`
  summary: A member whose every visit day is voided keeps their effective week and comeback facts (stale streak, Shields and comeback card), because `settle_engagement` returns before evaluating when `member_visit_days` is empty.
  evidence: Pre-existing early return from 0185/0189 (week facts are equally stale); `rebuild_engagement` would return an empty state, so derived and rebuild differ for that member. Unverified how often a member loses all visits; settle by withdrawing facts when no visit day exists would close it.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-1-streak-shields-and-comeback.md`
  summary: The guarded day-path step in `settle_engagement` is a placeholder: `engagement_day_reservation` is always called with `p_week_missed = false`, `daily_run_ends` is ignored, and `day_shield` facts are inserted once with no revision or `withdrawn` and no effect on the fold's `shields_held`. Close before the daily streak (FR-221) turns `engagement_daily_streak_enabled()` on.
  evidence: Inactive while the guard is false (pgTAP pins the rule and the inactive path); the daily-streak story must define a broken daily run and fold `day_shield` facts into the Shield count.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-1-streak-shields-and-comeback.md`
  summary: Changing `shield_every_weeks`, `shield_cap`, `comeback_visits` or `comeback_window_days` after week facts exist makes later corrections re-decide history with the new numbers, and sets no dirty mark; there is no snapshot or refusal as proposed for `goal_default`.
  evidence: The fold reads the config live (`private.engagement_shield_params()`); recorded in decisions.md as "the operator should not change them". Unverified: the operator has not changed them. Close before the operator is given a UI to edit these values.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-1-streak-shields-and-comeback.md`
  summary: `private.engagement_fold_weeks` is no longer called by `engagement_fold` or the 0190 derived and rebuild functions but is still pinned by `engagement_fold`, `engagement_facts` and `engagement_isolation` tests; two run arithmetics exist (its `saved` does not decrement held).
  evidence: grep of 0190 shows no call; tests at `engagement_fold.test.sql:47,140-145`, `engagement_facts.test.sql:191`, `engagement_isolation.test.sql:79` reference it. Drop it and point those tests at `engagement_shield_walk` in fact mode.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-1-streak-shields-and-comeback.md`
  summary: Dismissal and one-time restored recording in `use-home-engagement.ts` are verified by source-text assertions only; extract the reducer and the record-once decision into `shieldView.ts` or `shieldNotices.ts` and unit test them.
  evidence: The repo has no hook test harness (no `renderHook`); a mutant that deletes the `setShieldSeen` update still passes `weeklyRing.source.test.ts`.

## Deferred from: implementation of spec-31-2-streak-reminder-n-08 (2026-11-24)

- source_spec: `_bmad-output/implementation-artifacts/spec-31-2-streak-reminder-n-08.md`
  summary: A run of `run_engagement_reminder_job` in which members failed is a `success` row whose `error` column holds 'n of m member(s) failed; first: <error>', but `job-runs-alert.sql` watches `status` only, so a run in which every member fails still reads green; the whole-run failure row is the only alert path.
  evidence: The count is now in the row (reviewed 2026-11-24); alerting on a non-null `error` of a success row, or a failed-count column, would close it if a systematic sender failure ever matters.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-2-streak-reminder-n-08.md`
  summary: The job's own epoch and gym-local-date guard is not observable behind the state view (the view is already off while the epoch is NULL or after the member's week), so no pgTAP case fails if it is removed; its only effect is skipping a per-member view read in a dark area.
  evidence: Mutant run 2026-11-24: removing `private.gym_today(g.id) >= c.release_week_start` leaves `engagement_reminder.test.sql` green. Cost, not correctness; `explain` of the selection on a large dark deployment would settle whether it matters.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-2-streak-reminder-n-08.md`
  summary: The Profile Streak reminder row's wiring (handler arguments, retry-path assignments, failed-save toast) has no behavioural test.
  evidence: Review pass 1, Verification Gap layer. The repo has no component or hook render harness (same gap as the 31-1 hook entry); the decidable logic is in `lib/streakReminder.ts` and tested. Closes when a harness exists or the handler's decisions are extracted further.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-2-streak-reminder-n-08.md`
  summary: Per-tick cost of `run_engagement_reminder_job` at large member counts is unmeasured (UNVERIFIED medium): every non-at-risk member of every window gym reads `engagement_state_view` on each of the 12 ticks, in one transaction, with no batch cap.
  evidence: Review pass 1, Blind Hunter. Spec Design Notes decided "no bound"; read-only savepoints take no xid, so the subtransaction-cache concern does not apply. What would settle it: time one tick on a seeded gym of about 10,000 members (explain of the selection plus the view read per member); if it nears 15 minutes, add a per-gym transaction or a cheap at-risk prefilter.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-2-streak-reminder-n-08.md`
  summary: `scripts/ci-local.sh` does not clean the pending `@fixture.gymos.test` rows the landing e2e leaves in `email_outbox`, so after a few e2e runs `support_payment_connection.test.sql` test 105 fails (`claim_email_outbox(50)` never reaches its row).
  evidence: 2026-11-24, 31-2 ci-local run 2: 103 pending fixture rows (69 takedown, 34 lifted) in the local DB; deleting them made the full run GREEN. The same script already cleans orphaned `gym_page_*` audit rows (`clean_orphaned_page_audit_rows`); a matching `delete from email_outbox where recipient_email like '%@fixture.gymos.test'` before the pgtap stage would close it. Also: static fails after an e2e run until the gitignored `apps/dashboard/playwright-report` is removed (already a known trap).

## Deferred from: implementation of spec-31-3-badge-shelf-and-share-image (2026-11-24)

- source_spec: `_bmad-output/implementation-artifacts/spec-31-3-badge-shelf-and-share-image.md`
  summary: The three catalog keys that name "4 weeks" literally (`engage.badges.weeks4`, `engage.badges.locked.weeks`, `engage.badges.locked.weeksProgress`) copy the Shield interval, which is the operator-tunable `platform_engagement_config.shield_every_weeks` (4 today).
  evidence: The UX catalog pins them byte for byte, so `engage.test.ts` exempts exactly these three keys from its no-literal-config-count check. The server clamps `weeks_progress` to `shield_every_weeks - 1`. If an operator ever changes the interval, the badge name and these two lines are wrong until the keys become `{{count}}` placeholders (`get_my_badges` would also need to return the interval).
- source_spec: `_bmad-output/implementation-artifacts/spec-31-3-badge-shelf-and-share-image.md`
  summary: The share file is deleted when `Sharing.shareAsync` resolves; on Android a target app may read the file after that.
  evidence: Not checkable without a device (the story's manual check, step 9). If a target shows an empty or missing image, drop the immediate delete on Android and rely on the sweep that already runs before the next share (`runShareFlow` calls `cleanLeftovers` first), keeping the "no image persists" rule only up to the next share.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-3-badge-shelf-and-share-image.md`
  summary: `private.backfill_badges()` stays installed after the release back-fill ran, EXECUTE revoked from every client role.
  evidence: Kept so pgTAP can prove a second run inserts nothing; it is idempotent and harmless. A clean-up migration may drop it after one release.

- source_spec: `_bmad-output/implementation-artifacts/spec-31-3-badge-shelf-and-share-image.md`
  summary: On Android the share temp file is deleted as soon as `Sharing.shareAsync` resolves, which may be before the target app has read it.
  evidence: Maybe-false, unverified (review pass 1, EH and BH). It depends on when expo-sharing resolves on Android and only a device build shows it; the owner's device check (steps 5, 6, 9 in the spec's Implementation Notes) is the settling test. If a target shows an empty image, leave deletion to the next share's leftover sweep on Android.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-3-badge-shelf-and-share-image.md`
  summary: The share flow's real adapters (cache sweep predicate, delete guard, view-shot capture size) are covered only by source-text assertions and fakes.
  evidence: The repo has no render harness (spec decision). Nothing automated shows that the PNG is exactly 1080 by 1920 or that only `gymos-share-*.png` files are swept; the device check is the planned proof (review pass 1, VG and BH).
- source_spec: `_bmad-output/implementation-artifacts/spec-31-3-badge-shelf-and-share-image.md`
  summary: A badge share image opened offline right after a cold start has no gym name, logo or calendar, because `use-share-context` reads them over the network each time and nothing is cached on disk.
  evidence: The image is still built and shared (the acceptance criterion holds), and within a session `getGymBranding`'s last-good name covers it. Caching branding and the month's lit days with the badge copy would close it (review pass 1, BH).

## Deferred from: code review of spec-31-3-badge-shelf-and-share-image (2026-11-24)

- iOS may present the OS share sheet behind, or fail to present it from, the React Native `Modal` that holds the badge detail sheet [apps/mobile/src/components/BadgeDetailSheet.tsx]. Maybe-false, would be medium if true; settled only by the owner's iOS device check (added to its steps). Fix if it fails: close the sheet before `shareAsync`.
- Share tapped before `useShareContext` reads resolve, or offline from a cold start, produces an image with no gym name, logo, caption or calendar while the button looks normal [apps/mobile/src/hooks/use-share-image.ts, use-share-context.ts]. Extends the earlier cold-start entry. Options for the owner: disable Share until the context is ready, a bounded wait like the logo's, or cache branding and lit days on disk.
- `cleanLeftovers` removes every `gymos-share-*.png` before each share, including one a previous target may still be reading [apps/mobile/src/lib/shareFlow.ts]. Same unverified Android timing as the existing delete-after-share entry; an age-based sweep would serve both. Settled by the device check.
- At pixel ratios such as 2.625 the capture size rounds to whole logical points, so the PNG can be about 1079 by 1919 rather than exactly 1080 by 1920 [apps/mobile/src/lib/shareImage.ts:22-25]. Known; only the device check shows the real output.

- source_spec: `_bmad-output/implementation-artifacts/spec-31-4-streak-tab-and-progress-move.md`
  summary: Only the Streak tab label is localised; Home, Check In, Classes and Profile stay hard-coded English, so the French tab bar is mixed.
  evidence: apps/mobile/src/components/app-tabs.tsx labels are literals (pre-existing); the new Streak label uses `engage.streak.tab`. Localising the whole bar is its own change (needs keys and parity).
- source_spec: `_bmad-output/implementation-artifacts/spec-31-4-streak-tab-and-progress-move.md`
  summary: Home and the Streak screen each run `useHomeEngagement`, so a session makes two engagement reads and settles, and the Streak screen's `useCalendar` makes a third (`getMyEngagement` on every focus); on a dark gym these still run (the first read is what turns the gate on, the calendar and board loads are not needed).
  evidence: settle is idempotent so it is accepted in the spec's Design Notes. The hidden-tab part of this entry is moot: the owner decided on 2026-11-24 that the Streak tab is never hidden (five tabs in every state, no navigator remount from a server flag), so no hidden screen exists. Check Metro/Kong logs on a dark gym with `epoch.mjs off` if the extra read matters.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-4-streak-tab-and-progress-move.md`
  summary: The gate wiring (use-home-engagement outcome call, tab layout bind and reset) and the Streak hub conditionals are pinned by source text only; no hook or component render harness exists.
  evidence: no testing-library in apps/mobile; the reducer and store are behaviour-tested in engagementGate.test.ts. Medium if the wiring broke (a cold-start member whose gym is on would see the Streak screen's off line until a later read, and no Home streak line); close it when a render harness is added.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-4-streak-tab-and-progress-move.md`
  summary: `useBadgeRows` re-reads on the hub's pull to refresh through a `void reloadToken` identity trick; pull to refresh does not await the badge count and bumps it even offline.
  evidence: apps/mobile/src/hooks/use-badges.ts and streak/index.tsx handleRefresh; a `refresh()` that returns a promise (like useCalendar) is the clean fix, best done with a hook test.
- source_spec: `_bmad-output/implementation-artifacts/spec-31-4-streak-tab-and-progress-move.md`
  summary: The Home streak line row has an accessibility label equal to its text and no hint that it opens the Streak tab.
  evidence: apps/mobile/src/components/HomeStreakLine.tsx; a hint needs a new locale key with EN/FR parity, left for an accessibility pass.

## Deferred from: epic 32 closure code review (2026-11-30)

Each entry is carried into the acceptance criteria of the story it names (epics-mobile-revamp.md), per the Epic 22 retro rule on deferrals that name a later story. Report: `_bmad-output/implementation-artifacts/epic-32-code-review.md`.

- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 34.1
  summary: DECLINED 2026-12-01 in 34-1 (neither expo-router 58 NativeTabs nor react-native-screens 4.30 exposes a tab-switch transition option; the Fill glyphs of the five tabs are now drawn, docs/decisions.md 34.1). Was: the tab switch is a fade under Reduce Motion (Story 32.8 covered only the root Stack, native tab switches were not); the Fill weight of the Phosphor glyphs is used for the selected tab, or its paths are dropped from the generated file (32.7 ships 46 Fill paths nothing draws yet).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 34.1 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 34.4
  summary: PARTLY CLOSED 2026-12-01 by 34-4 (the hero headline, Check In title and permission face carry the header role; the shared `Text` variants are unchanged, so each later screen story adopts it where it uses a title; docs/decisions.md 34.4). Was: the title, headline and heading variants of `Text` carry the header role where a screen adopts them (32.3).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 34.4 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 34.5
  summary: CLOSED 2026-12-01 by 34-5 (createToastTimer in lib/toastTiming.ts with fake-timer tests, Sentry report outside a host, queue rules; Banner Got it follows the tertiary rule through textActionLook; GymLogo failure cleared on foreground; branding cache with generation guard, normaliseHex; docs/decisions.md 34.5). Was: the timer state machine of `Toast` (arm, pause, resume, close) moves into `lib/toastTiming.ts` with fake-timer tests, `useToast()` outside a `ToastHost` is not silent in production, and the identical-message drop and the queue limit of three are specified in the story text (32.10); Banner "Got it" is the tertiary `Button` or follows its rule (underline only under Increase Contrast, press feedback) (32.10); the gym logo does not latch hidden after one transient failure (32.11 `GymLogo` `failedUri`); the gym accent: a failed colour fetch is not cached as the platform accent for the whole session (retry on foreground), a sign-in to the same gym does not show the previous session's colour until the new fetch lands, and a colour with whitespace, #RGB shorthand or alpha is handled or rejected on purpose (32.6).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 34.5 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 34.6
  summary: CLOSED 2026-12-01 by 34-6 (screenStateOf returns refreshFailed and empty on a reload with no data, retrying keeps the error face, Skeleton default label and clamped pulse; docs/decisions.md 34.6). Was: `screenStateOf` signals a failed refresh after a first load, a reload of an empty list shows the skeleton or the empty state (not nothing), and the `ErrorFace` retry spinner is reachable (32.10); `Skeleton` takes its accessibility label from the catalogue by default and a load that outlasts the three pulses has a stated state (32.10).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 34.6 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 34.8
  summary: CLOSED 2026-12-01 by 34-8 (useFinitePulse brackets, openSettingsSafely for PermissionNotice and Check In; docs/decisions.md 34.8). Was: the scanner bracket loop stops after three cycles or five seconds through the shared finite pulse (32.8 froze it); `PermissionNotice` handles a rejected `Linking.openSettings()` (32.10).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 34.8 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 34.9
  summary: CLOSED 2026-12-01 by 34-9 and the Epic 34 closure review (focusElement on AccessibilityInfo.sendAccessibilityEvent, per-platform a11y tests, the celebration screen moved to focusElement; docs/decisions.md 34.9). Was: `announce` and `focusElement` are tested per platform with a mocked `Platform`, and `focusElement` stops using the deprecated `findNodeHandle` path or records why not (32.8).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 34.9 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 35.3
  summary: CLOSED 2026-12-01 by 35-3 (`cornerMarksVisible(cellSize)` false below 32 and `cornerMarkBoxes(cellSize)` in `lib/calendarLayout.ts`; the glyphs are 12 pt, the star 14 pt; a test pins that no two marks overlap at 32 and above; docs/decisions.md 35.3; numeral clearance at 290 wide is a device check, Story 38.1). Was: the calendar corner glyphs (16 pt after 32.7) do not overlap each other or the day numeral in the narrowest cell: hidden or smaller below a cell width of 32 (32.7).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 35.3 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 35.4
  summary: CLOSED 2026-12-01 by 35-4 (the component is unchanged; `lib/ui/structure.source.test.ts` proves every `<StatNumeral` outside `components/ui` and `dev/DesignCheck.tsx` passes `spoken=`, with a positive control, and was run once against a call without it. Today there is no caller: the Streak numeral is the count-up of Story 34.4, not `StatNumeral`; docs/decisions.md 35.4). Was: `StatNumeral` applies the Story 32.8 spoken form itself, or a test proves every caller passes it (32.11).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 35.4 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 36.2
  summary: CLOSED 2026-12-02 by 36-2 (`SegmentedControl` takes `label`, the container name joined to each option's position hint, and `AppearanceControl` and the Language control pass it; `labelRepeatsState` flags a state word only first, last or after turn, switch, toggle, mettre or activer, and `SwitchRow` warns once per label; the off thumb measured 3.68 light and 3.53 dark so no deviation is declared and `switchSpec.test.ts` floor rose from 1.5 to 3; `FocusRing` takes `inside` and a `ListRow` draws its ring inside; `ListRow` takes `disabled`; docs/decisions.md 36.2). Was: `AppearanceControl` has an accessible name tying it to its heading (32.5); `SwitchRow` warns once and only for a leading or trailing state word (it flags "Reminders on rest days" today), and the off-state thumb is at 3:1 against its track or the 1.5:1 is recorded as a declared WCAG deviation (32.9); `FocusRing` is inset on a full-bleed `ListRow` so it is not clipped at the screen edges, and `ListRow` has a disabled state (32.9, 32.11).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 36.2 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 36.3
  summary: CLOSED 2026-12-02 by 36-3 (`BottomSheet` takes `avoidKeyboard`, `fullHeight` and `footer`, with `sheetSize` and `sheetKeyboardBehavior` pure and tested; the toast rule is written in `sheetSpec.ts` and tested against `toastDurationMs` (a sheet closes and raises its toast in the same tick, a failure it must show while open is a `Banner`), and the shared `ToastHost` is now mounted once at the root; `BackControl` draws a `text-tertiary` glyph when disabled; docs/decisions.md 36.3; the keyboard on a device is a Story 38.1 check). Was: a `BottomSheet` that holds a field is not covered by the keyboard (avoidance, or the rule that a sheet cannot host an input is written down and tested), a toast raised while a sheet is open is seen, and `BackControl` has a disabled look for the save in flight (32.10, 32.11).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 36.3 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 36.11
  summary: `AmountText` takes the real unit width (`unitEm`), derives its digit and separator counts from `value`, exposes one joined accessibility label for amount and unit, and uses the `fits` result of `amountFit` (32.3).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 36.11 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 37.1
  summary: the onboarding `Stack` is a fade under Reduce Motion (32.8 covered the root Stack only).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 37.1 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 37.5
  summary: `FormFrame` takes a `keyboardVerticalOffset` and does not double-adjust with `automaticallyAdjustKeyboardInsets` under a navigation header (32.9); a blur-time `Input` error is announced on iOS, where live regions do not exist (32.9).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 37.5 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 38.3
  summary: the hex-literal rule also catches named colours, `hsl()`, `PlatformColor` and `0x` numbers, and its ratchet counts literals, not files (32.2); `buttonSpec.scale` and `segmentedSpec.ring` (tested, never used) are used or removed, and the "no opacity-based disabled styling" source test catches an opacity on a separate line (32.9); `generate-icons.mjs` rejects a glyph whose viewBox is not 0 0 256 256 and a duplicate name (32.7); the owner decides web: `animated-icon.web.tsx` was deleted while the `web` script and the `app.json` web block remain, so web would render the native splash overlay; either drop web or restore a stub (32.12); `apps/mobile/README.md` is no longer the Expo starter text (32.12).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 38.3 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 38.5
  summary: an in-app licences or credits surface carries the Phosphor MIT notice for the shipped binary (the notice for the repository is `apps/mobile/THIRD_PARTY_NOTICES.md`) (32.7).
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 38.5 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-code-review.md`
  closes_in: Story 38.6
  summary: `perf:bundle -- --check` fails when a sentinel string only `src/dev/DesignCheck.tsx` contains is found in the exported Hermes bundle, shown to fail against a bundle that holds it (the import test proves the source, not the bundle) (Epic 32 review); the planned deltas are added with `sumPlannedDeltas` and the estimates still null (`34.1-tab-icons`, `38.3-unused-deps`, `light-assets`) are measured first; the device numbers of Story 32.1 are in `baseline.json`.
  evidence: found by the Epic 32 closure review and verified against the code at aef6f407; carried into the Story 38.6 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-32-device-test.md`
  closes_in: Story 38.1 (checklist) and Story 38.6 (numbers)
  summary: Epic 32 phone-pass rows that need the real app, not Expo Go, are done once at the end of the revamp (owner decision, 2026-11-30): A11 and A12 (cold-start flash, splash and first screen), D (TalkBack), E3 (gym switch), E5c and E5d (at-risk hint), and the Story 32.1 device numbers from a build of the tag `perf-baseline-32-1`.
  evidence: results table of epic-32-device-test.md; the tag points at 7d0dc274; carried into the Story 38.1 and 38.6 acceptance criteria.
- source_spec: `_bmad-output/implementation-artifacts/epic-33-context.md`
  closes_in: Story 38.1 (checklist), Story 36.2 (Profile line)
  summary: The Profile "Version" line half is CLOSED 2026-12-02 by 36-2 (`profile.version`, `appVersion()` in the hook, `ProfileVersionLine`, omitted when blank); the phone checks stay with 38.1. Epic 33 phone checks that need Hermes or a real build (French decimal comma, the platform minus sign and the "+" on a gain, the date patterns on the weakest Android, the "v1.9" labels of both web apps on the release build); the mobile Profile "Version" line and its catalogue key are Story 36.2; `appVersionDefaults.ts` has no consumer or test until then.
  evidence: Epic 33 closure review, 2026-11-30; carried into the Story 38.1 and 36.2 acceptance criteria.

- source_spec: `_bmad-output/implementation-artifacts/epic-34-context.md`
  closes_in: Story 38.1
  summary: Epic 34 closure review (2026-12-01), left on purpose: the frozen Check In scan flow moved verbatim from the old checkin.tsx and keeps its old gaps (no try/catch around the scan awaits so a throwing `validateGymToken` or `recordCheckIn` leaves `processingRef` and `validating` stuck until refocus; `isConnected` is read from the render closure after the awaits so the "connectivity flag has not caught up" fall-through to the offline path cannot run; leaving the tab mid-scan does not reset `validating`, `flash` or `success`, so a stale success overlay can wait for a tap; `resetScanning` does not clear the flash timer). Fix in a behaviour story with the scan tests, not in a presentation epic.
  evidence: Edge Case Hunter and Blind Hunter on the combined diff of 34.1 to 34.9; verified as pre-existing by comparing the hook with the baseline checkin.tsx.
- source_spec: `_bmad-output/implementation-artifacts/epic-34-context.md`
  closes_in: Story 38.1
  summary: Epic 34 closure review (2026-12-01): Home's gym name and logo come only from the cached `gyms` read, which is retried when the app returns to the foreground; a failed read at launch is not retried by pull to refresh or tab focus (the old live read in `loadHome` would have shown them). Expose a refetch from the provider and call it from `loadHome` when the branding is the platform default if the device pass shows it matters. Also check on a device: the launch overlay hides the native splash on its first layout, not when the mark has drawn (a blank dark frame is possible), and nothing recovers if the guard never opens.
  evidence: four reviewers named the first item; the second is a device-only risk of Story 34.2; both recorded in docs/decisions.md.
- source_spec: `_bmad-output/implementation-artifacts/epic-34-context.md`
  summary: Epic 34 closure review (2026-12-01): hook and component glue has only source-text pins because the mobile suite has no component renderer: the success-overlay timer clear on tap-dismiss and the screen-reader duration read from a ref, the foreground retry wiring of the branding read (`useOnForeground` and the effect dependency), and the Check In announce and focus effect (now a pure plan, tested). Add a hook renderer (or extract small pure controllers like `createToastTimer`) if one is introduced.
  evidence: Verification Gap reviewer on the combined diff; each item demonstrated by a one-line change that keeps every pure test green.
- source_spec: `_bmad-output/implementation-artifacts/epic-34-context.md`
  summary: Epic 34 closure review (2026-12-01): Home recent-activity amounts say FCFA whatever the stored currency (`formatFcfa`, as the story requires; the payments column defaults to XAF and `history/index.tsx` still prints the row's own currency word). Revisit if a gym can be paid in another currency.
  evidence: Acceptance Auditor and Edge Case Hunter on the combined diff.
- source_spec: `_bmad-output/implementation-artifacts/epic-34-context.md`
  summary: Epic 34 closure review (2026-12-01), environment: the full local CI run on 2eea6ea9 was not green. static failed only on seven load-sensitive `scripts/landing-gate` removal timing tests (1 s bounds) and layout on two Chromium timeouts (600 s) and e2e on the dashboard web server start (300 s) while the host load average was above 20 (VS Code server probing in a loop, 4 cores); pgtap failed on `class_slot_editor.test.sql` test 115 ("every session of a class that was just regenerated matches its slots", have false) although this epic changed nothing under `supabase/` (probably date dependent, first seen on 2026-12-01). Rerun the full gate on a quiet machine before any merge, and look at the pgtap test.
  evidence: logs in /tmp/ci-local-logs at the time; `git diff d7e5e59e HEAD --stat -- supabase` is empty.

## Deferred from: build of spec-35-3-calendar-month-grid-month-bar-and-the-visits-screen (2026-12-01)

- source_spec: `_bmad-output/implementation-artifacts/spec-35-3-calendar-month-grid-month-bar-and-the-visits-screen.md`
  summary: the calendar's "Updated {time}. Refresh" row shows only the Refresh action: `hooks/use-calendar.ts` holds no load time and Story 35.3 may not change it (same as Classes in 35.2). Add a `loadedAt` to the hook's result and pass it as `updatedAt` to `RefreshRow` in `app/calendar.tsx`.
  evidence: `app/calendar.tsx` renders `<RefreshRow onRefresh refreshing />` with no `updatedAt`; `RefreshRow` draws the time only when it is passed.
- source_spec: `_bmad-output/implementation-artifacts/spec-35-3-calendar-month-grid-month-bar-and-the-visits-screen.md`
  summary: the spine's "Visited at 8:14 AM" day-detail line is not built: `services/visitDays.ts` returns days only, with no visit time, and adding one would be new data.
  evidence: `my_visit_days` returns `visit_day` and `milestone`; the detail row shows `view.detail` (the date and the state sentence).
- source_spec: `_bmad-output/implementation-artifacts/spec-35-3-calendar-month-grid-month-bar-and-the-visits-screen.md`
  summary: the calendar's list fallback threshold is the epic's 130% (`FONT_SCALE_STACK`), while `lib/a11y.ts` documents `FONT_SCALE_LIST` (1.95, UX-DR155) as "above this the calendar grid becomes the list". The two disagree; the owner picks one. To follow `a11y.ts`, change the single call in `calendarShowsList` (`lib/calendarLayout.ts`) to `fontScale > FONT_SCALE_LIST` and its test.
  evidence: `calendarShowsList` in `lib/calendarLayout.ts`; `FONT_SCALE_LIST` in `lib/a11y.ts` line 36.
- source_spec: `_bmad-output/implementation-artifacts/spec-35-4-streak-tab-the-streak-numeral-the-weekly-ring-and-the-goal-row.md`
  closes_in: Story 38.1
  summary: Streak tab (35.4) has no "Updated {time}. Refresh" row and the streak numeral does not count up again on a pull to refresh: `useHomeEngagement` holds no load time (frozen) and the count-up runs once per mount (`runKey` default). Decide on the device whether either is wanted; a load time would need a hook change, the replay a `runKey` from the screen.
  evidence: left deliberately by Story 35.4 (presentation only; `hooks/use-home-engagement.ts` is not edited).
- source_spec: `_bmad-output/implementation-artifacts/spec-35-4-streak-tab-the-streak-numeral-the-weekly-ring-and-the-goal-row.md`
  closes_in: Story 38.1
  summary: The Streak goal row reads "Goal: 3 days" (the existing `engage.ring.goalLabel` through `view.goalButton.label`), not the epic's example "Weekly goal: 3 days". No new key and no wording change were made in a presentation story; the owner decides on the device whether to change the wording (one key in both catalogues, and `weeklyRing.test.ts` pins it).
  evidence: Story 35.4 acceptance criteria example text versus `lib/weeklyRing.ts` `goalButton.label`.
- source_spec: `_bmad-output/implementation-artifacts/spec-35-4-streak-tab-the-streak-numeral-the-weekly-ring-and-the-goal-row.md`
  closes_in: Story 35.5
  summary: CLOSED 2026-12-01 by 35-5 (the next-Shield line is a `Text` `body-small` in `text-secondary`; `lib/epic35Screens.source.test.ts` pins that none of `WeeklyRingCard.tsx` and the five Shield files imports `ThemedText`, and was run once with `ThemedText` restored in the comeback card to see it fail; docs/decisions.md 35.5). Was: `WeeklyRingCard.tsx` `ShieldArea` still draws its next-Shield line with `ThemedText` (Story 35.4 left the Shield area untouched on purpose); Story 35.5 restyles it and removes the last `ThemedText` from that file.
  evidence: Story 35.4 file scan.
- source_spec: `_bmad-output/implementation-artifacts/spec-35-5-streak-tab-shield-row-and-sheet-notice-banner-and-comeback-card.md`
  closes_in: Story 38.1
  summary: The Shield row has no skeleton of its own (while the ring is loading or has failed the section draws nothing, so a line flashing for members who hold no Shield is avoided), and the 32 pt shield glyph sits first in the sheet body, below the shared title row, not in the title row as the spine's picture suggests (the shared `BottomSheet` owns the header). The owner decides on the device whether either should change.
  evidence: `ShieldArea` in `components/WeeklyRingCard.tsx` (drawn only for `view.kind === 'card'`) and `components/ShieldExplainerSheet.tsx`.

## Deferred from: build of spec-35-6-streak-tab-leaderboard-standing-calendar-block-badges-row-and-section-order (2026-12-01)

- source_spec: `_bmad-output/implementation-artifacts/spec-35-6-streak-tab-leaderboard-standing-calendar-block-badges-row-and-section-order.md`
  closes_in: Story 38.1
  summary: The Streak tab's Refresh row shows only the "Refresh" action, not "Updated {time}": `useHomeEngagement`, `useHomeLeaderboard`, `useCalendar` and `useBadgeRows` hold no load time and Story 35.6 may not change them (same as Classes in 35.2, Calendar in 35.3 and the Streak hero in 35.4). Add a `loadedAt` to the hooks' results (or one on the screen set in `handleRefresh` and `loadRing`) and pass it as `updatedAt` to `RefreshRow`.
  evidence: `app/(tabs)/streak/index.tsx` renders `<RefreshRow onRefresh refreshing />` with no `updatedAt`; `lib/epic35Screens.source.test.ts` pins it.
- source_spec: `_bmad-output/implementation-artifacts/spec-35-6-streak-tab-leaderboard-standing-calendar-block-badges-row-and-section-order.md`
  closes_in: Story 38.1
  summary: Owner wording call: the standing row's error face reads the existing `engage.leaderboard.title` ("Leaderboard") as its title and `engage.leaderboard.error.short` ("Couldn't load. Tap to retry.") as its body beside the shared "Try again" button, so the body still says "Tap to retry" next to a button. Changing the sentence is one key in each catalogue and a retarget of the `leaderboardView.test.ts` value, so it was left.
  evidence: `buildHomeCardView` error kind; `components/LeaderboardHomeCard.tsx` renders `<ErrorFace title={view.title} body={view.text} onRetry={onRetry} />`.
- source_spec: `_bmad-output/implementation-artifacts/spec-35-6-streak-tab-leaderboard-standing-calendar-block-badges-row-and-section-order.md`
  closes_in: Story 38.1
  summary: The Streak tab's side margin moved from 24 pt (`Spacing.four`) to the 20 pt `screen-margin` for the title, the hero block and the Refresh row, so the shared `ListRow` (which insets its own 20) lines up with them; the calendar's cells are 33 pt at 290 wide (34 with the old 16 pt inset). Check on a device at 360 and 290 wide that the 24 to 20 change and the 33 pt cells look right.
  evidence: `app/(tabs)/streak/index.tsx` styles (`top`, `margin`); `calendarCellSize(290, 20)` in `lib/calendarLayout.test.ts`.
- source_spec: `_bmad-output/implementation-artifacts/spec-35-6-streak-tab-leaderboard-standing-calendar-block-badges-row-and-section-order.md`
  closes_in: Story 38.1
  summary: The badges row has no loading or error face: `useBadgeRows` is silent (null for loading, none and failed alike), so while the rows are unknown the row reads "Badges" and `/badges` owns the loading, empty and error states. French for `engage.streak.badgesRow.some` ("{{n}} badges sur {{total}}") and `.none` ("Votre premier badge est à une visite") needs a native read.
  evidence: `badgesRowTitle(null, t)` returns `engage.profile.badges.row`; `lib/badgesView.test.ts`.

## Deferred from: build of spec-35-8-weekly-goal-the-goal-sheet (2026-12-01)

- **The goal sheet's failed-load body names the wrong noun (owner copy call).** The face reuses `profile.errorLoadFailed` ("Couldn't load your profile. Check your connection and try again."), the copy as today, though the sheet loads a goal. A new `engage.goal.loadError.body` key in en and fr is the whole fix; not added here because the story keeps the copy as is.
- **Goal sheet device checks (Story 38.1):** the JS grabber over the native sheet (position, and swipe down still dismisses); focus on the title on open and back on the opener after close (the platform's return, no ref crosses routes); Save reachable at the 60% detent with French copy and two rows; one row at 412 wide and two at 360; 200% font; the selected pill on a pale and a dark gym colour; offline and failed-save states. French for `engage.goal.grabber` and `engage.goal.loadError.title` needs a native read.

## Deferred from: build of spec-35-9-badges-hero-tile-shelf-and-detail-sheet (2026-12-01)

- **"Updated {time}" half of the badge shelf's Refresh row.** The row shows the Refresh action alone: no hook holds a load time and `hooks/use-badges.ts` may not change in this story. Exposing a `loadedAt` from the hook and passing it as `updatedAt` is the whole fix (as in 35.2 to 35.7).
- **iOS share sheet over the `Modal` (Story 31.3 item, still open for the device pass).** The detail sheet is now the shared `BottomSheet`, itself a `Modal`; whether `Sharing.shareAsync` presents over it on a real iPhone is unproven. If it does not appear, close the sheet before `shareAsync`.
- **No offline note when a connected read failed and kept its copy.** The offline banner follows `useOfflineSync().isConnected`; `useBadges` does not say that a live read failed and the device copy stayed, so that case shows tiles with no note.
- **Badge shelf device checks (Story 38.1):** Light and Dark, English and French, 0, 1 and 5 earned (`scripts/epic30-31-qa` personas), pale and dark gym colour, 100% and 200% font (one column above 130%); hero name wrapping at 360 wide; the end-top dot in a right-to-left check if one exists; the sheet's focus on the title and back on the tile, Android back, Share on a real iPhone and Android. Sheet slide and swipe feel on the weakest phone moves to Story 38.6. French for `engage.badges.errorTitle`, `errorBody` and `offline.banner` needs a native read.

## Deferred from: build of spec-35-10-milestone-celebration-screen (2026-12-02)

- **The stock backdrop image and its licence (owner).** `components/celebrationBackdropImage.ts` is `null`: no image file ships and the screen is on plain `background`. To add one the owner chooses it, records its licence (FR-266, UX-DR35 image 2), and supplies it already treated as a single-colour duotone in `brand-navy` (grey to navy; the app does not filter at run time); the owner then approves the image, its duotone and its look under the 75% scrim on a device in both themes. If the licence is not cleared the screen stays plain.
- **Share-path colours for Story 35.11. CLOSED in 35-11 (2026-12-02).** `CelebrationMiniMonth` takes `colors` but still falls back to the theme and the raw gym accent when none is passed, because `ShareImageComposition.tsx` is not edited here. 35.11 passes the dark token set from the composition and removes the fallback and the two theme hooks (its source test asserts the share path does not read the theme-following hook).
- **Screen-reader repetition on the celebration.** The numeral carries the bare number as its static label, then the unit, then the headline ("30 visits"). If the device pass finds it repetitive, hide the unit or give the numeral group one label; no logic is involved.
- **The numeral's Reduce Motion read is the shared store's.** `CountUpNumeral` follows `hooks/use-reduce-motion.ts`; the route's own first-frame read (`reduceMotionFrom`) gates when the screen shows. Both read the same system setting; a device check with Reduce Motion toggled just before the milestone confirms the numeral never starts counting and then snaps.
- **Celebration device checks (Story 38.1):** Light and Dark, English and French, 200% font (numeral on one line, screen scrolls, mini month hidden from 130%), Reduce Motion on, with and without a gym logo and with a pale and a dark gym colour on the lit days, with the stock image if approved; Keep going, See your badges and Android back each close it once; tertiary link reachable at 48 on Android. Count-up and fade feel on the weakest phone moves to Story 38.6. No French string is new.

## Deferred from: build of spec-35-11-share-image-fixed-dark-composition (2026-12-02)

- **Share image device checks (Story 38.1).** Share a milestone (7, 30, 100) and a badge from a Light-theme phone and from a Dark-theme phone, in English and French, with and without a gym logo, with a pale and a dark gym colour on the lit days and the glyph box; confirm both images are dark and identical across the two phones, the French milestone line wraps without clipping, the logo (up to 120, unclipped on `surface-raised-dark`) never pushes the month or caption off the 640 pt composition (a six-week month is the tightest), and no member name, phone, email, payment figure or GymOS mark appears. Repeat with large device text, Bold Text and Increase Contrast on: the image must not change. The shared PNG is 1080 by 1920.
- **The logo shape changed.** The image's logo was a clipped 48 pt circle; it is now the shared unclipped look (`contain` on `surface-raised-dark`, radius `sm`, up to 120). If the owner prefers the circle on the share image only, it is one style in `components/ShareImageComposition.tsx` and one constant in `lib/shareImageStyle.ts`.
- **The logo budget is an estimate.** `shareLogoSize` budgets the headline at two lines and the caption at three, so an extreme gym name that wraps the caption to four lines could still push the stack past 640 on a device. Nothing clips the middle today (the column is centred), so the first symptom would be a cropped top or bottom; the device pass with the longest real gym name settles whether a `numberOfLines` limit on the caption is needed.
- **The host's dark `ThemeScope` is now redundant** for the image (every colour is read from the dark set) but stays, pinned by `scheme.test.ts` and `epic32Review.source.test.ts`; remove it, and those two pins, only if the owner wants a single source of darkness.
- **`ShareImageComposition` re-draws the shared logo and glyph look by hand** because `GymLogo`, `Text` and `IconChip` read the active theme. If a theme-explicit variant of those components is ever added (a `scheme` prop), the composition should adopt it and the duplicated look goes.

## Deferred from: code review of Epic 35 (2026-12-02)

- source_spec: `_bmad-output/implementation-artifacts/epic-35-context.md`
  closes_in: Story 38.1
  summary: Classes scroll sync can overwrite a tapped day on the last short day. When the list is too short to scroll a later section to the top (the last day has few rows), tapping that day sets it selected and jumps, but the next `onViewableItemsChanged` reports an earlier section at the top and moves the selection back. A clamp (do not move the selection backwards while the list is at its end, or let the tap win until the next drag) needs a real scroll to tune. Device check with a week whose last day has one class.
  evidence: `components/ClassesAvailableList.tsx` `onViewableItemsChanged` calls `sectionAtTop`; `lib/classDayStrip.ts` `sectionAtTop`.
- source_spec: `_bmad-output/implementation-artifacts/epic-35-context.md`
  closes_in: Story 38.1
  summary: The at-risk caption of `CalendarDayCell` may not fit the 40 pt cell in French at 130% font scale ("aujourd'hui" style words are longer than the English). Check on a device at 360 wide in French at 130%; if it clips, shorten the French key or drop the caption at that scale (a pure rule beside `calendarLayout.ts`).
  evidence: `components/CalendarDayCell.tsx`; `lib/calendarLayout.ts` `calendarCellSize`.
- source_spec: `_bmad-output/implementation-artifacts/epic-35-context.md`
  closes_in: Story 38.6
  summary: The Book and Cancel buttons' spoken labels are the bare verb ("Book", "Cancel") with no class name, so a screen-reader user swiping through a list hears the same label on every row. Pre-existing (the labels are the buttons' visible text). Proposed: new keys `classes.available.bookLabel` ("Book {{name}}") and `classes.bookings.cancelLabel` ("Cancel {{name}}") passed as the buttons' `accessibilityLabel`, with en and fr parity and a source-test pin. Not done here because the visible-label-in-name rule (WCAG 2.5.3) needs the owner's wording call.
  evidence: `AvailableRowView` and `BookingRowView` pass `label={t('classes.available.book')}` and `label={t('classes.bookings.cancel')}` only.
- source_spec: `_bmad-output/implementation-artifacts/epic-35-context.md`
  closes_in: Story 38.1
  summary: The Epic 35 review fixes for large font (Classes rows stack above 130%, the leaderboard visits text under the label, the ring centre drops its secondary line) and the memoised Classes rows are proven by pure and source tests only; there is no renderer. Device check at 200% font in English and French: the class name keeps the full row width with Book or Cancel on its own line (48 on Android), the leaderboard label stays readable beside the rank and chip, the ring centre does not overflow the inner ring; and on the weakest phone (Story 38.6) that scrolling the Classes list while the strip moves does not drop frames. The GoalRing cached-to-fresh remount is closed by the single-parent render in `StreakHero.tsx`; confirm on a device that the sweep does not replay.
  evidence: `lib/largeFontLayout.ts`, `lib/epic35Screens.source.test.ts` ("the Epic 35 code review fixes").

## Deferred from: build of spec-36-1-profile-separate-presentation-from-logic (2026-12-02)

- source_spec: `_bmad-output/implementation-artifacts/spec-36-1-profile-separate-presentation-from-logic.md`
  closes_in: Story 38.1
  summary: Story 36.1 moved Profile's logic into `hooks/use-profile.ts` and its JSX into `components/profile/*` with no visible change; the suite is node-only, so the proof is source and pure tests. Device check (dark theme, English and French is enough, nothing should look different): edit in place (Save disabled until a change, Cancel), History, the language toggle (reverts offline), Appearance, weekly goal, My visits, Badges, the Anonymous switch and its first-open notice (back closes it and marks nothing), See the leaderboard, Progress, Body profile, Log a progress entry, the three notification switches, Log out with its confirm alert.
  evidence: `lib/epic36Screens.source.test.ts`, `lib/profileEdit.test.ts`, docs/decisions.md 36.1.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-1-profile-separate-presentation-from-logic.md`
  closes_in: Story 38.6
  summary: Profile still renders as one component tree (the hook's state lives in the screen and the pieces are not memoised), so the render count is the one of the old file; no measurement was taken. On the weakest phone, check that typing in the edit-in-place name field and flipping a notification switch do not stutter; if they do, memoise the pieces and the hook's inline callbacks (`closeNotice`, `chooseNotice`, `openLogEntry` are new closures each render).
  evidence: `hooks/use-profile.ts` return value, `components/profile/*` (no `memo`).
- source_spec: `_bmad-output/implementation-artifacts/spec-36-1-profile-separate-presentation-from-logic.md`
  closes_in: Story 36.2
  summary: CLOSED 2026-12-02 by 36-2 (`profileStyles.ts` is tokens only and its hex-allowlist entry is gone, 17 to 16; no Profile file holds a colour literal, a physical side, `ThemedText`, `ThemedView`, `Card`, `ListItem` or `IconChip`, scanned in `epic36Screens.source.test.ts`; the Version line and the Appearance name are built). Was: Hand-offs to the redesign: the three colour literals and the toast's physical `left` and `right` live only in `components/profile/profileStyles.ts` (one hex-allowlist entry) and go with the restyle; 36.2 then adds the no-physical-side and no-hex scans for the Profile files to `lib/epic36Screens.source.test.ts` and deletes the allowlist entry. The pieces still use `ThemedText`, `Card`, `ListItem` and `IconChip`; the "Version" line and the Appearance accessible name (existing 36.2 entries) go in `ProfilePreferences`. `LogEntrySheet` is still hosted by the screen (36.3 owns it).
  evidence: `components/profile/profileStyles.ts`, `lib/epic36Screens.source.test.ts` ("only profileStyles.ts holds a colour literal").
- source_spec: `_bmad-output/implementation-artifacts/spec-36-2-profile-redesign-identity-stat-strip-grouped-lists-preferenc.md`
  closes_in: Story 38.1
  summary: Story 36.2 redrew Profile on the Epic 32 components; the suite has no renderer, so the proof is source and pure tests. Device check, in both themes and English and French, with the QA persona from `scripts/epic30-31-qa` (`state.mjs --list`): the identity block (72 pt avatar, the 24 pt gym mark on a pale and a dark logo and with none, the name in headline, "gym · plan" and "No active plan"); the stat strip (three, two, one and none, never "0"; it stacks above 130% font); the four groups and Log out; Language and Appearance as full-width segmented controls (they stack into radio rows above 130%; a screen reader says the group name with each option; a language switch re-announces the title); the Anonymous switch offline (disabled with its one line) and the first-open notice (shared back control, 20 pt inset); edit in place (visible label, Save disabled until a change, Cancel, photo permission denied shows the notice with "Open settings"); the skeleton and the error face; the toast after a failed streak reminder save; the version line; the dark-gate case with `epoch.mjs off` (no strip, My visits, Badges or Anonymous row); a brand-new member; 200% font scale (every row grows, Log out reachable by scrolling). Run `teardown.mjs` before any CI run.
  evidence: `lib/epic36Screens.source.test.ts`, `lib/profileLayout.source.test.ts`, `lib/profileStats.test.ts`, docs/decisions.md 36.2.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-2-profile-redesign-identity-stat-strip-grouped-lists-preferenc.md`
  closes_in: Story 38.1
  summary: Native read of the French copy added or changed in 36.2: `profile.sections.account` "Compte", `profile.sections.preferences` "Préférences", `profile.errorLoadTitle`, `profile.changePhoto`, `profile.version`, `profile.anonymousOffline`, `profile.stats.*` (jour par semaine, badges obtenus and the spoken forms) and the two language labels, now "English" and "Français" in both catalogues (they were "EN" and "FR"). Section headers are shown as written in French (not capitals), as the `section-header` spec has it `[ASSUMPTION]`.
  evidence: `locales/fr.json`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-2-profile-redesign-identity-stat-strip-grouped-lists-preferenc.md`
  closes_in: Story 38.6
  summary: Profile's weakest-phone question stays open and is now sharper: typing in the edit-in-place name field re-renders the whole screen (the hook holds `editName`), including every `ListRow`, `SwitchRow` and both `SegmentedControl`s, because the hook returns new handler closures each render and the pieces are not `memo`. The screen's navigation callbacks are stable (`useCallback`) but `closeNotice`, `chooseNotice`, `openLogEntry` and every `handle*` are not. Measure typing and a notification switch flip on the weakest phone; if they stutter, memoise the pieces and wrap the handlers in `useCallback`, which edits the moved hook text and so needs the must-not-break tests green.
  evidence: `hooks/use-profile.ts` return value, `app/(tabs)/profile.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-2-profile-redesign-identity-stat-strip-grouped-lists-preferenc.md`
  closes_in: a story that adds a read of the OS notification permission (owner to place)
  summary: The OS push-permission-denied note under the Notifications header (EXPERIENCE MA-12 `[ASSUMPTION: copy]`, with "Open settings") is not built. Verified in code first, as the story required: `services/pushTokens.ts` exports only `registerPushToken` and `subscribeToPushTokenChanges`, nothing reads the OS notification permission, and the story adds no permission read. The switches keep the account setting as before. `PermissionNotice` is the component to use once a read exists.
  evidence: `services/pushTokens.ts` exports, `components/profile/ProfileNotifications.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-2-profile-redesign-identity-stat-strip-grouped-lists-preferenc.md`
  closes_in: Story 38.1
  summary: Two small judgment calls in 36.2 for the owner to confirm on a device: (1) the explicit "Change photo" button in the edit section is an addition beside the avatar tap (the avatar is still the photo button while editing), so the photo is a visible field as the spine's "name, photo" asks; (2) a name-save error and a photo upload error both show on the name field's error line, since the hook keeps one `editError`; only the photo-permission sentence moves to the permission notice. Splitting the error by kind would edit the hook's handlers and was not done.
  evidence: `components/profile/ProfileEditSection.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-3-log-entry-sheet.md`
  closes_in: Story 38.1
  summary: Story 36.3 rebuilt the Log entry sheet on the shared `BottomSheet`; the suite has no renderer, so the proof is source and pure tests. Device check, both themes, English and French: open the sheet from Profile ("Log progress entry") and from Progress ("Log"); the title is read first and the background is silent; with the keyboard open on iOS and on Android the focused field is visible and Save stays above the keyboard (the `KeyboardAvoidingView` behaviour and the footer inset are untested on a device); the measurements in two columns at 390 pt and in one at 320 pt and at 200% font scale; Save with nothing typed (disabled, helper read as its hint); a bad value (the danger error under the field, focus on the first, the message announced); save online (the sheet closes, the host refetches, the toast "Entry saved" is seen after the exit on Progress and on Profile); save in airplane mode (the sheet closes, no toast, the pending-sync banner on Progress); a failed save (the warning banner, the values kept); deny and allow photo permission ("Open settings"); the photo thumbnail with Change and Remove, stacked at 200%; Close, the scrim, a swipe and Android back are ignored while saving; focus returns to the Log control on Progress with a screen reader.
  evidence: `lib/epic36Screens.source.test.ts` (the Log entry sheet block), `lib/logEntryForm.test.ts`, `lib/ui/sheetSpec.test.ts`, docs/decisions.md 36.3.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-3-log-entry-sheet.md`
  closes_in: Story 38.6
  summary: Weakest-phone question for the Log entry sheet: it renders seven `Input`s and one scroll body, and every keystroke re-renders the whole sheet (one component holds the seven `useState` values, as it always did). Measure typing latency and the keyboard open on the weakest phone; if it is not smooth, split each field into a memoised piece with a stable change handler (a per-field setter table) without touching the save logic.
  evidence: `components/LogEntrySheet.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-3-log-entry-sheet.md`
  closes_in: Story 36.5 (Progress openers) and a Profile opener story (owner to place)
  summary: The Progress half is CLOSED 2026-12-02 by 36-5 (`Button` takes an additive `ref`, `EmptyState` an additive `actionRef`, and Progress passes its one `logButtonRef` to both openers; Profile's `ListRow` ref is still open). Original note: Focus return to the opener after the sheet closes is wired only for Progress's header "Log" control (`returnFocusRef`). The Progress empty-state `Button` and Profile's "Log progress entry" `ListRow` cannot take a ref today (`Button` spreads `PressableProps`, `ListRow` has no ref prop); adding one is a shared-component change. Story 36.5 rebuilds Progress and should pass the ref from whichever control opened the sheet; Profile needs a `ListRow` ref (additive) wired through `useProfile`. The Epic 37 host (MA-27) should pass its own.
  evidence: `app/progress/index.tsx`, `components/profile/ProfileTrainingRows.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-3-log-entry-sheet.md`
  closes_in: Story 38.1
  summary: Native read of the French copy added in 36.3: `progress.logEntry.saved` "Entrée enregistrée" (`[ASSUMPTION: copy]` in English too), `saveHelper` "Ajoutez au moins une valeur ou une photo", `photoLabel` "Photo", `photoAdded` "Photo ajoutée".
  evidence: `locales/fr.json`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-3-log-entry-sheet.md`
  closes_in: Story 38.3 (owner to place)
  summary: The shared `ToastHost` is now mounted at the root, so it and the four hand-rolled tab toasts (Home, Classes, Streak, Profile) can both draw a toast; today no screen raises both. Story 38.3 swaps the hand-rolled ones onto `useToast()` and should delete `ClassesToast`, `StreakToast`, `HomeToast` and `ProfileToast` with `use-focus-toast`. Also: the toast layer pads by `BottomTabInset`, so on a stack screen with no tab bar (Progress) the toast floats a tab-bar height above the bottom; accept or give the host a no-tab-bar mode. 36.5 decision: accepted on Progress (no host change; the toast is still seen, only higher than it needs to be); 38.3 gives the host a no-tab-bar mode if the owner wants it.
  evidence: `app/_layout.tsx`, `components/ui/Toast.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-3-log-entry-sheet.md`
  closes_in: Story 38.1
  summary: Judgment calls in 36.3 for the owner to confirm on a device: (1) Cancel sits at the end of the scrolling form, not in the pinned footer (a footer holding Save, its helper and Cancel would leave a small phone with a sliver of form above the keyboard); Close in the title row and the grabber are the always-visible exits; (2) the pre-save check shows the same "Check the values you entered and try again." line under every refused field, not one sentence per field; (3) "Entry saved" is raised by the sheet itself, so the Epic 37 onboarding host gets it too.
  evidence: `components/LogEntrySheet.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-4-progress-extract-the-pure-view-logic.md`
  closes_in: Story 38.1
  summary: Story 36.4 moved the Progress calculations out of the screen as the same text, so the visible screen must be unchanged. Device check, English and French: Progress opens with the same numbers, chart, point tooltip, measurement rows, "since start" delta and photos as before the story; the delta is green toward the goal (a falling weight for `lose_weight`, a rising one for `build_muscle`), grey otherwise (no goal, other goals, opposite direction, no change), and never red; an account with fewer than two weight entries shows the chart-empty line; the chart date reads the same in both languages.
  evidence: `lib/progressView.test.ts`, `lib/epic36Screens.source.test.ts` (the Progress pure view logic block).
- source_spec: `_bmad-output/implementation-artifacts/spec-36-4-progress-extract-the-pure-view-logic.md`
  closes_in: Story 36.5
  summary: CLOSED 2026-12-02 by 36-5 (`formatChartDate` is removed and the chart dates are `formatShortDate`, so the ceiling table lost its `lib/progressView.ts` entry and the total is eight; `summarizeChart` carries the first value, the latest value and the change for the one-sentence label; the screen's hex-allowlist entry is gone, 15 to 14; the delta role is read as `colors.status[role].text` by `ProgressWeightBlock`, success and neutral only). What 36.5 inherited and had to not forget: (1) `formatChartDate` still calls `toLocaleDateString` (the one raw date call, now counted under `lib/progressView.ts` in the `localeFormat.source.test.ts` ceiling table); 36.5 converts it to `lib/localeFormat.ts` and removes the ceiling entry (the total goes from nine to eight); (2) `buildWeightChartGeometry` and `CHART_HEIGHT` are the rules the new `WeightChart` draws; the chart caption and the one-sentence accessible label need the first value, the latest value and the change, which `summarizeWeight` and the geometry points already carry; (3) the screen still holds its old hex colours and the `progress/index.tsx` hex-allowlist entry until 36.5 rewrites the styles; (4) the delta role maps to `status-success-text` and `status-neutral-text` in the screen (`DELTA_STATUS`); the redesign keeps the two roles and never adds a red one.
  evidence: `lib/progressView.ts`, `lib/localeFormat.source.test.ts`, `app/progress/index.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-4-progress-extract-the-pure-view-logic.md`
  closes_in: Story 38.6
  summary: Weakest-phone note for Progress, not changed by 36.4 (the extraction moves code and adds no render work, and the geometry is still computed on every render of the screen, as before): measure the screen with a long entry history, and if scrolling or the point tap is not smooth, memoise `buildWeightChartGeometry` and `buildMeasurementRows` on `entries` and `chartWidth` (they are pure now, so this is safe) in the 36.5 chart component. Done in 36.5 (the geometry, the chart summary, the measurement rows, the axis and the photo labels are `useMemo`ed in the screen; one touch handler on the plot, none per dot; the photo thumbnail is memoised with primitive props and stable handlers): the measurement itself still stands.
  evidence: `app/progress/index.tsx`, `lib/progressView.ts`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-5-progress-redesign-weight-line-measurements-photos.md`
  closes_in: Story 38.1
  summary: Story 36.5 redrew Progress on the shared components; the suite has no renderer, so the proof is source and pure tests. Device check, both themes, English and French, and the gym accent on a pale and a dark colour: a member with weight entries, photos (shared and private) and the goals lose weight (falling weight: the delta is green) and build muscle (rising: green), a member with another or no goal (grey), never red; a new member for the empty state (the `chart-line` glyph, the sentence, Log); airplane mode with a queued entry (the pending-sync banner, then the cached banner); first load shows the skeleton under the title row and a refocus does not blank the screen; the failed load shows the error face and "Try again" shows its spinner. Chart: the line, the dots, the gridlines, the highest and lowest weight at the start edge and the first and last date under it; tap anywhere on the plot, near and far from a dot: the nearest point gets the larger dot and the tooltip "date · N kg" sits above it, centred and held inside the plot (also at the first and last point); one weight shows the chart-empty line. Weight block at 200% font scale: the numeral stays on one line and Log drops under it. A screen reader reads the title as a header, the chart as one sentence ("Weight chart. From ... to ..., a change of ..."), each photo by its date and, when private, "not shared with your coach"; pull to refresh and the Refresh row both reload; focus returns to Log after the sheet closes, from the header button and from the empty-state action; "Entry saved" shows after a save. French needs a native read.
  evidence: `lib/progressView.test.ts`, `lib/epic36Screens.source.test.ts` (the Progress redesign block), `lib/largeFontLayout.test.ts`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-5-progress-redesign-weight-line-measurements-photos.md`
  closes_in: Story 38.6
  summary: Weakest-phone checks for Progress: scroll with a long history (the chart draws one `Circle` per weight entry and hundreds are possible; if the line or the tap is not smooth, draw only the dots near the selection or a decimated series), the photo grid with sixty thumbnails (memoised thumbnails, a plain wrapping grid, no virtualisation), the tap on the plot (one handler, `nearestPointIndex` is a linear scan), and the first-load skeleton pulse.
  evidence: `components/WeightChart.tsx`, `components/progress/ProgressPhotos.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-5-progress-redesign-weight-line-measurements-photos.md`
  closes_in: Story 38.1
  summary: Native read of the French copy added or reworded in 36.5: `progress.screen.logAction` "Enregistrer" (was "+ Enregistrer"), `sinceStart` "{{delta}} depuis le début" (was in parentheses), `emptyTitle` "Aucune entrée pour le moment", `errorLoadTitle` "Impossible de charger votre progression", `chartLabel` "Courbe de poids. De {{first}} à {{latest}}, soit une variation de {{change}}.", `chartPoint`, and the four `photoLabel*` strings ("non partagée avec votre coach", "impossible à charger"). The English wording of these is `[ASSUMPTION: copy]`.
  evidence: `locales/fr.json`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-5-progress-redesign-weight-line-measurements-photos.md`
  closes_in: the RTL epic (owner to place)
  summary: The chart's time axis is not mirrored in right-to-left (EXPERIENCE MA-15 marks it `[ASSUMPTION]`): the line always runs oldest at the left. The gutter, the axis row, the tooltip and the lock badge already use start and end, so a mirror is one transform of the points and the path in `WeightChart` plus a test; `buildWeightChartGeometry` is frozen as the same text and is not where to do it.
  evidence: `components/WeightChart.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-5-progress-redesign-weight-line-measurements-photos.md`
  closes_in: a story that licenses the stock image (owner decision)
  summary: The Progress photos stock image (FR-266) is not licensed, so the empty state uses the 48 pt `chart-line` glyph variant of `EmptyState`; the `image` slot is the only change when it is cleared. Also: the empty state's Log is `EmptyState`'s secondary action (DESIGN allows one secondary action there), not the primary the weight block uses; the owner may prefer a primary on that screen.
  evidence: `app/progress/index.tsx`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-5-progress-redesign-weight-line-measurements-photos.md`
  closes_in: Story 38.1 (owner to confirm)
  summary: Judgment calls in 36.5 to confirm on a device: (1) the chart draws a gutter with the highest and lowest weight (the number only, no unit) at the start edge and a first and last date under the plot, which is how "caption axis labels" was read; (2) the tooltip sits in a reserved 32 pt strip above the plot, not over the line, so the chart block is 32 pt taller than 160 plus the dates; (3) the measurement change is the `meta` line under the label and the latest value is the row's value, a re-arrangement of the old "86 cm (-1.5 cm)"; (4) each thumbnail is dated by its entry's logged date, not the upload time; (5) the "since start" line lost its parentheses and "+ Log" lost its plus (the key text changed, no other reader).
  evidence: `components/WeightChart.tsx`, `components/progress/ProgressMeasurements.tsx`, `locales/en.json`.
- source_spec: `_bmad-output/implementation-artifacts/spec-36-5-progress-redesign-weight-line-measurements-photos.md`
  closes_in: a data-flow story (owner to place)
  summary: Seen, not changed (the Progress data flow is frozen): when a photo's `Image` fails to load, its signed address is dropped from `photoSignedUrls`, so the signed-URL effect (which asks for every photo not in that map) asks again, gets an address again and the `Image` can fail again with no limit, one signed-URL request per round for a photo whose file is gone. The new failure glyph shows only when the address could not be had at all. A per-photo retry count in the screen state would stop it.
  evidence: `app/progress/index.tsx` (the signed-URL effect), `components/progress/ProgressPhotos.tsx`.
