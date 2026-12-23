# GymOS Deploy Runbook (DRAFT)

**Status: partially exercised. Updated 2026-09-08 — several statements in
the original draft are no longer true, corrected below.**

What has actually happened since this was first written:

- **The dashboard is deployed and auto-deploys on push.** `apps/dashboard/vercel.json`
  exists (it registers the SaaS-billing reminder cron). The original claim
  that "there's no `vercel.json`" is stale.
- **The privacy policy is live** at `/privacy` on the deployed dashboard,
  public and unauthenticated, EN + FR (see `docs/privacy-policy.md`). This
  is a hard prerequisite for both store listings.
- **`apps/mobile/google-play-service-account.json` is present** (gitignored,
  developer-owned). The original claim that it "is not present in this
  checkout" is stale — but it is still worth confirming before a submit run,
  since it is gitignored and therefore absent on any fresh clone and on CI.
- **iOS builds have reached TestFlight.** Build 5 was delivered and then
  crashed at launch on every device (dyld symbol mismatch, ITMS-90863); the
  cause was duplicate native module versions under pnpm, fixed 2026-09-06 —
  see `docs/decisions.md` and `sprint-status.yaml`.

- **The production Supabase project IS recorded and live** (corrected
  2026-09-08): ref `vfxezibagiznrirdwkwh`, name `gym_os`, region
  `eu-west-1`, Postgres 17.6 — the same ref in EAS production's
  `EXPO_PUBLIC_SUPABASE_URL`, so every TestFlight/Play-internal build talks
  to it. All 88 migrations are applied there (0001-0084 had been applied
  long before anyone recorded it; 0085-0088 were applied by hand on
  2026-09-08). The original claim that "no migration has ever been applied
  outside a local `supabase start`" was stale and actively dangerous — it
  invited treating a live database as empty.
- **Its data was fully reset on 2026-09-08** down to a single super admin,
  at the owner's request. Pre-reset backup lives OUTSIDE this repo at
  `~/gymos-backups/2026-09-08/` (it holds real emails and phone numbers).
- **`supabase db dump` CANNOT BE TRUSTED in the devcontainer.** It runs
  `pg_dump` inside a Docker container; containers here have no outbound
  network, so it writes an empty file and still exits 0 with a success
  message. The same applies to `db reset` and `db push`. Use host-side
  `pg_dump`/`psql` (postgresql-client-17, PGDG apt repo) through the IPv4
  session pooler `aws-0-eu-west-1.pooler.supabase.com:5432` as user
  `postgres.vfxezibagiznrirdwkwh` — the direct `db.<ref>.supabase.co` host
  is IPv6-only and unreachable from here.

Still true, and still blocking:

- **No App Store or Play Store submission has shipped.** Reaching TestFlight
  is not the same as passing review.

Treat every `[NEEDS]` below as a real open decision, not a formality — fill
these in with whoever owns the hosting accounts before the first real
production deploy.

---

## 1. What ships

| App | Package | Ships as |
|---|---|---|
| Dashboard (staff-facing) | `apps/dashboard` (`@gymos/dashboard`) | Next.js app — `next build` / `next start` |
| Super Admin | `apps/super-admin` | Next.js app |
| Mobile (member-facing) | `apps/mobile` | Expo app — EAS build, submitted to App Store / Play Store |
| Database | `supabase/migrations/*` | Applied to a Supabase project via `supabase db push` |

Build orchestration is `turbo run build` (root `package.json`); each app's
own `build` script is `next build` (see `turbo.json`'s pipeline for the
env vars threaded into the dashboard build).

## 2. Environment variables required at build/runtime

Pulled from `turbo.json`'s `build` task env allowlist and `.github/workflows/ci.yml`
(the closest thing to a verified list this repo currently has —
`.env.example` is out of date and should be reconciled against this list
before publishing this runbook further):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (confirmed current via
  `apps/dashboard/lib/supabase/client.ts`, `apps/super-admin/lib/supabase/client.ts`,
  `turbo.json`, and `.github/workflows/ci.yml` — root `.env.example` was
  reconciled to match, 2026-09-02; per-app `.env.example` files already
  had it right)
