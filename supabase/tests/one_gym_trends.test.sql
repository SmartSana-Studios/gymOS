-- 0201 (Story 39.4): one gym's figures, gym_monthly_trends() and gym_last_visits(). Every date is relative to today in
-- Africa/Douala, and every existing gym is left out inside this rolled-back transaction.
--
-- Months are numbered back from the current one (k = 0). Gym A (30) and B (31) are created in month 6, N (32) this month,
-- Z (33) in month 6 and never visited.
begin;
select plan(25);

create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000003940' || p)::uuid $$;
create function pg_temp.claims(p_sub uuid, p_gym uuid, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'gym_id', p_gym, 'app_role', p_role, 'aal', 'aal1')::text, true) $$;
create function pg_temp.today() returns date language sql as $$ select (now() at time zone 'Africa/Douala')::date $$;
create function pg_temp.mon(k int) returns date language sql as $$
  select (date_trunc('month', pg_temp.today()::timestamp) - make_interval(months => k))::date $$;
create function pg_temp.at(k int, p_day int default 10) returns timestamptz language sql as $$
  select (pg_temp.mon(k) + (p_day - 1) + time '12:00') at time zone 'Africa/Douala' $$;
-- One month of one gym, through the public reader as a super admin.
create function pg_temp.row_of(p_gym text, k int) returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
  select to_jsonb(r) into v from public.gym_monthly_trends(pg_temp.u(p_gym)) r where r.month = pg_temp.mon(k);
  return v;
end $$;
create function pg_temp.money(p_gym text, k int) returns jsonb language sql as $$
  select jsonb_build_array(r -> 'subscription_payments', r -> 'money_recorded', r -> 'refunds') from pg_temp.row_of(p_gym, k) r $$;
create function pg_temp.summary(p_gym text) returns jsonb language sql as $$
  select jsonb_build_array(r -> 'days_to_first_visit', r -> 'last_visit_day') from pg_temp.row_of(p_gym, 0) r $$;
create function pg_temp.platform() returns jsonb language sql as $$
  select jsonb_build_array(
    (select jsonb_agg(to_jsonb(r)) from private.compute_platform_monthly_usage() r),
    (select jsonb_agg(to_jsonb(r)) from private.compute_platform_monthly_money() r),
    (select to_jsonb(r) from private.compute_platform_first_check_in() r)) $$;
create function pg_temp.visit(p_member text, p_day date, p_voided boolean default false) returns void language sql as $$
  insert into attendance_events (gym_id, member_id, checked_in_at, checked_out_at, visit_day, voided_at, voided_by, void_reason)
  select m.gym_id, m.id, (p_day + time '12:00') at time zone 'Africa/Douala', (p_day + time '13:00') at time zone 'Africa/Douala',
         p_day, case when p_voided then now() end, case when p_voided then m.user_id end, case when p_voided then 'entered by mistake' end
  from members m where m.id = pg_temp.u(p_member) $$;
create function pg_temp.pay(p_id text, p_member text, p_amount int, p_method text, p_at timestamptz) returns void language sql as $$
  insert into payments (id, gym_id, member_id, amount, currency, method, status, purpose, created_at)
  select pg_temp.u(p_id), m.gym_id, m.id, p_amount, 'XAF', p_method, 'verified', 'subscription', p_at
  from members m where m.id = pg_temp.u(p_member) $$;

insert into auth.users (id) values (pg_temp.u('01')), (pg_temp.u('07'));
update users set is_super_admin = true where id = pg_temp.u('01');
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = true where not excluded_from_metrics;
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);

insert into tiers (id, name, monthly_price, annual_price, member_cap) values (pg_temp.u('20'), 'Trend Tier', 5000, 50000, 100);
insert into gyms (id, name, tier_id, allow_gymos_support, created_at)
select pg_temp.u(g), 'Trend ' || g, pg_temp.u('20'), true, c
from (values ('30', pg_temp.at(6, 1)), ('31', pg_temp.at(6, 1)), ('32', date_trunc('minute', now())), ('33', pg_temp.at(6, 1))) v(g, c);
-- A new gym is always counted (0198), so they are left out here.
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = true where not excluded_from_metrics;
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);
insert into auth.users (id) select pg_temp.u(x) from unnest(array['41', '42', '43', '44', '45', '46']) x;
insert into members (id, gym_id, user_id, role, name, created_at)
select pg_temp.u(m), pg_temp.u(g), pg_temp.u(m), r::member_role, 'P' || m, c
from (values ('41', '30', 'member', pg_temp.at(6, 2)), ('42', '30', 'member', pg_temp.at(6, 2)), ('43', '31', 'member', pg_temp.at(6, 2)),
             ('44', '30', 'coach', pg_temp.at(6, 2)), ('45', '32', 'member', now()), ('46', '33', 'member', pg_temp.at(6, 2))) v(m, g, r, c);

