-- 0199 (Story 39.2): the figures of private.compute_platform_monthly_usage(), and the stored snapshot platform_monthly_usage() reads. Every date is relative to today in Africa/Douala, and every existing gym is left out
-- inside this rolled-back transaction, so the figures are exactly those of the rows seeded here.
--
-- Months are numbered back from the current one (k = 0). Layout:
--   11     before the first counted gym          10  gyms exist, nobody added          9  the base members are added
--    7     first visits (month before is empty)   6  retention, visits per member      5  no visit
--    4     members and staff added                x (2, 3 or 4) a week that runs into month x-1
begin;
select plan(51);

create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000003920' || p)::uuid $$;
create function pg_temp.claims(p_sub uuid, p_gym uuid, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'gym_id', p_gym, 'app_role', p_role, 'aal', 'aal1')::text, true) $$;
create function pg_temp.today() returns date language sql as $$ select (now() at time zone 'Africa/Douala')::date $$;
-- First day of the month k months back.
create function pg_temp.mon(k int) returns date language sql as $$
  select (date_trunc('month', pg_temp.today()::timestamp) - make_interval(months => k))::date $$;
-- The n-th Monday (from 0) of that month, and how many Mondays it has.
create function pg_temp.monday(k int, n int) returns date language sql as $$
  select date_trunc('week', (pg_temp.mon(k) + 6)::timestamp)::date + 7 * n $$;
create function pg_temp.mondays(k int) returns numeric language sql as $$
  select count(*)::numeric from generate_series(0, 4) n where pg_temp.monday(k, n) < pg_temp.mon(k - 1) $$;
create function pg_temp.row_of(k int) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
  select to_jsonb(r) into v from private.compute_platform_monthly_usage() r where r.month = pg_temp.mon(k);
  return v;
end $$;
-- [weekly members, active gyms, visits per member, member retention, gym retention], rounded; null stays null.
create function pg_temp.visit_figures(k int) returns jsonb language sql as $$
  select jsonb_build_array(round((r ->> 'weekly_training_members')::numeric, 4), round((r ->> 'active_gyms')::numeric, 4),
    round((r ->> 'visits_per_active_member')::numeric, 4), round((r ->> 'member_retention')::numeric, 4),
    round((r ->> 'gym_retention')::numeric, 4))
  from pg_temp.row_of(k) r $$;
create function pg_temp.added(k int) returns jsonb language sql as $$
  select jsonb_build_array(r -> 'members_added', r -> 'staff_added') from pg_temp.row_of(k) r $$;
create function pg_temp.visit(p_member text, p_day date, p_voided boolean default false) returns void language sql as $$
  insert into attendance_events (gym_id, member_id, checked_in_at, checked_out_at, visit_day, voided_at, voided_by, void_reason)
  select m.gym_id, m.id, (p_day + time '12:00') at time zone 'Africa/Douala', (p_day + time '13:00') at time zone 'Africa/Douala',
         p_day, case when p_voided then now() end, case when p_voided then m.user_id end, case when p_voided then 'entered by mistake' end
  from members m where m.id = pg_temp.u(p_member) $$;
create function pg_temp.person(p_id text, p_gym text, p_role member_role, p_at timestamp) returns void language sql as $$
  insert into auth.users (id) values (pg_temp.u(p_id));
  insert into members (id, gym_id, user_id, role, name, created_at)
  values (pg_temp.u(p_id), pg_temp.u(p_gym), pg_temp.u(p_id), p_role, 'P' || p_id, p_at at time zone 'Africa/Douala') $$;

insert into auth.users (id) values (pg_temp.u('01')), (pg_temp.u('07'));
update users set is_super_admin = true where id = pg_temp.u('01');
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = true where not excluded_from_metrics;
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);

-- ---- no counted gym at all ---------------------------------------------------------------------------------------
select is((select count(*)::int from private.compute_platform_monthly_usage() r where num_nonnulls(r.weekly_training_members, r.active_gyms,
  r.visits_per_active_member, r.members_added, r.staff_added, r.member_retention, r.gym_retention) = 0), 12,
  'no counted gym: 12 months, every figure no data');

-- ---- seed: gyms A (30) and B (31) counted, C (32) left out -------------------------------------------------------
insert into tiers (id, name, monthly_price, annual_price, member_cap) values (pg_temp.u('20'), 'Usage Tier', 5000, 50000, 100);
insert into gyms (id, name, tier_id, allow_gymos_support, created_at)
select pg_temp.u(x), 'Usage ' || x, pg_temp.u('20'), true, (pg_temp.mon(10) + time '12:00') at time zone 'Africa/Douala'
from unnest(array['30', '31', '32']) x;
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = true where id = pg_temp.u('32');
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);

