#!/usr/bin/env bash
# Local mirror of .github/workflows/ci.yml -- run this BEFORE merging anything,
# so GitHub Actions only ever runs once per epic (the epic -> master PR).
#
#   scripts/ci-local.sh              # everything CI runs
#   scripts/ci-local.sh --fast       # static + pgTAP + vitest, skip the E2E (inner loop)
#   scripts/ci-local.sh --only e2e   # one stage: static | deno | pgtap | unit | layout | e2e
#
# Stages and what they mirror in ci.yml:
#   static  typecheck job: typecheck, lint (dashboard, super-admin, landing, page-templates, mobile), i18n parity, migration guardrails, require-db-backup test
#   deno    typecheck job: deno test for supabase/functions/payment-webhook and supabase/functions/page-media-purge
#   pgtap   rls-tests job: supabase/tests/*.sql
#   unit    typecheck job: vitest for @gymos/dashboard, mobile, super-admin, types, page-templates (conformance, DOM) and landing
#   layout  typecheck job: the page-template conformance layout stage in headless Chromium (Story 24.10; a missing browser fails)
#   e2e     e2e-tests job: Playwright against the local Supabase (dashboard AND landing servers; Story 24.12 adds the landing-page spec)
#
# Scheduling (4 cores / ~5 GB): static + pgtap run concurrently (both light),
# then vitest alone (it already fans out across every core; overlapping it with
# a Next build makes its timeouts flake), then E2E alone (workers: 1 by design,
# it shares one Supabase instance).
#
# pgTAP runs serially (~15 s) against the shared DB; -j4 on the same database
# is not safe to assume (files insert fixed ids). A pristine database is a
# precondition: against a dev DB holding QA data, 3 files fail deterministically
# (gym_payment_credentials_rls, payment_reconciliation_job,
# registration_fee_tara_collection.negative -- they count rows globally).
#
# Requires the local Supabase stack running (`supabase start`).
set -uo pipefail

cd "$(dirname "$0")/.."
ROOT=$PWD
LOG_DIR=${CI_LOCAL_LOG_DIR:-/tmp/ci-local-logs}
mkdir -p "$LOG_DIR"
SUPABASE="$ROOT/node_modules/.bin/supabase"
DB_CONTAINER=supabase_db_gym_os
DB_PORT=54322

MODE=all
ONLY=""
while [ $# -gt 0 ]; do
  case "$1" in
    --fast) MODE=fast ;;
    --only) ONLY=${2:-}; shift ;;
    -h|--help) sed -n '2,25p' "$0"; exit 0 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
  shift
done

want() { # want <stage>
  if [ -n "$ONLY" ]; then [ "$ONLY" = "$1" ]; return; fi
  [ "$MODE" = fast ] && [ "$1" = e2e ] && return 1
  return 0
}

run_stage() { # run_stage <name> <function> -- logs to $LOG_DIR/<name>.log, result to <name>.status
  local name=$1 fn=$2 start=$SECONDS res=FAIL
  rm -f "$LOG_DIR/$name.status"
  if "$fn" >"$LOG_DIR/$name.log" 2>&1; then res=PASS; fi
  echo "$res $((SECONDS - start))" >"$LOG_DIR/$name.status"
  echo "  [$name] $res ($((SECONDS - start))s)  log: $LOG_DIR/$name.log"
}

stage_static() {
  # NOT `set -e`: run_stage calls this as the condition of an `if`, where errexit is ignored,
  # so only the LAST command's status counted and a failing lint was reported as PASS
  # (found 2026-10-12: GitHub typecheck failed on lint errors this gate had passed).
  pnpm run typecheck || return 1
  npx turbo run lint --filter=@gymos/dashboard --filter=@gymos/super-admin --filter=@gymos/landing --filter=@gymos/page-templates --filter=@gymos/mobile || return 1
  pnpm run check:i18n || return 1
  pnpm run check:migrations || return 1
  # Story 23.9: payment initiators and credential lookups verify under payments.credentials_id
  pnpm run check:credentials-id || return 1
  # Story 24.2: no gym name can collide with a zone label; VERCEL_ENV / VERCEL_GIT_COMMIT_SHA are read in one module per app
  pnpm run check:reserved-labels || return 1
  pnpm run check:host-neutral-env || return 1
  # Story 24.4: apps/landing holds no Supabase library or key (AD-42)
  pnpm run check:landing-no-supabase || return 1
  # Epic 24 retro D1 (PR #123): no Server Component imports a value from a "use client" module (React #441 in production)
  pnpm run check:client-boundary || return 1
  # Story 27.1: no new base-table reader of attendance_events (counts read attendance_counted / member_visit_days)
  pnpm run check:attendance-readers || return 1
  pnpm run test:guardrails || return 1
  # The deploy scripts refuse to apply a migration without a green db-backup run (against a fake gh; never touches GitHub).
  bash "$ROOT/scripts/require-db-backup.test.sh" || return 1
  # The gate itself: every stage command can fail its stage (the 2026-10-17 false green), and run_stage turns a failure red.
  bash "$ROOT/scripts/ci-local.selftest.sh" || return 1
}