-- A: a visit in month 5 (day 5 of it) by 41, both members in month 3, only 41 again in month 2.
select pg_temp.visit('41', pg_temp.mon(5) + 4);
select pg_temp.visit('41', pg_temp.mon(3));
select pg_temp.visit('42', pg_temp.mon(3));
select pg_temp.visit('41', pg_temp.mon(2));
select pg_temp.visit('41', pg_temp.mon(2) + 1);
-- B's rows, which must show in none of A's figures.
select pg_temp.visit('43', pg_temp.mon(5));
select pg_temp.visit('43', pg_temp.mon(2) + 2);
select pg_temp.visit('43', pg_temp.mon(1));
-- A: voided and staff visits, later than every counted one.
select pg_temp.visit('42', pg_temp.mon(1) + 3, true);
select pg_temp.visit('44', pg_temp.mon(1) + 4);
select pg_temp.pay('51', '41', 1000, 'cash', pg_temp.at(3));
select pg_temp.pay('52', '43', 77, 'cash', pg_temp.at(3));
insert into saas_billing_payments (gym_id, amount, currency, status, created_at)
values (pg_temp.u('30'), 15000, 'XAF', 'verified', pg_temp.at(3)), (pg_temp.u('31'), 9, 'XAF', 'verified', pg_temp.at(3));
insert into refunds (gym_id, payment_id, amount, currency, reason, actor_id, created_at)
values (pg_temp.u('30'), pg_temp.u('51'), 400, 'XAF', 'seeded refund', pg_temp.u('01'), pg_temp.at(2));

-- ---- an active gym: its own figures only --------------------------------------------------------------------------
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select results_eq($$select month, in_progress from public.gym_monthly_trends(pg_temp.u('30'))$$,
  $$select pg_temp.mon(k), k = 0 from generate_series(11, 0, -1) k$$, '12 months, oldest first, only the current one in progress');
select is((select jsonb_build_array(r -> 'members_added', r -> 'staff_added') from pg_temp.row_of('30', 6) r), '[2, 1]'::jsonb,
  'members and staff added are this gym''s');
select is((select jsonb_build_array((r ->> 'visits_per_active_member')::numeric, (r ->> 'member_retention')::numeric)
           from pg_temp.row_of('30', 2) r), '[2, 0.5]'::jsonb, 'visits per member and retention are this gym''s');
select is(pg_temp.money('30', 3),
  '[{"XAF": 15000}, {"XAF": {"cash": 1000, "mobile_money": 0, "bank_transfer": 0}}, {"XAF": 0}]'::jsonb,
  'money is this gym''s, per currency and method');
select is(pg_temp.money('30', 2) -> 2, '{"XAF": 400}'::jsonb, 'and the refund is in its month');
select is(pg_temp.summary('30'), jsonb_build_array(pg_temp.mon(5) + 4 - pg_temp.mon(6), pg_temp.mon(2) + 1),
  'days to the first check-in; the last visit is not the voided or the staff one');

-- The same code: with A the only counted gym, the platform computations give A's figures.
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = false where id = pg_temp.u('30');
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select results_eq(
  $$select month, in_progress, weekly_training_members, visits_per_active_member, members_added, staff_added, member_retention,
           subscription_payments, money_recorded, refunds from public.gym_monthly_trends(pg_temp.u('30'))$$,
  $$select u.month, u.in_progress, u.weekly_training_members, u.visits_per_active_member, u.members_added, u.staff_added,
           u.member_retention, m.subscription_payments, m.money_recorded, m.refunds
    from private.compute_platform_monthly_usage() u join private.compute_platform_monthly_money() m on m.month = u.month
    order by u.month$$,
  'one gym''s figures are the platform''s definitions');

-- ---- a left-out gym: its own figures, no platform figure ----------------------------------------------------------
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select set_config('gymos_test.a', (select jsonb_agg(to_jsonb(r)) from public.gym_monthly_trends(pg_temp.u('30')) r)::text, true);
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = true where id = pg_temp.u('30');
update gyms set excluded_from_metrics = false where id = pg_temp.u('31');
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);
select set_config('gymos_test.platform', pg_temp.platform()::text, true);
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select is((select jsonb_agg(to_jsonb(r)) from public.gym_monthly_trends(pg_temp.u('30')) r), current_setting('gymos_test.a')::jsonb,
  'left out: the gym shows the same figures');