select pg_temp.person('41', '30', 'member', pg_temp.mon(9) + time '12:00');
select pg_temp.person('42', '30', 'member', pg_temp.mon(9) + time '12:00');
select pg_temp.person('43', '31', 'member', pg_temp.mon(9) + time '12:00');
select pg_temp.person('44', '30', 'coach', pg_temp.mon(9) + time '12:00');
select pg_temp.person('45', '32', 'member', pg_temp.mon(9) + time '12:00');

-- Month 4: two members (one deactivated since), one added at 00:30 local on the 1st (still the previous day in UTC), one staff,
-- one support row, one member of the left-out gym.
select pg_temp.person('51', '30', 'member', pg_temp.mon(4) + time '12:00');
select pg_temp.person('52', '31', 'member', pg_temp.mon(4) + time '12:00');
update members set deactivated_at = now() where id = pg_temp.u('52');
select pg_temp.person('53', '30', 'member', pg_temp.mon(4) + time '00:30');
select pg_temp.person('54', '30', 'receptionist', pg_temp.mon(4) + time '12:00');
select pg_temp.person('55', '32', 'member', pg_temp.mon(4) + time '12:00');
insert into private.support_accounts (user_id, activated_at) values (pg_temp.u('07'), now());
insert into public.support_assignments (id, support_user_id, gym_id, state, activated_at)
values (pg_temp.u('60'), pg_temp.u('07'), pg_temp.u('30'), 'active', now());
select private.support_set_membership(pg_temp.u('60'), true);
update members set created_at = (pg_temp.mon(4) + time '12:00') at time zone 'Africa/Douala' where gym_id = pg_temp.u('30') and role = 'support';

-- Month 7: members 41, 42 (gym A) in the first week, 43 (gym B) in the second.
select pg_temp.visit('41', pg_temp.monday(7, 0));
select pg_temp.visit('42', pg_temp.monday(7, 0));
select pg_temp.visit('43', pg_temp.monday(7, 1));
-- Month 6: only 41 comes back, on two days (twice on the first). The rest must not count.
select pg_temp.visit('41', pg_temp.monday(6, 0));
select pg_temp.visit('41', pg_temp.monday(6, 0));
select pg_temp.visit('41', pg_temp.monday(6, 0) + 1);
select pg_temp.visit('42', pg_temp.monday(6, 0), true);
select pg_temp.visit('44', pg_temp.monday(6, 0));
select pg_temp.visit('45', pg_temp.monday(6, 0));

-- ---- shape -------------------------------------------------------------------------------------------------------
select results_eq($$select month, in_progress from private.compute_platform_monthly_usage()$$,
  $$select pg_temp.mon(k), k = 0 from generate_series(11, 0, -1) k$$, '12 months, oldest first, only the current one in progress');

-- ---- before the first gym, and a gym with nobody added -----------------------------------------------------------
select is(pg_temp.visit_figures(11) || pg_temp.added(11), '[null, null, null, null, null, null, null]'::jsonb,
  'before the first counted gym: every figure no data');
select is(pg_temp.added(10), '[0, 0]'::jsonb, 'a gym exists and nobody was added: zero, not no data');
select is(pg_temp.visit_figures(10), '[null, null, null, null, null]'::jsonb, 'no visit: visit figures no data');
select is(pg_temp.added(9), '[3, 1]'::jsonb, 'added: members and staff apart, the left-out gym not counted');

-- ---- retention and visits per member -----------------------------------------------------------------------------
select is(pg_temp.visit_figures(7),
  jsonb_build_array(round(3 / pg_temp.mondays(7), 4), round(2 / pg_temp.mondays(7), 4), 1.0000, null, null),
  'weekly averages over every finished week; nobody the month before: retention no data');
select is(pg_temp.visit_figures(6),
  jsonb_build_array(round(1 / pg_temp.mondays(6), 4), round(1 / pg_temp.mondays(6), 4), 2.0000, 0.3333, 0.5000),
  'distinct visit days per member; voided, staff and left-out visits not counted; 1 of 3 members and 1 of 2 gyms kept');
select is(pg_temp.visit_figures(5), '[null, null, null, null, null]'::jsonb,
  'a month with no visit: no data, not 0 percent, though the month before had visits');

-- ---- members and staff added -------------------------------------------------------------------------------------
select is(pg_temp.added(4), '[3, 1]'::jsonb,
  'deactivated rows count, gym-local month, support and the left-out gym in neither');