- `SUPABASE_SERVICE_ROLE_KEY`
- `DASHBOARD_APP_URL`
- Mobile: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (Expo
  names this pair differently from the Next.js apps above — confirmed via
  `apps/mobile/src/lib/supabase.ts`, not a typo), `EXPO_PUBLIC_APP_ENV`
  (set per EAS build profile in `eas.json`, not a loose env var)
- `NEXT_PUBLIC_SENTRY_DSN` (dashboard, super-admin), `EXPO_PUBLIC_SENTRY_DSN`
  (mobile) — Story 14.1 wired capture-only error monitoring, tagged with the
  same `VERCEL_ENV`/`EXPO_PUBLIC_APP_ENV` → `prod`/`staging`/`dev` convention
  as PostHog below. Real DSNs exist (see `docs/decisions.md`'s Story 14.1
  entry) but are only set in each app's gitignored local `.env.local` today
  — Sentry.init no-ops safely wherever the value is unset.
  `SENTRY_AUTH_TOKEN`/`SENTRY_ORG`/`SENTRY_PROJECT` are optional,
  source-map-upload-only build-time vars, unset everywhere.
- `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` (dashboard, mobile
  — not super-admin, by design, see Story 9.5's Dev Notes). Mobile names them
  `EXPO_PUBLIC_POSTHOG_KEY` / `_HOST`. Before setting any of them, follow
  `docs/runbooks/analytics.md`.

Supabase project secrets (`supabase/.env`, gitignored, set via
`supabase secrets set` or the hosted project's dashboard in production —
**never** committed):

- `EVOLUTION_API_BASE_URL`, `EVOLUTION_API_KEY` — WhatsApp/Evolution API
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`,
  `TWILIO_WHATSAPP_FROM_NUMBER`, `TWILIO_WHATSAPP_CONTENT_SID` — SMS/WhatsApp OTP delivery
- `SENT_DM_API_KEY`, `SENT_DM_OTP_TEMPLATE_ID`
- `SEND_SMS_HOOK_SECRET` — Supabase Auth SMS-hook signing secret
- `TARAMONEY_API_KEY`, `TARAMONEY_BUSINESS_ID`, `TARAMONEY_WEBHOOK_SECRET` —
  the platform's own Tara Money credential set (used for Flow B/SaaS
  billing). Per-gym Tara Money credentials (FR-126) now exist as of Story
  4.13, stored per-gym in Supabase Vault rather than as env vars; see the
  2026-08-27 party-mode memlog and `docs/decisions.md`.
- `REVIEW_TEST_PHONE` — app-store review bypass phone number

**[DONE in production 2026-09-08; still [NEEDS] elsewhere]** the Supabase
Vault secret `platform:taramoney:business_id` seeded in every environment
(Story 4.16). Seeded on `vfxezibagiznrirdwkwh` on 2026-09-08 — until then it
had NEVER been seeded there, and because the guard no-ops when the secret is
absent (see below) it had been silently not-protecting since it shipped, with
nothing surfacing that. When auditing this, check `vault.decrypted_secrets`
directly rather than assuming a shipped migration means an active guard.
It mirrors the value of this
project's own `TARAMONEY_BUSINESS_ID` Edge Function secret above, but is read
from inside Postgres by `connect_gym_payment_credentials()` to reject a gym
connecting a `business_id_plain` that collides with the platform's own
account (see `docs/decisions.md`'s Story 4.16 entry). Seed once per
environment (local dev, CI, staging, prod) via:

```sql
select vault.create_secret('<value>', 'platform:taramoney:business_id');
```

Keep `<value>` in sync with that environment's `TARAMONEY_BUSINESS_ID`
secret — if they drift, the guard silently stops matching. If this secret
is unseeded in a given environment, the guard no-ops (connect succeeds as
before this story shipped) rather than blocking every connect attempt.

**How to audit the two for drift, without exposing either.** `supabase
secrets list` prints a **sha256 digest** of each Edge Function secret in its
`value` field, not the secret itself — so hashing the Vault copy inside
Postgres and comparing the two hex strings is a complete check that leaks
nothing:

```bash
# 1. the Vault copy, hashed inside Postgres
psql "$PROD" -At -c "select encode(digest(decrypted_secret,'sha256'),'hex') \
  from vault.decrypted_secrets where name='platform:taramoney:business_id';"

# 2. the Edge Function copy's digest — the 'value' field of TARAMONEY_BUSINESS_ID
npx supabase@2.109.0 secrets list --project-ref <ref>
```

Identical hex means the guard is matching. **Verified in sync on
`vfxezibagiznrirdwkwh` on 2026-10-02** (both seeded 2026-09-08). This is the
audit the paragraph above asks for; prefer it to re-seeding "just in case",
which is how the two drift in the first place.

**Secrets management (decided 2026-10-11).** Where each secret lives
(Supabase function secrets, Vault, Vercel, EAS, GitHub Actions) and the
rotation decision (procedure written 2026-10-15 in
`docs/runbooks/secret-rotation.md`; rotate immediately on any exposure, owner `josephfeussi`) are recorded in `docs/decisions.md`,
"V1.6 release runbook" (2026-10-11), section 5.

## 3. Database migrations

- Pinned Supabase CLI version: **2.109.0** (see `.github/workflows/ci.yml`
  and root `package.json`'s `devDependencies.supabase` — keep these two in
  sync).
- Apply migrations to the target project: `supabase db push` (or
  `supabase migration up` against a linked project — confirm which is this
  team's convention before first use in production; neither has been
  exercised outside local `supabase start` yet).
- Migrations are the source of truth for schema — do not hand-edit a
  production schema outside a committed migration file.
- No down-migrations convention exists — see §6 for the forward-fix policy.
  The V1.6 release order, per-migration rollback and pre-migration backup
  step are in `docs/decisions.md`, "V1.6 release runbook" (2026-10-11),
  sections 1-3. The mobile hotfix strategy is still open (§6).

## 4. CI gates (must be green before deploy)

Three jobs in `.github/workflows/ci.yml`, triggered on every push and PR:

1. **`typecheck`** — typecheck, lint (incl. i18n hardcoded-string gate),
   i18n key-parity check, dashboard Vitest suite.
2. **`rls-tests`** — full pgTAP suite against a fresh local Supabase
   instance (`supabase start` + `supabase test db`).
3. **`e2e-tests`** (added by Story 13.5, 2026-09-01) — Playwright suite
   against a fresh local Supabase + dashboard build, covering staff
   provisioning, payment cutover (self-skips without real credentials),
   progress-data privacy, and class-booking capacity.
   **Confirmed passing on a real GitHub Actions runner as of 2026-09-02**
   (run [33668339830](https://github.com/SmartSana-Studios/gymOS/actions/runs/33668339830)).
   The first real run (33667259967) genuinely failed — not flakiness —
   with `e2e: missing required env var SUPABASE_SERVICE_ROLE_KEY` thrown
   from Playwright's `globalSetup`: `turbo.json`'s `test:e2e` task had no
   `env` allowlist declared, so Turborepo's default strict env mode
   stripped `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`/
   `SUPABASE_SERVICE_ROLE_KEY`/`DASHBOARD_APP_URL` from the child process
   before the test suite ever saw them, even though they were genuinely
   set at the GitHub Actions step level. Fixed by declaring the same env
   list `build` already had. Now a real deploy gate.

## 5. Deploy steps (fill in once hosting is provisioned)

**[NEEDS]** — this section is intentionally a skeleton, not a guess:

1. Dashboard / Super Admin / Landing: **deployed on Vercel, auto-deploying on
   push to master** (confirmed 2026-09-06 — a push to master reached the live
   dashboard without any manual step). `apps/dashboard/vercel.json` exists
   and registers the SaaS-billing reminder cron.

   **Vercel builds are skipped when nothing relevant changed (since 2026-10-20).** The Hobby plan caps builds per day, and
   docs-only, scripts-only, test-only and migration-only pushes were using the cap up (a 24-hour "Deployment rate limited" block
   on 2026-10-20). Each of `apps/dashboard`, `apps/super-admin` and `apps/landing` now has an `ignoreCommand` in its
   `vercel.json`: `npx turbo-ignore@2.10.3 --fallback=origin/master`, pinned to the repo's Turborepo version and guarded by
   `scripts/__tests__/vercel-ignore-build-step.test.mjs`. Turborepo's dependency graph decides: an app builds when its own
   files, a workspace package it uses (`packages/types`), its part of the lockfile, `turbo.json` or `tsconfig.base.json`
   changed since the **last successful build on that branch**, so a skipped push is still included in the next build.
   Verified on real commits in a fresh clone: a docs+scripts merge builds nothing; an app change builds only that app; a
   `packages/types` change builds the dashboard and super-admin but not landing; a missing comparison ref builds everything.
   - **Force a build** (the skip is wrong, or a build-time environment variable changed, which is not a commit): set the
     project environment variable `VERCEL_FORCE_BUILD=1` in Vercel (Settings, Environment Variables), push or redeploy, then
     remove it. Whether the dashboard's manual **Redeploy** button honours the skip is unverified.
   - **Not skipped on purpose:** a missing comparison commit (first push of a branch whose master ref is not in Vercel's
     clone) builds everything.
   - A skipped build is shown by Vercel as ignored/canceled, not as a failure. Changes that do not touch an app (`docs/`,
     `scripts/`, `_bmad-output/`, `supabase/`, the mobile app) no longer deploy anything; migrations and edge functions are
     still applied by hand (see section 3).

   **Production domains (attached 2026-10-02):**

   | App | Domain |
   |---|---|
   | `apps/dashboard` | `https://owner.gymosapps.com` |
   | `apps/super-admin` | `https://portal.gymosapps.com` |
   | `apps/landing` | `https://gymosapps.com` |

   The Vercel-generated URLs (`dashboard-tau-three-31.vercel.app`,
   `super-admin-phi-jade.vercel.app`) still resolve and are still what
   `.vercel/project.json`-era notes refer to; prefer the custom domains
   everywhere, and never hand a Vercel URL to a gym owner.

   **Two things the domain move requires, neither automatic:**

   - **Re-point the privacy-policy URL in both store consoles** to
     `https://owner.gymosapps.com/privacy`. It was registered against the old
     Vercel host, and a dead policy URL after review is itself a compliance
     problem — Play re-fetches it periodically, not only at review time.
   - **Set `DASHBOARD_APP_URL=https://owner.gymosapps.com` on both Vercel
     projects** (dashboard *and* super-admin — each holds its own copy, see
     the two `.env.example` files). This value is sent to real people as a
     clickable login link over WhatsApp when an owner or a staff member is
     activated, so a stale value is a customer-visible failure, not a
     cosmetic one.
2. Database: `supabase db push` against the production project (see §3).
3. Mobile: `eas build --profile production` then `eas submit` (App Store
   ascAppId `6798403711` and a Play Store internal track are already
   configured in `apps/mobile/eas.json`; `google-play-service-account.json`
   is present in the developer's checkout but gitignored, so confirm it
   exists wherever you run the submit from).

   **Both listings are now public** (confirmed 2026-10-02) — these are the
   URLs the landing page links to, and the ones to hand a gym owner:

   - App Store — "GymOS Member App", released 2026-09-16:
     `https://apps.apple.com/app/id6798403711`
   - Play — "GymOS", `com.smartsana.gymos`:
     `https://play.google.com/store/apps/details?id=com.smartsana.gymos`

   Note that `eas.json`'s `submit.production.android.track` is still
   `internal`, so an `eas submit` run promotes to the internal track, not to
   production — the public listing was promoted in the Play Console by hand.
   Anyone expecting `eas submit` alone to ship to the public track will be
   surprised.

   **A zero exit from `eas submit` does NOT mean the upload succeeded.**
   Observed 2026-09-08: the CLI exited 0 while the submission was still
   `IN_QUEUE`, because its own status-polling GraphQL call to
   `api.expo.dev` failed. Confirm the real outcome by polling
   `eas submit:list` to a terminal state. That endpoint is intermittently
   flaky in general — several `eas` commands in one session failed with
   `Network error: request to https://api.expo.dev/graphql failed` and
   succeeded on retry, so wrap them in a retry loop rather than treating
   the first failure as real.

   **Build, then verify launch, then submit — not build-then-submit.**
   Build 5 was delivered to TestFlight successfully and crashed at launch on
   every device; a successful upload proves nothing about whether the app
   runs. Install from TestFlight and confirm it opens before promoting
   anything to review. Prefer `--clear-cache` on the first build after any
   dependency change, so a previous build's compiled Pods cannot survive
   into it.
4. **[NEEDS]** post-deploy smoke test checklist — at minimum: staff login,
   a member check-in, a class booking, and a payment-webhook round-trip
   against production Tara Money credentials.

## 6. Rollback

### App layer

**Dashboard / Super Admin (Vercel):** every deploy is an immutable,
independently-addressable build — roll back via the Vercel dashboard
("Instant Rollback" on the Deployments tab) or `vercel rollback` from the
CLI, both of which repoint production traffic at a prior deployment
without a rebuild. This is close to instant. The one thing it does
**not** undo is a database migration applied alongside that deploy (see
below) — a schema change and its consuming code should be assumed to
travel together, so rolling back the app without also addressing the
migration can leave the old code pointed at a newer schema.

For the 1.9 mobile revamp, the release order, staged rollout and rollback steps
are in `docs/runbooks/release-mobile-revamp.md` (2026-12-03; no over-the-air
path re-confirmed by grep that day).

**Mobile (EAS / App Store / Play Store):** there is no fast path here —
**[NEEDS]** confirm before relying on any of this, but as of this writing
`apps/mobile` has no `expo-updates`/OTA channel configured (`app.json`,
`package.json` — grep-confirmed, 2026-09-02), so a bad release cannot be
patched over-the-air; every fix, including a rollback, is a new build
that goes back through platform review. The two real levers, both
slower than Vercel's:
- **Google Play:** if the production release uses a staged rollout
  (not yet decided — see §1's `eas.json` submit config, currently
  `track: "internal"`, not a production staged rollout), the rollout can
  be halted from Play Console before it reaches 100% of users.
- **Apple App Store:** a live release can be pulled from sale from App
  Store Connect, or a phased release paused within its first 7 days — it
  cannot be reverted to the prior binary; the only way back is
  submitting that prior version as a new build and waiting on review
  (or requesting expedited review for a critical fix).

Given this asymmetry, **[NEEDS]** a decision before the first store
submission: adopt `expo-updates` for JS-only hotfixes (the standard
mitigation for exactly this gap), or accept store-review turnaround as
the mobile rollback SLA.

### Database layer

This repo has no down-migration convention (see §3) and, for an
RLS/trigger-heavy Postgres schema like this one, hand-written down
migrations are themselves a real source of drift risk — they're rarely
exercised until the one time they're needed, and by then the schema has
usually moved further than the down migration accounts for. The
practical policy this runbook recommends:

1. **Forward-fix by default.** A bad migration is corrected by a new,
   reviewed migration that undoes or repairs the change — never by
   hand-editing the production schema or force-pushing history. This
   matches how this project already treats every other schema change
   (migrations are the source of truth, per §3).
2. **Data recovery is the production backup (the hourly R2 dump, see below),
   not migration rollback.** Point-in-time recovery (PITR)
   and daily backups are Supabase *platform* features tied to the
   project's pricing tier. **Observed 2026-10-11:** production has PITR
   off and no platform backups listed. **Decided 2026-10-11:** accept
   that, and rely on the hourly encrypted dump to Cloudflare R2 (nightly until 2026-10-20)
   (`.github/workflows/db-backup.yaml`, 30-day retention); PITR / tier
   upgrade deferred, revisit **2026-12-31**; last tested restore: **2026-10-20, passed**
   (first run). Details in `docs/decisions.md`, "V1.6 release runbook"
   (2026-10-11), section 3.
3. **Every production migration gets a pre-flight step** (destructive
   ones above all): trigger the `db-backup` workflow and confirm it green
   immediately before applying, in addition to whatever the standard CI
   gates already checked locally.

Do not treat this runbook as fully deploy-ready until the
**[NEEDS]** for the mobile hotfix strategy has a real answer; the
production backup decision is recorded (item 2 above). Everything else in this
section is a documented, available mechanism, not a placeholder.

## 7. Observability

Sentry (NFR-007) is wired as of Story 14.1 across `apps/dashboard`,
`apps/super-admin`, and `apps/mobile` — unhandled exceptions (React error
boundaries, unhandled promise rejections, Server Action/Route
Handler/Server Component crashes) are captured and environment-tagged, but
only when `NEXT_PUBLIC_SENTRY_DSN`/`EXPO_PUBLIC_SENTRY_DSN` is actually set
for a given deploy. Real DSNs (3 Sentry projects, one organization —
`gymos-dashboard`, `gymos-super-admin`, `gymos-mobile`) exist and are
live-verified end-to-end. **Configured as of 2026-09-02**: both Vercel
projects (`gymos_dashboard`, `gymos-super-admin`, production + preview)
and the EAS `production` environment now have their real DSN set —
production error capture is active on all three apps as of the deploys/
builds made that day.
Edge Functions (`payment-webhook`, `send-sms-hook`, `gym-qr-display`) are
explicitly out of scope (a separate Deno SDK, a different runtime) and
still have no error monitoring — a genuine gap, not an oversight, tracked
as a follow-up. This story ships **capture only**: alerting rules, on-call
routing, and Sentry dashboards are still unbuilt, so even once a DSN is
set, a captured error will only surface via someone actively checking the
Sentry project, not a page/notification. Source-map upload (readable stack
traces in Sentry) also needs `SENTRY_AUTH_TOKEN`/`SENTRY_ORG`/
`SENTRY_PROJECT` set, which is likewise unconfigured everywhere today —
on Vercel this degrades gracefully (`withSentryConfig({silent: true})`
just skips the upload); **on EAS it does not**: `@sentry/react-native/expo`'s
Xcode build phase hard-fails the entire iOS build with `XCODE_BUILD_ERROR`
when `SENTRY_ORG` is unset, discovered the hard way on this project's
first production build attempt (2026-09-02). Worked around by setting
`SENTRY_DISABLE_AUTO_UPLOAD=true` in the EAS `production` environment,
matching the same "capture only, no source maps yet" stance already
accepted for the two Next.js apps — **[NEEDS]** re-enable once a real
Sentry auth token is provisioned, since captured mobile errors will show
minified/unreadable stack traces until then. See `docs/decisions.md`'s
Story 14.1 entry and its 2026-09-02 mobile-build addendum.

**Revisit this flag (2026-09-06).** That Xcode hard-fail happened while
`@sentry/react-native` was pinned at 8.24.0 — a full major version ahead of
the `~7.11.0` Expo SDK 57 actually supports, installed via a plain package
add rather than `npx expo install`. The 2026-09-06 dependency alignment
moved it to 7.11.0, so the workaround may no longer be needed. Do **not**
test that on the same build as any other change: get one clean, launching
build first, then drop `SENTRY_DISABLE_AUTO_UPLOAD` on the next one, so a
failure is attributable to exactly one variable. Until alerting
exists, a production incident will still only surface via a user report,
someone checking Sentry, or a manual `job_runs`/`audit_log` query.
`job_runs` failure alerting is a gate for Story 19.12 (a scheduled GitHub
Action, owner `josephfeussi`); the interim is a daily manual failure query
— see `docs/decisions.md`, "V1.6 release runbook" (2026-10-11), section 6.
PostHog is wired for product analytics (dashboard, mobile) but is not a
substitute for error tracking.
