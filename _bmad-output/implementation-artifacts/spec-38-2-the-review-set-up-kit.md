---
title: '38-2 The review set-up kit (scripts/epic38-qa: README, states, gym, notifications)'
type: 'feature'
created: '2026-12-03'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'd0e37562'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-context.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** the owner's review (Story 38.7) walks 31 screens in four sittings and has to reach hard states: the awaiting-registration gate, a suspended gym, expiring and grace members, a fresh onboarding for a phone that is already a member, empty lists, pale and dark gym colours, and a notification history long enough to scroll. EXPERIENCE.md Flow 23 names the existing kits and marks six states "[ASSUMPTION: small addition to a kit]". Today the owner would have to hand-edit the local database for those, and nothing says in which order the four QA seeds (which each delete and recreate their gym and all use the same two phone numbers) may be run, so a walk can lose its data halfway. Two lines of Flow 23 are also wrong (a new member added from the dashboard cannot sign in on the phone with OTP 123456: only two numbers have a test OTP), and the kit scripts still say Expo Go SDK 57 although SDK 58 is installed and the review is on a development build.

**Approach:** Story 38.2 of `epics-mobile-revamp.md` (with the Epic 38 intro, `epic-38-context.md`, EXPERIENCE Flow 23 and its state table, UX-DR196, FR-269) is the source of truth. Local dev tooling only: no screen, no app code, nothing shipped. Four pieces.

1. **Three new scripts** in `scripts/epic38-qa/`, all on the Epic 19 helper library (`scripts/epic19-qa/lib.mjs`, `psql()` through the local database container) and all refusing to run unless the database is local: `states.mjs` (`expiring|grace [A|B]`, `fresh [A|B] named|unnamed`, `suspended on|off [A|B]`, plus the two small states the README row needs and no script had: `active` and `noplan`), `gym.mjs` (`colour pale|dark|reset`, `classes none|restore`) and `notifications.mjs [A|B] en|fr` (about 12 history rows, types N-01 to N-08, read and unread, spread over several days), with a tiny `lib.mjs` of the shared guard and phone-member lookup.
2. **The README** `scripts/epic38-qa/README.md`: the 15-row Flow 23 table (screens, exact command, a column "existing kit" with the verified path, "new in this story" or "manual on the phone"), the order in which to run the seeds for which part of a walk, the end-of-run `node scripts/epic30-31-qa/teardown.mjs` before `scripts/ci-local.sh`, the two Flow 23 corrections, the development-build note, the four unreachable payment rows ("not reachable, follow-up, mark deferred", no set-up), and one device-check line per script.
3. **Wording fixes:** the stale "Expo Go on the phone (SDK 57)" header of `scripts/epic19-qa/start-mobile.sh` and the same wording in `scripts/epic19-qa/README.md` and `scripts/epic30-31-qa/README.md` (SDK 58 is installed; the review uses `MODE=dev-client`). `scripts/epic19-qa/reset.sql` gets one added name in its gym list (`EPIC38 QA SUSPENDED GYM`) so every seed and `teardown.mjs` removes the suspended gym `states.mjs` creates.
4. **Bookkeeping:** the checklist's "Hard states" table (written provisional by 38.1) now points at the README for every command; the 38.1 deferred-work entry that closes here is marked closed; a dated `docs/decisions.md` entry (including which suspended route a rolled-back transaction proved); sprint-status `38-2` to `review` with one `last_updated` line that records the output of each script run once; this spec's closure.

## Boundaries & Constraints

**Always:** every new script calls the local-database guard before it touches anything (the database URL of the dashboard `.env.local`, and `SUPABASE_URL`, `DATABASE_URL`, `POSTGRES_URL` and `NEXT_PUBLIC_SUPABASE_URL` when set, must be `127.0.0.1` or `localhost`; the database is reached only through the `supabase_db_gym_os` container) and prints what it changed. The suspended route is the one a rolled-back transaction on the local database proved. `suspended off` restores the member, and the gym the script created is removed by `off` and by `teardown.mjs`. The subscription dates of `expiring` and `grace` follow the real lifecycle job (`run_subscription_lifecycle_job`: expiring is an expiry date within 7 days, grace is an expiry in the past within `gyms.grace_period_days`). The README ends every run with `node scripts/epic30-31-qa/teardown.mjs` before `scripts/ci-local.sh`. The four payment-unknown rows say "not reachable, follow-up, mark deferred" and give no set-up. The local database is left as it was found (no gym) after the proof runs.