select is(pg_temp.added(5), '[0, 0]'::jsonb, 'the 00:30 row is not in the previous month');

-- control: the left-out gym's rows are what is missing
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = false where id = pg_temp.u('32');
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);
select is(pg_temp.added(4), '[4, 1]'::jsonb, 'control: counted again, its member is added');
select isnt(pg_temp.visit_figures(6) ->> 0, round(1 / pg_temp.mondays(6), 4)::text, 'control: and its visit counts');
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = true where id = pg_temp.u('32');
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);

-- ---- a week across two months ------------------------------------------------------------------------------------
-- x: the latest month, two back or more, that does not end on a Sunday, so its last week runs into month x-1.
select set_config('gymos_test.x', (select min(k)::text from generate_series(2, 4) k where extract(isodow from pg_temp.mon(k - 1) - 1) <> 7), true);
create function pg_temp.x() returns int language sql as $$ select current_setting('gymos_test.x')::int $$;
select pg_temp.visit('41', pg_temp.monday(pg_temp.x(), 0));
select pg_temp.visit('43', pg_temp.mon(pg_temp.x() - 1)); -- the 1st of the next month, in the last week of month x
select is(pg_temp.visit_figures(pg_temp.x()) - 3 - 3,
  jsonb_build_array(round(2 / pg_temp.mondays(pg_temp.x()), 4), round(2 / pg_temp.mondays(pg_temp.x()), 4), 1.0000),
  'the week and its visit are in the earlier month''s weekly figures, not its per-month figures');
select is(pg_temp.visit_figures(pg_temp.x() - 1), '[null, null, 1.0000, 0.0000, 0.0000]'::jsonb,
  'the visit counts in the later month''s per-month figures; nobody kept is 0, not no data');

-- ---- unfinished week and current month ---------------------------------------------------------------------------
select pg_temp.visit('41', pg_temp.mon(1));
select set_config('gymos_test.before', jsonb_build_array(pg_temp.row_of(0) -> 'weekly_training_members', pg_temp.row_of(0) -> 'active_gyms',
  pg_temp.row_of(1) -> 'weekly_training_members', pg_temp.row_of(1) -> 'active_gyms')::text, true);
select pg_temp.visit('42', pg_temp.today());
select pg_temp.visit('43', pg_temp.today());
select is(jsonb_build_array(pg_temp.row_of(0) -> 'weekly_training_members', pg_temp.row_of(0) -> 'active_gyms',
  pg_temp.row_of(1) -> 'weekly_training_members', pg_temp.row_of(1) -> 'active_gyms'),
  current_setting('gymos_test.before')::jsonb, 'visits this week are in no weekly average');
select is((pg_temp.row_of(0) ->> 'visits_per_active_member')::numeric, 1::numeric, 'but they are in the current month''s per-month figures');
select is(pg_temp.visit_figures(0) -> 3, 'null'::jsonb, 'current month: member retention no data');
select is(pg_temp.visit_figures(0) -> 4, 'null'::jsonb, 'current month: gym retention no data');
select is(pg_temp.row_of(0) -> 'in_progress', 'true'::jsonb, 'current month is in progress');

-- ---- the stored snapshot -----------------------------------------------------------------------------------------
create function pg_temp.stored(k int) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
  select to_jsonb(r) into v from public.platform_monthly_usage() r where r.month = pg_temp.mon(k);
  return v;
end $$;
create function pg_temp.runs(p_status job_status) returns int language sql as $$
  select count(*)::int from job_runs where job_name = 'platform_monthly_usage' and status = p_status $$;
select set_config('gymos_test.ok', pg_temp.runs('success')::text, true);
select private.refresh_platform_monthly_usage();
select is(pg_temp.runs('success') - current_setting('gymos_test.ok')::int, 1, 'a refresh is recorded in job_runs');
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select results_eq(
  $$select month, in_progress, weekly_training_members, active_gyms, visits_per_active_member, members_added, staff_added,
           member_retention, gym_retention from public.platform_monthly_usage()$$,
  $$select * from private.compute_platform_monthly_usage()$$, 'the page reads what was computed');
select is((pg_temp.stored(0) ->> 'computed_at')::timestamptz, now(), 'and is told when');
-- Month 4 may or may not hold the week-across-months visits, so compare with what it held.
select set_config('gymos_test.stored', (pg_temp.stored(4) - 'computed_at')::text, true);
select pg_temp.visit('42', pg_temp.mon(4));
select pg_temp.visit('42', pg_temp.mon(4) + 1);
select is(pg_temp.stored(4) - 'computed_at', current_setting('gymos_test.stored')::jsonb, 'a later visit is not in the stored figures until a refresh');
select isnt(pg_temp.row_of(4) -> 'visits_per_active_member', current_setting('gymos_test.stored')::jsonb -> 'visits_per_active_member',
  'control: the computation does see it');

