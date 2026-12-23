-- 0198 (Story 39.1): leaving a gym out of platform figures, and what platform_metrics() counts.
-- Figures are database-wide, so every count is a delta against a baseline taken before seeding.
begin;
select plan(33);

create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000003910' || p)::uuid $$;
create function pg_temp.claims(p_sub uuid, p_gym uuid, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'gym_id', p_gym, 'app_role', p_role, 'aal', 'aal1')::text, true) $$;
-- Figures as the super admin sees them, as jsonb (restores the caller's role).
create function pg_temp.metrics() returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
  select to_jsonb(m) into v from public.platform_metrics() m;
  return v;
end $$;
-- total_payments_processed is one total per currency (0200); the rows seeded here are XAF.
create function pg_temp.figure(p jsonb, p_key text) returns bigint language sql as $$
  select case when p_key = 'total_payments_processed' then coalesce((p -> p_key ->> 'XAF')::bigint, 0) else (p ->> p_key)::bigint end $$;
create function pg_temp.delta(p_key text, p_base text default 'pm0') returns bigint language sql as $$
  select pg_temp.figure(pg_temp.metrics(), p_key) - pg_temp.figure(current_setting('gymos_test.' || p_base)::jsonb, p_key) $$;

insert into auth.users (id) select pg_temp.u(x) from unnest(array['01','02','03','04','05','06','07','08','09']) x;
update users set is_super_admin = true where id = pg_temp.u('01');
select set_config('gymos_test.pm0', pg_temp.metrics()::text, true);

insert into tiers (id, name, monthly_price, annual_price, member_cap) values (pg_temp.u('20'), 'Excl Tier', 5000, 50000, 30);
insert into gyms (id, name, tier_id, allow_gymos_support) values (pg_temp.u('30'), 'Excl Gym', pg_temp.u('20'), true);
insert into members (id, gym_id, user_id, role, name) values
  (pg_temp.u('42'), pg_temp.u('30'), pg_temp.u('02'), 'owner', 'O'),
  (pg_temp.u('43'), pg_temp.u('30'), pg_temp.u('03'), 'member', 'M'),
  (pg_temp.u('44'), pg_temp.u('30'), pg_temp.u('04'), 'coach', 'C'),
  (pg_temp.u('45'), pg_temp.u('30'), pg_temp.u('05'), 'member', 'Gone member'),
  (pg_temp.u('46'), pg_temp.u('30'), pg_temp.u('06'), 'receptionist', 'Gone staff');
update members set deactivated_at = now() where id in (pg_temp.u('45'), pg_temp.u('46'));
-- A support row in the gym, through the only path that may create one.
insert into private.support_accounts (user_id, activated_at) values (pg_temp.u('07'), now());
insert into public.support_assignments (id, support_user_id, gym_id, state, activated_at)
values (pg_temp.u('50'), pg_temp.u('07'), pg_temp.u('30'), 'active', now());
select private.support_set_membership(pg_temp.u('50'), true);
insert into payments (gym_id, member_id, amount, method, status, purpose) values
  (pg_temp.u('30'), pg_temp.u('43'), 7000, 'cash', 'verified', 'subscription');

select is((select count(*)::int from members where gym_id = pg_temp.u('30') and role = 'support'), 1, 'control: the gym has a support row');
select is(pg_temp.delta('total_members'), 1::bigint, 'members: only the non-deactivated member row (not staff, deactivated or support)');
select is(pg_temp.delta('total_staff'), 2::bigint, 'staff: non-deactivated owner and coach only (not the deactivated or support row)');
select is(pg_temp.delta('total_gyms'), 1::bigint, 'a new gym is counted');
select is(pg_temp.delta('active_gyms'), 1::bigint, 'and counted as active');
select is(pg_temp.delta('total_payments_processed'), 7000::bigint, 'and its payment is counted');
select set_config('gymos_test.pm1', pg_temp.metrics()::text, true);

-- ---- direct updates are silently preserved -----------------------------------------------------------------------
select pg_temp.claims(pg_temp.u('02'), pg_temp.u('30'), 'owner');
set local role authenticated;
select lives_ok($$update gyms set excluded_from_metrics = true where id = pg_temp.u('30')$$, 'owner direct update raises nothing');
reset role;
select is((select excluded_from_metrics from gyms where id = pg_temp.u('30')), false, 'owner direct update leaves the value');
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
set local role authenticated;
select lives_ok($$update gyms set excluded_from_metrics = true where id = pg_temp.u('30')$$, 'super admin direct update raises nothing');
reset role;
update gyms set excluded_from_metrics = true where id = pg_temp.u('30');
select is((select excluded_from_metrics from gyms where id = pg_temp.u('30')), false, 'no direct update (super admin, table owner) changes the value');
insert into gyms (id, name, tier_id, excluded_from_metrics) values (pg_temp.u('31'), 'Born Out', pg_temp.u('20'), true);
select is((select excluded_from_metrics from gyms where id = pg_temp.u('31')), false, 'an insert cannot set the flag either');
delete from gyms where id = pg_temp.u('31');

-- ---- wrong callers, both functions -------------------------------------------------------------------------------
set local role anon;
select throws_ok($$select set_gym_excluded_from_metrics(pg_temp.u('30'), true)$$, '42501', null, 'anon cannot call the setter');
select throws_ok($$select * from platform_metrics()$$, '42501', null, 'anon cannot call platform_metrics');
reset role;
select pg_temp.claims(pg_temp.u('03'), pg_temp.u('30'), 'member');
set local role authenticated;
select throws_ok($$select set_gym_excluded_from_metrics(pg_temp.u('30'), true)$$, 'P0001', 'permission denied', 'member cannot call the setter');
select throws_ok($$select * from platform_metrics()$$, 'P0001', 'permission denied', 'member cannot call platform_metrics');
select pg_temp.claims(pg_temp.u('02'), pg_temp.u('30'), 'owner');
select throws_ok($$select set_gym_excluded_from_metrics(pg_temp.u('30'), true)$$, 'P0001', 'permission denied', 'owner cannot call the setter');
select throws_ok($$select * from platform_metrics()$$, 'P0001', 'permission denied', 'owner cannot call platform_metrics');
select pg_temp.claims(pg_temp.u('07'), pg_temp.u('30'), 'support');
select throws_ok($$select set_gym_excluded_from_metrics(pg_temp.u('30'), true)$$, 'P0001', 'permission denied', 'support cannot call the setter');
select throws_ok($$select * from platform_metrics()$$, 'P0001', 'permission denied', 'support cannot call platform_metrics');
reset role;

-- ---- bad input ---------------------------------------------------------------------------------------------------
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
set local role authenticated;
select throws_ok($$select set_gym_excluded_from_metrics(pg_temp.u('30'), null)$$, 'P0001', 'set_gym_excluded_from_metrics: invalid_value', 'a null value is refused');
select throws_ok($$select set_gym_excluded_from_metrics(pg_temp.u('99'), true)$$, 'P0001', 'set_gym_excluded_from_metrics: gym not found', 'an unknown gym is refused');
reset role;

-- ---- leave out ---------------------------------------------------------------------------------------------------
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
set local role authenticated;
select lives_ok($$select set_gym_excluded_from_metrics(pg_temp.u('30'), true)$$, 'super admin leaves the gym out');
reset role;
select is((select excluded_from_metrics from gyms where id = pg_temp.u('30')), true, 'saved');
select is((select count(*)::int from audit_log where action_type = 'gym_metrics_exclusion_changed' and gym_id = pg_temp.u('30')
             and actor_id = pg_temp.u('01') and metadata = '{"old_excluded": false, "new_excluded": true}'::jsonb),
          1, 'one audit row, with the actor and both values');
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
set local role authenticated;
select set_gym_excluded_from_metrics(pg_temp.u('30'), true);
reset role;
select is((select count(*)::int from audit_log where action_type = 'gym_metrics_exclusion_changed' and gym_id = pg_temp.u('30')),
          1, 'same value again: no audit row');
select is(jsonb_build_array(pg_temp.delta('total_gyms'), pg_temp.delta('active_gyms'), pg_temp.delta('total_members'),
                            pg_temp.delta('total_staff'), pg_temp.delta('total_payments_processed')),
          '[0, 0, 0, 0, 0]'::jsonb, 'a left-out gym is in no total');
select is(pg_temp.delta('excluded_gyms'), 1::bigint, 'and is reported as left out');
update gyms set status = 'suspended' where id = pg_temp.u('30');
select is(pg_temp.delta('suspended_gyms'), 0::bigint, 'nor in the suspended count');
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
set local role authenticated;
select set_gym_excluded_from_metrics(pg_temp.u('30'), false);
reset role;
select is(jsonb_build_array(pg_temp.delta('total_gyms'), pg_temp.delta('suspended_gyms'), pg_temp.delta('total_members'), pg_temp.delta('total_staff')),
          '[1, 1, 1, 2]'::jsonb, 'turned off again (on a suspended gym too), it counts again');
update gyms set excluded_from_metrics = true where id = pg_temp.u('30');
select is((select excluded_from_metrics from gyms where id = pg_temp.u('30')), false,
          'a direct update after a setter call in the same transaction still leaves the value');
update gyms set status = 'deactivated' where id = pg_temp.u('30');
select is(pg_temp.delta('deactivated_gyms'), 1::bigint, 'control: a counted deactivated gym is in deactivated_gyms');
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
set local role authenticated;
select set_gym_excluded_from_metrics(pg_temp.u('30'), true);
reset role;
select is(pg_temp.delta('deactivated_gyms'), 0::bigint, 'a left-out deactivated gym is not');

select ok(
  not has_function_privilege('anon', 'public.set_gym_excluded_from_metrics(uuid, boolean)', 'execute')
  and not has_function_privilege('anon', 'public.platform_metrics()', 'execute')
  and not has_function_privilege('anon', 'private.pin_gym_metrics_exclusion()', 'execute')
  and not has_function_privilege('authenticated', 'private.pin_gym_metrics_exclusion()', 'execute'),
  'no anon EXECUTE; the pin function is not client-executable');

select * from finish();
rollback;