**Never:** touch production, read or use a production credential, or call any hosted URL; change a file under `apps/mobile/src`; rewrite an existing kit (the only edits to existing kit files are the SDK wording, the one `reset.sql` name, and the start-mobile.sh fix below); hand-edit the database from the README (every state has a command or is marked manual); decide an owner decision; push; start another story; close the epic.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Non-local database | `.env.local` or an env var names a hosted URL | the script exits before any query | message names the variable and the value host |
| No QA gym | any script run before a seed | exits with "run a seed first" | no change |
| `expiring A` | phone member A with a dated plan | subscription `expiring_soon`, expiry today + 3 | no dated plan in the gym: exits and names the plans found |
| `grace A` | same | subscription `grace_period`, expiry yesterday, inside `grace_period_days` | `grace_period_days` 0: exits (no grace window can exist) |
| `fresh A named` / `unnamed` | onboarded member | `onboarding_completed_at`, `goal`, `experience_level` null; `unnamed` also nulls `users.display_name` | idempotent |
| `suspended on A` | QA gym active | a second gym inserted already suspended, A a member of it, `users.active_gym_id` pointing at it | second run changes nothing |
| `suspended off A` | A in the suspended gym | membership removed, active gym back to the QA gym, suspended gym removed | nothing to restore: prints so |
| `colour pale|dark` / `reset` | any gym | `primary_color` `#FFF3B0` or `#12122E`; `reset` writes the original, remembered per gym | reset with no remembered original and a fixture colour: NULL (the seeds leave it NULL) |
| `classes none` / `restore` | gym with upcoming sessions | upcoming sessions marked cancelled with a sentinel so the Classes list is empty; `restore` clears exactly those | restore without a prior `none`: changes nothing |
| `notifications A en` | member A | the member's history replaced by 12 rows (N-01 to N-08, mixed read, over about 9 days) in English | `fr` gives French titles and bodies |

</frozen-after-approval>

## Code Map

