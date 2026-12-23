-- Story 40.1: renewals and lost members (0202). The rule is proven through the private *_at forms at FIXED dates (today =
-- 2025-06-15 unless said), so no assertion depends on the run date. The role and gym boundary is then proven through the public
-- functions, on rows placed relative to the gym's own today.

begin;
select plan(36);

create function pg_temp.g(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0040-0000000001' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.u(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0040-0000000002' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.m(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0040-0000000003' || lpad(to_hex(n), 2, '0'))::uuid $f$;
-- plans: 1 monthly, 2 coach-inclusive, 3 class-only, 4 pay-per-session (gym A); n + 10 the same in gym B
create function pg_temp.p(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0040-0000000004' || lpad(to_hex(n), 2, '0'))::uuid $f$;

create function pg_temp.sub(p_gym int, p_member int, p_plan int, p_start date, p_expiry date) returns void language sql as $f$
  insert into subscriptions (gym_id, member_id, plan_id, status, start_date, expiry_date)
  values (pg_temp.g(p_gym), pg_temp.m(p_member), pg_temp.p(p_plan), 'active', p_start, p_expiry)
$f$;
create function pg_temp.claims(p_user int, p_gym int, p_role text) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.u(p_user), 'role', 'authenticated', 'gym_id', pg_temp.g(p_gym), 'app_role', p_role)::text, true);
end $f$;
-- 'April=expired/renewed/lost/provisional'
create function pg_temp.month(p_gym int, p_today date, p_month date) returns text language sql as $f$
  select coalesce(expired_members::text, '-') || '/' || coalesce(renewed_members::text, '-') || '/' || coalesce(lost_members::text, '-')
         || case when provisional then ' provisional' else '' end
  from private.gym_renewal_months_at(pg_temp.g(p_gym), p_today) r where r.month = p_month
$f$;
create function pg_temp.lost(p_gym int, p_today date, p_month date) returns text language sql as $f$
  select coalesce(string_agg(member_name, ',' order by member_name), '')
  from private.gym_lost_members_at(pg_temp.g(p_gym), p_today, p_month, 200, 0)
$f$;

-- ---- fixtures ---------------------------------------------------------------------------------------------------
insert into tiers (id, name, monthly_price, annual_price, member_cap) values ('00000000-0000-0000-0040-000000000001', 'Renewal Tier', 5000, 50000, null);
insert into gyms (id, name, tier_id, capacity, timezone, status, grace_period_days, created_at) values
  (pg_temp.g(1), 'Renewal Gym A', '00000000-0000-0000-0040-000000000001', 100, 'Africa/Douala', 'active', 3, '2024-01-10 12:00+00'),
  -- 23:30 UTC on 28 February is 1 March in Douala: February is before this gym's first record.
  (pg_temp.g(2), 'Renewal Gym B', '00000000-0000-0000-0040-000000000001', 100, 'Africa/Douala', 'active', 3, '2025-02-28 23:30+00'),
  (pg_temp.g(3), 'Renewal Gym S', '00000000-0000-0000-0040-000000000001', 100, 'Africa/Douala', 'suspended', 3, '2024-01-10 12:00+00');
insert into plans (id, gym_id, name, plan_type, price, billing_interval, duration_days)
select pg_temp.p(o + i), pg_temp.g(case when o = 0 then 1 else 2 end), n, t::plan_type, 1000, 'monthly', d
from (values (0), (10)) x(o)
cross join (values (1, 'Monthly', 'monthly', 30), (2, 'Coach', 'coach_inclusive', 30), (3, 'Classes', 'class_only', 7),
                   (4, 'Drop-in', 'pay_per_session', null)) v(i, n, t, d);

-- Staff of gym A: 1 owner, 2 manager, 3 supervisor, 4 receptionist, 5 coach. 6 owner of B, 7 owner of S.
-- Members 11.. of gym A, 31.. of gym B.
insert into auth.users (id) select pg_temp.u(n) from generate_series(1, 40) n;
insert into members (id, gym_id, user_id, role, name) values
  (pg_temp.m(1), pg_temp.g(1), pg_temp.u(1), 'owner', 'Owner A'),
  (pg_temp.m(2), pg_temp.g(1), pg_temp.u(2), 'manager', 'Manager A'),
  (pg_temp.m(3), pg_temp.g(1), pg_temp.u(3), 'supervisor', 'Supervisor A'),
  (pg_temp.m(4), pg_temp.g(1), pg_temp.u(4), 'receptionist', 'Receptionist A'),
  (pg_temp.m(5), pg_temp.g(1), pg_temp.u(5), 'coach', 'Coach A'),
  (pg_temp.m(6), pg_temp.g(2), pg_temp.u(6), 'owner', 'Owner B'),
  (pg_temp.m(7), pg_temp.g(3), pg_temp.u(7), 'owner', 'Owner S');
insert into members (id, gym_id, user_id, role, name, phone)
select pg_temp.m(n), pg_temp.g(1), pg_temp.u(n), 'member', name, '+2376800000' || n
from (values (11, 'Early'), (12, 'In grace'), (13, 'Late'), (14, 'Corrected'), (15, 'Moved'), (16, 'Dropin only'),
             (17, 'To dropin'), (18, 'Deactivated'), (19, 'Twice'), (20, 'Grace running'), (21, 'Future'),
             (22, 'June lost'), (23, 'Grace edge'), (24, 'Recent')) v(n, name);
insert into members (id, gym_id, user_id, role, name) values
  (pg_temp.m(31), pg_temp.g(2), pg_temp.u(31), 'member', 'B member'),
  (pg_temp.m(32), pg_temp.g(2), pg_temp.u(32), 'member', 'B month end');

-- April 2025.
select pg_temp.sub(1, 11, 1, '2025-03-11', '2025-04-10');
select pg_temp.sub(1, 11, 1, '2025-04-05', '2025-05-10');   -- renewed before expiry; this one then lapses in May
select pg_temp.sub(1, 12, 1, '2025-03-11', '2025-04-10');
select pg_temp.sub(1, 12, 1, '2025-04-13', '2025-07-13');   -- starts on expiry + grace
select pg_temp.sub(1, 13, 1, '2025-03-11', '2025-04-10');
select pg_temp.sub(1, 13, 1, '2025-04-14', '2025-07-14');   -- one day too late
select pg_temp.sub(1, 14, 1, '2025-03-11', '2025-04-10');
update subscriptions set plan_id = pg_temp.p(2) where member_id = pg_temp.m(14);          -- plan correction: same row
select pg_temp.sub(1, 15, 1, '2025-03-21', '2025-04-20');
update subscriptions set expiry_date = '2025-05-20' where member_id = pg_temp.m(15);      -- hold or extension: same row
select pg_temp.sub(1, 16, 4, '2025-04-02', null);
select pg_temp.sub(1, 17, 1, '2025-03-11', '2025-04-10');
select pg_temp.sub(1, 17, 4, '2025-04-11', null);
select pg_temp.sub(1, 18, 2, '2025-03-13', '2025-04-12');
update members set deactivated_at = '2025-04-13' where id = pg_temp.m(18);
select pg_temp.sub(1, 19, 3, '2025-03-25', '2025-04-01');
select pg_temp.sub(1, 19, 3, '2025-04-01', '2025-04-08');
select pg_temp.sub(1, 4, 1, '2025-03-11', '2025-04-10');    -- staff: never counted
-- June 2025, with today = 2025-06-15.
select pg_temp.sub(1, 20, 1, '2025-05-15', '2025-06-14');   -- expired 1 day ago, grace 3
select pg_temp.sub(1, 21, 1, '2025-05-26', '2025-06-25');   -- not expired yet
select pg_temp.sub(1, 22, 3, '2025-05-29', '2025-06-05');
select pg_temp.sub(1, 23, 1, '2025-05-13', '2025-06-12');   -- expiry + grace is today: still in grace
-- Gym B: one expiry before its first record, one after.
select pg_temp.sub(2, 31, 11, '2025-01-11', '2025-02-10');
select pg_temp.sub(2, 31, 11, '2025-03-11', '2025-04-10');
select pg_temp.sub(2, 32, 11, '2025-03-31', '2025-04-30');

-- ---- the rule ---------------------------------------------------------------------------------------------------
select is(pg_temp.month(1, '2025-06-15', '2025-04-01'), '7/2/5',
  'April: renewed early and on expiry + grace; late, corrected, moved to drop-in, deactivated and twice-expired are lost');
select is(pg_temp.lost(1, '2025-06-15', '2025-04-01'), 'CORRECTED,DEACTIVATED,LATE,TO DROPIN,TWICE',
  'April lost list: a plan correction is not a renewal, a deactivated member is lost, pay-per-session and staff are absent');
select is((select count(*) from private.gym_membership_expiries(pg_temp.g(1), '2025-06-15') where member_id = pg_temp.m(19)),
  1::bigint, 'a member with two expiries in one month counts once');
select is((select expiry_date from private.gym_membership_expiries(pg_temp.g(1), '2025-06-15') where member_id = pg_temp.m(19)),
  '2025-04-08'::date, 'and on the latest of them');
select is((select count(*) from private.gym_membership_expiries(pg_temp.g(1), '2025-06-15') where member_id = pg_temp.m(16)),
  0::bigint, 'pay-per-session is never counted');
select is(
  (select string_agg((select count(*) from private.gym_membership_expiries(pg_temp.g(1), d) where member_id = pg_temp.m(20))::text, ',' order by d)
   from (values ('2025-06-14'::date), ('2025-06-15')) v(d)),
  '0,1', 'a membership expiring today has not expired yet');
select is(pg_temp.month(1, '2025-06-15', '2025-05-01'), '2/0/2',
  'May: an expiry moved on its row counts in the month of its current expiry, and a renewal that lapses is lost there');
select is(pg_temp.lost(1, '2025-06-15', '2025-05-01'), 'EARLY,MOVED', 'May lost list');
select is(pg_temp.month(1, '2025-06-15', '2025-06-01'), '3/0/1 provisional',
  'current month: future expiries are left out, members still in grace are not lost, the month is provisional');
select is(pg_temp.lost(1, '2025-06-15', null), 'JUNE LOST', 'no month given: the latest month with a lost member');
select is(pg_temp.month(1, '2025-06-16', '2025-06-01'), '3/0/2 provisional', 'the day after expiry + grace the member is lost');
select is(pg_temp.month(2, '2025-05-02', '2025-04-01'), '2/0/1 provisional',
  'a finished month stays provisional while one of its expiries is in grace');
select is(pg_temp.month(2, '2025-05-04', '2025-04-01'), '2/0/2', 'and no longer once every grace period has ended');
select is(pg_temp.month(1, '2025-06-15', '2025-03-01'), '-/-/-', 'a month with nothing to measure has no data, not zero');
select is((select renewal_rate from private.gym_renewal_months_at(pg_temp.g(1), '2025-06-15') where month = '2025-04-01'),
  2::numeric / 7, 'rate is renewed over population');
select is((select count(*)::text || ' ' || min(month)::text || ' ' || max(month)::text from private.gym_renewal_months_at(pg_temp.g(1), '2025-06-15')),
  '12 2024-07-01 2025-06-01', '12 months, ending with the current one');
select is(pg_temp.month(2, '2025-06-15', '2025-02-01'), '-/-/-', 'a month before the gym-local month of its first record has no data');
select is(pg_temp.month(2, '2025-06-15', '2025-04-01'), '2/0/2', 'the same gym has figures from its first record on');
select is(
  (select total_count::text || ':' || count(*) over ()::text || ':' || phone || ':' || plan_name || ':' || expiry_date::text
   from private.gym_lost_members_at(pg_temp.g(1), '2025-06-15', '2025-04-17', 2, 4) limit 1),
  '5:1:+237680000019:CLASSES:2025-04-08',
  'paging: total over the whole month, any day of the month selects it, latest expiry first, with phone and plan');

select is((select string_agg(member_name || ':' || came_back, ',' order by member_name)
           from private.gym_lost_members_at(pg_temp.g(1), '2025-06-15', '2025-04-01', 200, 0) where member_name in ('CORRECTED', 'LATE', 'TO DROPIN')),
  'CORRECTED:false,LATE:true,TO DROPIN:false',
  'came back: a later time-based membership is marked, a drop-in is not; the member stays lost in the month');

-- ---- who may read, and only their own gym -----------------------------------------------------------------------
-- A membership that lapsed 40 days ago is past grace and inside the 12 months on any run date.
select pg_temp.sub(1, 24, 1, private.gym_today(pg_temp.g(1)) - 70, private.gym_today(pg_temp.g(1)) - 40);
-- The fixed 2025 rows age out of the window; drop them so the public figures count this row alone.
delete from subscriptions where gym_id in (pg_temp.g(1), pg_temp.g(2)) and member_id <> pg_temp.m(24);

create function pg_temp.reads(p_user int, p_gym int, p_role text) returns text language plpgsql as $f$
declare v text;
begin
  perform pg_temp.claims(p_user, p_gym, p_role);
  select coalesce(sum(lost_members), 0)::text || '/' || (select count(*) from public.gym_lost_members())::text
    into v from public.gym_renewal_months();
  return v;
exception when others then
  return sqlstate;
end $f$;

-- What the public list returns to the owner, month and paging passed through.
create function pg_temp.list(p_month date, p_limit int, p_offset int) returns text language sql as $f$
  select coalesce(string_agg(member_name || ' ' || total_count, ',' order by expiry_date desc), '')
  from public.gym_lost_members(p_month, p_limit, p_offset)
$f$;
create function pg_temp.month_of(p_days_ago int) returns date language sql security definer as $f$
  select date_trunc('month', (private.gym_today(pg_temp.g(1)) - p_days_ago)::timestamp)::date
$f$;

set local role authenticated;
select is(pg_temp.reads(1, 1, 'owner'), '1/1', 'owner reads the figures and the list');
select is(pg_temp.reads(2, 1, 'manager'), '1/1', 'manager too');
select is(pg_temp.reads(3, 1, 'supervisor'), '1/1', 'supervisor too');
select is(pg_temp.reads(4, 1, 'receptionist'), '42501', 'receptionist is refused');
select is(pg_temp.reads(5, 1, 'coach'), '42501', 'coach is refused');
select is(pg_temp.reads(24, 1, 'member'), '42501', 'member is refused');
select is(pg_temp.reads(6, 2, 'owner'), '0/0', 'another gym''s owner sees none of it');
select is(pg_temp.reads(6, 1, 'owner'), '42501', 'and cannot claim this gym');
select is(pg_temp.reads(7, 3, 'owner'), '42501', 'a suspended gym is refused');
select throws_ok(format('select * from private.gym_lost_members_at(%L, current_date, null, 50, 0)', pg_temp.g(1)), '42501', null,
  'a signed-in caller cannot reach the unguarded forms');
reset role;

-- A second loss 100 days ago: always an earlier month than the one 40 days ago.
select pg_temp.sub(1, 22, 1, private.gym_today(pg_temp.g(1)) - 130, private.gym_today(pg_temp.g(1)) - 100);
set local role authenticated;
select pg_temp.claims(1, 1, 'owner');
select is(pg_temp.list(pg_temp.month_of(100), 50, 0), 'JUNE LOST 1', 'owner: a chosen month');
select is(pg_temp.list(pg_temp.month_of(100), 1, 1), '', 'owner: limit and offset are passed through');
select is(pg_temp.list(null, 50, 0), 'RECENT 1', 'no month: of two months with losses, the latest');
reset role;
delete from subscriptions where gym_id = pg_temp.g(1);
set local role authenticated;
select is(pg_temp.list(null, 50, 0), '', 'no month and no loss at all: an empty list');
reset role;

select ok(
  not has_function_privilege('anon', 'public.gym_renewal_months()', 'execute')
  and not has_function_privilege('anon', 'public.gym_lost_members(date, integer, integer)', 'execute'),
  'anon cannot execute either function');
select ok(
  has_function_privilege('authenticated', 'public.gym_renewal_months()', 'execute')
  and has_function_privilege('authenticated', 'public.gym_lost_members(date, integer, integer)', 'execute'),
  'authenticated can');

select * from finish();
rollback;