-- the exclusion switch only marks the figures stale; the minute job recomputes them
create function pg_temp.marks() returns int language sql as $$ select count(*)::int from private.platform_monthly_usage_stale $$;
create function pg_temp.switch(p_excluded boolean) returns void language plpgsql as $$
begin
  perform pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
  set local role authenticated;
  perform set_gym_excluded_from_metrics(pg_temp.u('32'), p_excluded);
  reset role;
end $$;
delete from private.platform_monthly_usage_stale where true;
select set_config('gymos_test.ok', pg_temp.runs('success')::text, true);
select private.refresh_platform_monthly_usage_if_stale();
select is(pg_temp.runs('success') - current_setting('gymos_test.ok')::int, 0, 'nothing marked: the minute job does nothing');
select pg_temp.switch(false);
select is(jsonb_build_array(pg_temp.marks(), pg_temp.runs('success') - current_setting('gymos_test.ok')::int, pg_temp.stored(4) -> 'members_added'),
  '[1, 0, 3]'::jsonb, 'counting a gym again marks the figures stale and computes nothing');
select private.refresh_platform_monthly_usage_if_stale();
select is(jsonb_build_array(pg_temp.marks(), pg_temp.runs('success') - current_setting('gymos_test.ok')::int, pg_temp.stored(4) -> 'members_added'),
  '[0, 1, 4]'::jsonb, 'the minute job refreshes and clears the mark');
select pg_temp.switch(false);
select is(pg_temp.marks(), 0, 'the same value again marks nothing');
select pg_temp.switch(true);
select is(pg_temp.marks(), 1, 'leaving a gym out marks them too');

-- a change that lands while a refresh is computing: its mark is made after the clearing, and survives
create function pg_temp.mark_mid_refresh() returns trigger language plpgsql as $$
begin insert into private.platform_monthly_usage_stale default values; return null; end $$;
create trigger mid before insert on private.platform_monthly_usage_snapshot for each statement execute function pg_temp.mark_mid_refresh();
select private.refresh_platform_monthly_usage_if_stale();
drop trigger mid on private.platform_monthly_usage_snapshot;
select is(pg_temp.marks(), 1, 'a mark made during a refresh is kept for the next run');
select private.refresh_platform_monthly_usage_if_stale();
select is(jsonb_build_array(pg_temp.marks(), pg_temp.stored(4) -> 'members_added'), '[0, 3]'::jsonb, 'and the next run clears it');

-- a failing refresh keeps the old rows, clears the mark (the hourly run retries) and is recorded
create function pg_temp.boom() returns trigger language plpgsql as $$ begin raise exception 'boom'; end $$;
create trigger boom before insert on private.platform_monthly_usage_snapshot for each row execute function pg_temp.boom();
select set_config('gymos_test.failed', pg_temp.runs('failure')::text, true);
select set_config('gymos_test.audit', (select count(*) from audit_log where action_type = 'platform_monthly_usage_job_failure')::text, true);
select pg_temp.switch(false);
select private.refresh_platform_monthly_usage_if_stale();
drop trigger boom on private.platform_monthly_usage_snapshot;
select is(jsonb_build_array(pg_temp.stored(4) -> 'members_added', pg_temp.marks(), pg_temp.runs('failure') - current_setting('gymos_test.failed')::int),
  '[3, 0, 1]'::jsonb, 'the old rows stay, the mark is cleared, and the failure is in job_runs');
select is((select count(*)::int from audit_log where action_type = 'platform_monthly_usage_job_failure')
  - current_setting('gymos_test.audit')::int, 1, 'and in the audit log');
select pg_temp.switch(true);

-- the jobs, and what no client can reach
select is((select schedule || ' ' || btrim(command) from cron.job where jobname = 'platform_monthly_usage'),
  '20 * * * * select private.refresh_platform_monthly_usage();', 'one hourly job');
select is((select schedule || ' ' || btrim(command) from cron.job where jobname = 'platform_monthly_usage_stale'),
  '* * * * * select private.refresh_platform_monthly_usage_if_stale();', 'and one every minute for stale figures');
select ok(not exists (
  select 1 from unnest(array['anon', 'authenticated', 'service_role']) r, unnest(array['select', 'insert', 'update', 'delete']) p
  where has_table_privilege(r, 'private.platform_monthly_usage_stale', p)), 'no client role can read or write the stale marks');