select is(pg_temp.platform(), current_setting('gymos_test.platform')::jsonb, 'and reading them changes no platform figure');
select is((select sum(members_added)::int from private.compute_platform_monthly_usage()), 1,
  'the platform holds only the counted gym');

-- ---- a new gym ----------------------------------------------------------------------------------------------------
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select is((select count(*)::int from public.gym_monthly_trends(pg_temp.u('32')) r
           where r.month < pg_temp.mon(0)
             and num_nonnulls(r.weekly_training_members, r.visits_per_active_member, r.members_added, r.staff_added,
                              r.member_retention, r.subscription_payments, r.money_recorded, r.refunds) = 0), 11,
  'created this month: every earlier month is no data');
select is(pg_temp.row_of('32', 0) -> 'members_added', '1'::jsonb, 'and the current month has its figures');

-- ---- never visited ------------------------------------------------------------------------------------------------
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select is((select count(*)::int from public.gym_monthly_trends(pg_temp.u('33')) r
           where num_nonnulls(r.weekly_training_members, r.visits_per_active_member, r.member_retention,
                              r.days_to_first_visit, r.last_visit_day) = 0), 12,
  'never visited: every visit figure is no data');
select pg_temp.visit('46', pg_temp.mon(1), true);
select is(pg_temp.summary('33'), '[null, null]'::jsonb, 'a voided visit changes neither');

-- ---- the gym list -------------------------------------------------------------------------------------------------
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select results_eq(
  $$select gym_id, last_visit_day from public.gym_last_visits(array[pg_temp.u('30'), pg_temp.u('31'), pg_temp.u('33')]) order by gym_id$$,
  $$values (pg_temp.u('30'), pg_temp.mon(2) + 1), (pg_temp.u('31'), pg_temp.mon(1)), (pg_temp.u('33'), null::date)$$,
  'one row per gym asked for, left out or not, null when never visited');
select pg_temp.visit('41', pg_temp.mon(20));
select pg_temp.visit('46', pg_temp.mon(20));
select is((select last_visit_day from public.gym_last_visits(array[pg_temp.u('33')])), pg_temp.mon(20),
  'the last visit date has no age limit');

-- ---- unknown gym --------------------------------------------------------------------------------------------------
select is_empty($$select * from public.gym_monthly_trends(pg_temp.u('99'))$$, 'unknown gym: no rows');
select is_empty($$select * from public.gym_monthly_trends(null)$$, 'no gym id: no rows, never the platform');
select is_empty($$select * from public.gym_last_visits(array[pg_temp.u('99')])$$, 'unknown gym in the list: no row');

-- ---- wrong callers ------------------------------------------------------------------------------------------------
set local role anon;
select throws_ok($$select * from gym_monthly_trends(gen_random_uuid())$$, '42501', null, 'anon: trends refused');
select throws_ok($$select * from gym_last_visits('{}')$$, '42501', null, 'anon: last visits refused');
reset role;
create function pg_temp.refused(p_sub text, p_role text) returns text language plpgsql as $$
declare v_out text := ''; v_sql text;
begin
  perform pg_temp.claims(pg_temp.u(p_sub), pg_temp.u('30'), p_role);
  set local role authenticated;
  foreach v_sql in array array['select * from public.gym_monthly_trends(%L)', 'select * from public.gym_last_visits(array[%L::uuid])'] loop
    begin
      execute format(v_sql, pg_temp.u('30'));
      v_out := v_out || 'allowed ';
    exception when others then
      v_out := v_out || sqlerrm || ' ';
    end;
  end loop;
  reset role;
  return btrim(v_out);
end $$;
select is(pg_temp.refused('41', 'member'), 'permission denied permission denied', 'member refused');
select is(pg_temp.refused('44', 'owner'), 'permission denied permission denied', 'the gym''s own owner refused');
select is(pg_temp.refused('07', 'support'), 'permission denied permission denied', 'support refused');
select ok(
  not has_function_privilege('anon', 'public.gym_monthly_trends(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.gym_last_visits(uuid[])', 'execute')
  and not exists (
    select 1 from unnest(array['anon', 'authenticated', 'service_role']) r,
      unnest(array['private.compute_platform_monthly_usage(uuid)', 'private.compute_platform_monthly_money(uuid)',
        'private.compute_platform_first_check_in(uuid)', 'private.gym_last_visit_day(uuid)']) fn
    where has_function_privilege(r, fn, 'execute')),
  'no anon EXECUTE, and no client role can run the computations');

select * from finish();
rollback;