stage_deno() {
  # Story 22.4: the payment-webhook initiate routes verify the JWT and authorize before any write
  # or provider call; nothing else gates that wiring (check:claims exempts the file wholesale).
  local deno_bin
  deno_bin=$(command -v deno || true)
  [ -z "$deno_bin" ] && [ -x "$HOME/.deno/bin/deno" ] && deno_bin="$HOME/.deno/bin/deno"
  [ -z "$deno_bin" ] && deno_bin=$(ls "$HOME"/.npm/_npx/*/node_modules/@deno/linux-x64-glibc/deno 2>/dev/null | head -1)
  if [ -z "$deno_bin" ]; then
    echo "deno not found (install it, or run: npx -y deno --version to cache the npm binary)." >&2
    return 1
  fi
  (cd "$ROOT/supabase/functions/payment-webhook" && "$deno_bin" test --allow-all .) || return 1
  # Story 24.11: the page-media purge (list, delete, mark after a confirmed delete, orphan sweep, one job_runs row; the bearer secret fails closed)
  (cd "$ROOT/supabase/functions/page-media-purge" && "$deno_bin" test --allow-all .) || return 1
}

# Story 24.12: the landing-page E2E spec removes its gyms, but audit_log is append-only for service_role and gym_id is set null when the gym goes, so
# its `gym_page_*` and `page_name_*` rows stay behind. gym_page_publish.negative.test.sql asserts that NO such audit row exists database-wide, so the
# previous run's leftovers would fail it. Only orphaned page rows (no gym) are removed, as the DB owner; pgTAP's own fixtures roll back.
# Story 25.6: the directory spec sets each gym's category through the Owner's RPC, which writes a `gym_category_changed` row; gym_category.negative.test.sql
# asserts that no refusal wrote one database-wide, so those orphans are removed too.
clean_orphaned_page_audit_rows() {
  psql_local -c "delete from audit_log where gym_id is null and (action_type like 'gym\_page\_%' or action_type like 'page\_name\_%' or action_type = 'gym_category_changed')" >/dev/null || return 1
}

stage_pgtap() {
  clean_orphaned_page_audit_rows || return 1
  # explicit `|| return 1` (see stage_static): `set -e` is ignored when run_stage calls this in an `if`
  PGTAP_JOBS="${PGTAP_JOBS:-1}" bash "$ROOT/scripts/pgtap-run.sh" || return 1
  # The same files through the REAL pg_prove, the parser CI uses (Epic 24 retro, lesson 1: pgtap-run.sh passed files that CI rejected).
  bash "$ROOT/scripts/pgprove-run.sh" || return 1
  # Refund-vs-consume and loyalty-ledger race (two real sessions; pgTAP runs one). Epic 19 R-1, Epic 20 R-1.
  bash "$ROOT/scripts/session-refund-race.sh" || return 1
  # Single-use consumption: two simultaneous scans, a stale visit, refund vs scan (two real sessions; Story 28.2, NFR-021).
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" bash "$ROOT/scripts/single-use-race.sh" || return 1
  # Book vs slot edit (50 iterations), the 14th vs 15th slot, a materializer run behind a slot edit, and book vs cancel class (two real sessions; Stories 29.1 and 29.2, FR-244).
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" bash "$ROOT/scripts/class-slot-race.sh" || return 1
  # Member lock on every check-in, charging or not; a second scan must wait behind it (two real sessions; Story 27.2, NFR-021).
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" bash "$ROOT/scripts/check-in-member-lock-race.sh" || return 1
  # Engagement settle against an offline check-in behind a held member lock, both queue orders, 8 iterations (two real sessions plus a holder; Story 30.2, NFR-028).
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" bash "$ROOT/scripts/engagement-race.sh" || return 1
  # The plan correction against complete_verified_payment, confirm_renewal, the Tara initiation and the lifecycle job, both orders (two real sessions; Story 27.4, NFR-021).
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" bash "$ROOT/scripts/correct-plan-race.sh" || return 1
  # job-runs-alert.sql against fixtures (Epic 20 R-4).
  bash "$ROOT/scripts/job-runs-alert.test.sh" || return 1
  # Super Admin aal2 enable/reset operator scripts against fixtures on the local DB (Story 22.6).
  bash "$ROOT/scripts/super-admin-aal2.test.sh" || return 1
  # Assign / confirm vs the Owner switch on one gym (two real sessions; Story 23.5).
  bash "$ROOT/scripts/support-assignments-race.test.sh" || return 1
  # The landing reader's two statements run as public_site_reader against the migrated schema (Story 24.10 review pass 2).
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" bash "$ROOT/scripts/public-site-reader-sql.test.sh" || return 1
  # The media purge staleness check (the staging detector for a dead job) against the migrated schema (Story 24.12 review).
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" bash "$ROOT/scripts/landing-gate/purge-staleness.test.sh" || return 1
  # Claim-read inventory (Story 22.2; enforcing since 22.4): any non-exempt claim-only / null-unsafe entry fails.
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" pnpm run check:claims || return 1
  # Coach picker isolation (Story 29.4, FR-247): no picker function reaches a progress table, a body column or the progress bucket; not a support capability.
  DB_CONTAINER="${DB_CONTAINER:-supabase_db_gym_os}" pnpm run check:coach-picker || return 1
}

stage_unit() {
  # --concurrency=1 (Story 24.11 review): dashboard, mobile and super-admin together on 4 cores starved the super-admin form tests of their 5 s
  # timeouts in four runs in a row (a different 1 to 6 tests each time, all green one package at a time). The three run one after the other.
  npx turbo run test --filter=@gymos/dashboard --filter=@gymos/mobile --filter=@gymos/super-admin --concurrency=1 || return 1
  # Story 24.10: the page-template, types and landing suites run AFTER, not beside, the three above: seven vitest runs at once starved the
  # super-admin form tests of their 5 s timeouts (they pass alone and in the original three-package run).
  npx turbo run test --filter=@gymos/types --filter=@gymos/page-templates --filter=@gymos/landing || return 1
}

stage_layout() {
  # Story 24.10: every registered page template is rendered at 360, 768, 1280 and 1366 px in headless Chromium (no horizontal scroll, contact
  # inside the first screen, 44 px targets, AA contrast, source order = visual order, CSP enforced). Idempotent browser install, as for the E2E.
  (cd packages/page-templates && npx playwright install chromium) || return 1
  npx turbo run test:layout --filter=@gymos/page-templates || return 1
}

psql_local() {
  docker exec -e PGPASSWORD=postgres "$DB_CONTAINER" psql -U postgres -h 127.0.0.1 -At "$@"
}

# The E2E seed needs a database that looks like CI's: no other row may own the
# phones it inserts (migration 0094 forbids a staff/member phone clash), and a
# previous aborted run must not have left its fixture gym behind. Fail in a
# second here instead of after a 70 s Next build.
e2e_preflight() {
  local clash leftovers
  clash=$(psql_local -c "select count(*) from members m join gyms g on g.id = m.gym_id
    where g.name not like 'E2E Fixture Gym%'
      and regexp_replace(m.phone, '\D', '', 'g') in ('237670000001','237680000101','237680000102','237680000103','237680000104')") || return 2
  leftovers=$(psql_local -c "select count(*) from gyms where name like 'E2E Fixture Gym%'") || return 2
  if [ "$clash" != 0 ] || [ "$leftovers" != 0 ]; then
    echo "E2E preflight FAILED: the local database is not clean enough for the E2E seed."
    [ "$clash" != 0 ] && echo "  - $clash non-E2E member(s) already own an E2E fixture phone (dev seed data?)."
    [ "$leftovers" != 0 ] && echo "  - $leftovers leftover 'E2E Fixture Gym' row(s) from an aborted run."
    echo "  Reset the local DB (supabase db reset) or remove those rows, then re-run."
    return 1
  fi
}

run_e2e_suite() {
  CI=1 npx turbo run test:e2e --filter=@gymos/dashboard || return 1
}

stage_e2e() {
  e2e_preflight || return 1
  eval "$("$SUPABASE" status -o env 2>/dev/null)" || return 1
  : "${API_URL:?supabase status did not export API_URL -- is the local stack running?}" || return 1
  export NEXT_PUBLIC_SUPABASE_URL=$API_URL
  export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY
  export SUPABASE_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY
  export DASHBOARD_APP_URL=http://127.0.0.1:3100
  # Story 24.12: the landing-page spec starts apps/landing as a second Playwright webServer, which reads the database as the REAL public_site_reader
  # role. The role has no password in a migration, so set a throwaway one on this local database (role-level change, no table touched), and give the
  # landing server its PUBLIC_SITE_* variables. Fails here, in a second, if the role is missing (migrations 0160 and later not applied: psql names the role).
  export PUBLIC_SITE_READER_PASSWORD=e2e-reader-local-only
  psql_local -c "alter role public_site_reader password '$PUBLIC_SITE_READER_PASSWORD'" >/dev/null || return 1
  export PUBLIC_SITE_ROOT_DOMAIN=localhost PUBLIC_SITE_READER_HOST=127.0.0.1 PUBLIC_SITE_READER_PORT=54322 PUBLIC_SITE_READER_DATABASE=postgres PUBLIC_SITE_READER_USER=public_site_reader
  export PUBLIC_SITE_MEDIA_ORIGIN=$API_URL
  # Idempotent (no-op once cached); CI does the same before the suite.
  (cd apps/dashboard && npx playwright install chromium) || return 1
  # CI=1 matches the Actions environment: retries: 1, no server reuse, html report.
  # The suite's own result is kept, the orphaned page audit rows are removed WHETHER OR NOT it passed (a failing run leaves them too, and the next
  # pgTAP stage would then fail on an unrelated message), and the suite's result is returned last.
  if run_e2e_suite; then e2e_rc=0; else e2e_rc=1; fi
  clean_orphaned_page_audit_rows || return 1
  return $e2e_rc
}

echo "ci-local: $(git rev-parse --short HEAD) on $(git rev-parse --abbrev-ref HEAD)"
if [ -n "$(git status --porcelain)" ]; then
  echo "WARNING: working tree is dirty -- the result will not describe a commit." >&2
fi

if ! docker ps --format '{{.Names}}' | grep -qx "$DB_CONTAINER"; then
  echo "Local Supabase DB container '$DB_CONTAINER' is not running (supabase start)." >&2
  exit 2
fi

START=$SECONDS
STAGES=()
pids=()
if want static; then STAGES+=(static); run_stage static stage_static & pids+=($!); fi
if want deno;   then STAGES+=(deno);   run_stage deno   stage_deno   & pids+=($!); fi
for p in "${pids[@]:-}"; do [ -n "$p" ] && wait "$p"; done
# pgtap runs ALONE (Epic 24 retro, lesson 1): it used to share the machine with the lint/typecheck/deno stages, and its lock-wait timing
# assertions (support-assignments-race) and some files failed in full runs and passed alone (24-11, 24-12, 24-13 build notes).
if want pgtap;  then STAGES+=(pgtap);  run_stage pgtap  stage_pgtap; fi
if want unit; then STAGES+=(unit); run_stage unit stage_unit; fi
if want layout; then STAGES+=(layout); run_stage layout stage_layout; fi
if want e2e;  then STAGES+=(e2e);  run_stage e2e  stage_e2e;  fi

echo
failed=0
for s in "${STAGES[@]}"; do
  read -r res secs <"$LOG_DIR/$s.status"
  printf '  %-7s %s (%ss)\n' "$s" "$res" "$secs"
  [ "$res" = PASS ] || failed=1
done
echo "total: $((SECONDS - START))s"

STAMP="$(git rev-parse --git-dir)/ci-local-pass"
if [ "$failed" = 0 ] && [ -z "$ONLY" ] && [ "$MODE" = all ] && [ -z "$(git status --porcelain)" ]; then
  echo "$(git rev-parse HEAD) $(date -u +%FT%TZ)" >"$STAMP"
  echo "GREEN: full local CI passed for $(git rev-parse --short HEAD) (stamp written)."
else
  rm -f "$STAMP"
  [ "$failed" = 0 ] && echo "Stages passed, but this was a partial/dirty run -- no merge stamp written."
fi
exit "$failed"