select ok(not exists (
  select 1 from unnest(array['anon', 'authenticated', 'service_role']) r, unnest(array['select', 'insert', 'update', 'delete']) p
  where has_table_privilege(r, 'private.platform_monthly_usage_snapshot', p)), 'no client role has a privilege on the snapshot');
select ok((select relrowsecurity from pg_class where oid = 'private.platform_monthly_usage_snapshot'::regclass), 'and it has row level security');
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
set local role authenticated;
select throws_ok($$select * from private.platform_monthly_usage_snapshot$$, '42501', null, 'not even a super admin reads it directly');
reset role;
select ok(not exists (
  select 1 from unnest(array['anon', 'authenticated', 'service_role']) r,
    unnest(array['private.refresh_platform_monthly_usage()', 'private.refresh_platform_monthly_usage_if_stale()',
      'private.compute_platform_monthly_usage()']) fn
  where has_function_privilege(r, fn, 'execute')), 'no client role can run the refresh or the computation');

-- ---- wrong callers -----------------------------------------------------------------------------------------------
set local role anon;
select throws_ok($$select * from platform_monthly_usage()$$, '42501', null, 'anon is refused');
reset role;
select pg_temp.claims(pg_temp.u('41'), pg_temp.u('30'), 'member');
set local role authenticated;
select throws_ok($$select * from platform_monthly_usage()$$, 'P0001', 'permission denied', 'member is refused');
select pg_temp.claims(pg_temp.u('44'), pg_temp.u('30'), 'owner');
select throws_ok($$select * from platform_monthly_usage()$$, 'P0001', 'permission denied', 'owner is refused');
select pg_temp.claims(pg_temp.u('07'), pg_temp.u('30'), 'support');
select throws_ok($$select * from platform_monthly_usage()$$, 'P0001', 'permission denied', 'support is refused');
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select lives_ok($$select * from platform_monthly_usage()$$, 'super admin may call it');
reset role;
select ok(not has_function_privilege('anon', 'public.platform_monthly_usage()', 'execute'), 'no anon EXECUTE');

-- ---- added last: these change months asserted above ----------------------------------------------------------------
-- Four Mondays running, so all four week positions of a 4-week block are read whatever the date.
select pg_temp.visit('42', pg_temp.monday(9, n)) from generate_series(0, 3) n;
select is(pg_temp.visit_figures(9) - 2 - 2 - 2, jsonb_build_array(round(4 / pg_temp.mondays(9), 4), round(4 / pg_temp.mondays(9), 4)),
  'every week of a 4-week block counts');

-- The oldest month shown takes its retention from the month before it, the 12th back.
-- A gym as old as that month, so it is not before the first gym (it is also the far-zone gym below).
insert into gyms (id, name, tier_id, timezone, created_at)
values (pg_temp.u('33'), 'Usage Far', pg_temp.u('20'), 'Pacific/Kiritimati', (pg_temp.mon(12) + time '12:00') at time zone 'UTC');
select pg_temp.visit('41', pg_temp.mon(12));
select pg_temp.visit('42', pg_temp.mon(12));
select pg_temp.visit('41', pg_temp.mon(11));
select is(pg_temp.visit_figures(11) - 0 - 0 - 0, '[0.5000, 1.0000]'::jsonb, 'the oldest month has its retentions');

-- UTC+14: 20:00 UTC on the last day of month 4 is already month 3 in the gym.
insert into auth.users (id) values (pg_temp.u('56'));
insert into members (id, gym_id, user_id, role, name, created_at)
values (pg_temp.u('56'), pg_temp.u('33'), pg_temp.u('56'), 'member', 'Far', (pg_temp.mon(3) - 1 + time '20:00') at time zone 'UTC');
select is(pg_temp.added(3) || pg_temp.added(4), '[1, 0, 3, 1]'::jsonb, 'added in the month of the gym''s own zone, not of UTC');

-- A statement timeout is recorded as a failure, not lost with the run.
create or replace function private.compute_platform_monthly_usage()
returns table (month date, in_progress boolean, weekly_training_members numeric, active_gyms numeric,
  visits_per_active_member numeric, members_added bigint, staff_added bigint, member_retention numeric, gym_retention numeric)
language plpgsql as $$ begin perform pg_sleep(5); end $$;
select set_config('gymos_test.failed', pg_temp.runs('failure')::text, true);
set local statement_timeout = '1s';
select private.refresh_platform_monthly_usage();
set local statement_timeout = 0;
select is(pg_temp.runs('failure') - current_setting('gymos_test.failed')::int, 1, 'a statement timeout is in job_runs');

select * from finish();
rollback;