- `scripts/epic38-qa/lib.mjs` (new) -- the local-database guard, phone-member lookup.
- `scripts/epic38-qa/states.mjs`, `gym.mjs`, `notifications.mjs`, `README.md`, `.gitignore` (new) -- the kit.
- `scripts/epic19-qa/start-mobile.sh`, `scripts/epic19-qa/README.md`, `scripts/epic30-31-qa/README.md`, `scripts/epic19-qa/reset.sql` -- wording and the one added gym name.
- `_bmad-output/implementation-artifacts/epic-38-owner-review-checklist.md` -- the Hard states table points at the README.
- `_bmad-output/implementation-artifacts/deferred-work.md`, `docs/decisions.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, this spec.
- Read only: `scripts/epic18-qa/seed.mjs`, `scripts/epic19-qa/{state,fake-tara,tara,lib,seed}.mjs`, `scripts/epic23-qa/seed.mjs`, `scripts/epic30-31-qa/*.mjs`, `supabase/config.toml`, `apps/mobile/eas.json`, `apps/mobile/src/app/onboarding/otp.tsx`, `apps/mobile/src/lib/notificationsView.ts`, EXPERIENCE.md Flow 23.

## Tasks & Acceptance

**Execution:**
- [x] prove in a rolled-back transaction on the local database which suspended route works (insert already suspended, replica-role update, plain update); record it
- [x] write `lib.mjs`, `states.mjs`, `gym.mjs`, `notifications.mjs`; `node --check` each
- [x] write the README (15 rows, seed order, corrections, development build, device-check lines)
- [x] SDK wording in the three files, the `reset.sql` name, the Hard states table in the checklist
- [x] run each new script once against the local stack (after a seed), record the output, then `teardown.mjs`; the database ends as found
- [x] deferred-work, decisions, sprint-status review line, spec closure; one local commit with "38-2" in the subject

**Acceptance Criteria:**
- Given the 15 Flow 23 rows, then the README has one row per state with screens, exact command and a source column, the order of the four seeds, and ends with the teardown line; the four payment-unknown rows say not reachable.
- Given the two Flow 23 corrections, then the README says only `+237 699000001` and `+237 670000001` have a test OTP (`supabase/config.toml` `[auth.sms.test_otp]`) so a fresh onboarding returns an existing member to not-onboarded, and that the review uses a development build (`development` profile in `apps/mobile/eas.json`, `MODE=dev-client`), and the SDK wording is SDK 58 in the touched files.
- Given `states.mjs`, `gym.mjs` and `notifications.mjs`, then each behaves as the matrix says, refuses a non-local database, prints what it changed, and the suspended route is the one proven.
- Given the kit is helper code, then `node --check` passes on each file, each script was run once and its output is in the sprint-status line, no file under `apps/mobile/src` changed, typecheck, `check:i18n`, mobile test (the review-checklist test stays green), lint (warnings not above 73) and `ci-local --only static` pass (static may fail only on the known `scripts/landing-gate` timing tests: rerun once and say so), and the sprint-status validator passes.
- Given each script, then the README has a device-check line naming the one thing to confirm on the phone.

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`29d8b7d8`) before any code. Baseline from 38.1: 4874 tests in 152 files; this story changes no test and adds none (no file under `apps/mobile/src` changed), so the count stays 4874. New files: `scripts/epic38-qa/{README.md,lib.mjs,states.mjs,gym.mjs,notifications.mjs,.gitignore}`; edited: `scripts/epic19-qa/{start-mobile.sh,README.md,reset.sql}`, `scripts/epic30-31-qa/README.md`, the checklist's Hard states section, `deferred-work.md`, `docs/decisions.md`, `sprint-status.yaml`.

Which suspended route works: proved first, in a rolled-back transaction (insert already suspended: stays suspended; plain `update` as the database owner: silently reverts; update under `session_replication_role = replica`: sticks; gyms after the rollback: 0). The script uses the insert route with a second gym and `users.active_gym_id`, which leaves the QA gym alone; it was proved through a real password sign-in (token `gym_id` is the suspended gym; the gym row reads back with status suspended; the members read is empty). Details in the decisions entry.

Additions beyond the story text, each small and listed in the decisions entry: `states.mjs active|noplan|onboarded` (the README's "active, expiring, grace, expired and no plan" row had no command for active and no plan, and the seeds turned out to leave the phone members not onboarded, which Flow 23 assumed the opposite of); an optional row count for `notifications.mjs` (the 50-row cap check of DW-52); `lib.mjs` (the shared guard); the `QA_EXPO_GO` line of `start-mobile.sh` (a development build must not get the Expo Go stub); one gym name in `scripts/epic19-qa/reset.sql`. `classes none` cancels the sessions with a sentinel timestamp rather than deleting them.

Not proved here: anything on a phone (no development build exists until 38.5); the `start-mobile.sh` change beyond `bash -n`; the Epic 23 seed (read, not run, and it does not use the phone numbers). The scripts were each run once against the local stack after the Epic 30-31 seed, then `node scripts/epic30-31-qa/teardown.mjs` left it as found (0 gyms, 0 members, epoch NULL; the 174 `auth.users` rows of 25 Nov, 30 Nov and 2 Dec that were already there remain).

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `node --check scripts/epic38-qa/*.mjs` -- expected: no output
- `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` -- expected: PASS (known landing-gate timing flake aside)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual check (owner):** after a seed, run one command per script and confirm the one thing the README says on the phone (for example `states.mjs grace A`: Home shows the grace chip and the quieter Check in).
