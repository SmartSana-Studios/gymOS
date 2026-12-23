-- Story 40.2: members who stopped coming (0203). The rule is proven through the private *_at forms at a FIXED date
-- (today = 2025-06-15), so no assertion depends on the run date. The role and gym boundary is then proven through the
-- public functions, on rows placed relative to the gym's own today.

begin;
select plan(36);

create function pg_temp.g(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0042-0000000001' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.u(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0042-0000000002' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.m(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0042-0000000003' || lpad(to_hex(n), 2, '0'))::uuid $f$;
-- plans: 1 monthly, 2 coach-inclusive, 3 class-only, 4 pay-per-session (gym A)
create function pg_temp.p(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0042-0000000004' || lpad(to_hex(n), 2, '0'))::uuid $f$;

create function pg_temp.sub(p_member int, p_plan int, p_start date, p_expiry date, p_created timestamptz default now())
returns void language sql as $f$
  insert into subscriptions (gym_id, member_id, plan_id, status, start_date, expiry_date, created_at)
  values (pg_temp.g(1), pg_temp.m(p_member), pg_temp.p(p_plan), 'active', p_start, p_expiry, p_created)
$f$;
create function pg_temp.visit(p_member int, p_day date, p_voided boolean default false) returns void language sql as $f$
  insert into attendance_events (gym_id, member_id, checked_in_at, checked_out_at, checkout_type, voided_at, voided_by, void_reason)
  values (pg_temp.g(1), pg_temp.m(p_member), p_day + time '12:00', p_day + time '13:00', 'manual',
          case when p_voided then now() end, case when p_voided then pg_temp.u(1) end,
          case when p_voided then 'entered by mistake' end)
$f$;
create function pg_temp.claims(p_user int, p_gym int, p_role text) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.u(p_user), 'role', 'authenticated', 'gym_id', pg_temp.g(p_gym), 'app_role', p_role)::text, true);
end $f$;
create function pg_temp.listed(p_member int) returns text language sql as $f$
  select coalesce(string_agg(case when guest then 'guest' else 'member' end, ','), 'no')
  from private.gym_absences(pg_temp.g(1), '2025-06-15') where member_id = pg_temp.m(p_member)
$f$;

-- ---- fixtures ---------------------------------------------------------------------------------------------------
insert into tiers (id, name, monthly_price, annual_price, member_cap) values ('00000000-0000-0000-0042-000000000001', 'Absence Tier', 5000, 50000, null);
insert into gyms (id, name, tier_id, capacity, timezone, status, grace_period_days) values
  (pg_temp.g(1), 'Absence Gym A', '00000000-0000-0000-0042-000000000001', 100, 'Africa/Douala', 'active', 3),
  (pg_temp.g(2), 'Absence Gym B', '00000000-0000-0000-0042-000000000001', 100, 'Africa/Douala', 'active', 3),
  (pg_temp.g(4), 'Absence Gym New', '00000000-0000-0000-0042-000000000001', 100, 'Africa/Douala', 'active', 3),
  (pg_temp.g(3), 'Absence Gym S', '00000000-0000-0000-0042-000000000001', 100, 'Africa/Douala', 'suspended', 3);
insert into plans (id, gym_id, name, plan_type, price, billing_interval, duration_days)
select pg_temp.p(i), pg_temp.g(1), n, t::plan_type, 1000, 'monthly', d
from (values (1, 'Monthly', 'monthly', 30), (2, 'Coach', 'coach_inclusive', 30), (3, 'Classes', 'class_only', 7),
             (4, 'Drop-in', 'pay_per_session', null)) v(i, n, t, d);

-- Staff of gym A: 1 owner, 2 manager, 3 supervisor, 4 receptionist, 5 coach. 6 owner of B, 7 owner of S. Members 11..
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
from (values (11, 'Thirteen'), (12, 'Fourteen'), (13, 'New'), (14, 'Never'), (15, 'Voided'), (16, 'Expired'),
             (17, 'Future'), (18, 'Classes'), (19, 'One visit'), (20, 'Two visits'), (21, 'Deactivated'), (22, 'Two live'),
             (23, 'Old visits'), (24, 'Recent'), (25, 'Switched'), (26, 'Recent guest'), (27, 'Start fourteen'),
             (28, 'Last day'), (29, 'Long gone'), (30, 'Renewed'), (31, 'Broken run'), (32, 'Guest classes'),
             (33, 'Guest monthly'), (34, 'Guest fourteen'), (35, 'Same day')) v(n, name);

-- today = 2025-06-15; 14 days ago = 2025-06-01.
select pg_temp.sub(11, 1, '2025-05-01', '2025-07-01');
select pg_temp.visit(11, '2025-06-02');
select pg_temp.sub(12, 2, '2025-05-01', '2025-07-01');
select pg_temp.visit(12, '2025-06-01');
select pg_temp.sub(13, 1, '2025-06-02', '2025-07-01');                                  -- 13 days old, never seen
select pg_temp.sub(14, 1, '2025-05-20', '2025-07-01');                                  -- never seen
select pg_temp.sub(15, 1, '2025-05-25', '2025-07-01');
select pg_temp.visit(15, '2025-06-10', true);                                           -- voided only
select pg_temp.sub(16, 1, '2025-05-01', '2025-06-14');
select pg_temp.sub(17, 1, '2025-06-16', '2025-07-16');
select pg_temp.sub(18, 3, '2025-05-01', '2025-07-01', '2025-05-01');
select pg_temp.visit(18, '2025-05-01');
select pg_temp.visit(18, '2025-05-02');
select pg_temp.sub(19, 4, '2025-05-01', null);
select pg_temp.visit(19, '2025-05-26');
select pg_temp.visit(19, '2025-05-20', true);
select pg_temp.sub(20, 4, '2025-05-01', null);
select pg_temp.visit(20, '2025-05-10');
select pg_temp.visit(20, '2025-05-26');                                                 -- 20 days ago
select pg_temp.sub(21, 1, '2025-05-01', '2025-07-01');
update members set deactivated_at = '2025-06-01' where id = pg_temp.m(21);
select pg_temp.sub(1, 1, '2025-05-01', '2025-07-01');                                   -- staff
select pg_temp.sub(22, 1, '2025-05-01', '2025-06-20');
select pg_temp.sub(22, 2, '2025-06-10', '2025-07-20');                                  -- second live one, 5 days old
select pg_temp.visit(22, '2025-05-30');
-- Visits on the 90th day back (2025-03-18, in) and the 91st (2025-03-17, out).
select pg_temp.sub(23, 4, '2025-03-01', null);
select pg_temp.visit(23, '2025-03-17');
select pg_temp.visit(23, '2025-05-01');
select pg_temp.sub(28, 4, '2025-03-01', null);
select pg_temp.visit(28, '2025-03-18');
select pg_temp.visit(28, '2025-05-02');
select pg_temp.sub(24, 1, '2025-05-01', '2025-07-01');
select pg_temp.visit(24, '2025-05-01');
select pg_temp.visit(24, '2025-06-14');
-- Drop-in once, then a monthly membership that has lapsed: the latest row is not pay-per-session.
select pg_temp.sub(25, 4, '2025-03-01', null, '2025-03-01');
select pg_temp.sub(25, 1, '2025-04-01', '2025-05-01', '2025-04-01');
select pg_temp.visit(25, '2025-05-01');
select pg_temp.visit(25, '2025-05-02');
select pg_temp.sub(26, 4, '2025-03-01', null);
select pg_temp.visit(26, '2025-05-01');
select pg_temp.visit(26, '2025-06-02');                                                 -- 13 days ago
select pg_temp.sub(27, 1, '2025-06-01', '2025-06-15');                                  -- started 14 days ago, ends today
-- Absent 300 days, against the never-seen ones.
select pg_temp.sub(29, 1, '2025-05-01', '2025-07-01');
select pg_temp.visit(29, '2024-08-19');
-- Three memberships in one run (a gap of exactly the grace period, then renewed yesterday).
select pg_temp.sub(30, 1, '2025-04-08', '2025-05-08');
select pg_temp.sub(30, 2, '2025-05-11', '2025-06-13');
select pg_temp.sub(30, 1, '2025-06-14', '2025-07-14');
select pg_temp.visit(30, '2025-05-20');
-- A gap one day longer than the grace period starts a new run, 4 days old.
select pg_temp.sub(31, 1, '2025-05-08', '2025-06-07');
select pg_temp.sub(31, 1, '2025-06-11', '2025-07-11');
-- Latest row pay-per-session and two visit days, beside a live time-based membership.
select pg_temp.sub(32, 3, '2025-06-01', '2025-07-01', '2025-05-01');
select pg_temp.sub(32, 4, '2025-05-01', null, '2025-06-01');
select pg_temp.visit(32, '2025-05-01');
select pg_temp.visit(32, '2025-05-02');
select pg_temp.sub(33, 1, '2025-06-10', '2025-07-10', '2025-05-01');
select pg_temp.sub(33, 4, '2025-05-01', null, '2025-06-01');
select pg_temp.visit(33, '2025-05-01');
select pg_temp.visit(33, '2025-05-02');
select pg_temp.sub(34, 4, '2025-05-01', null);
select pg_temp.visit(34, '2025-05-10');
select pg_temp.visit(34, '2025-06-01');
select pg_temp.sub(35, 4, '2025-05-01', null);
select pg_temp.visit(35, '2025-05-10');
select pg_temp.visit(35, '2025-05-10');

-- ---- the rule ---------------------------------------------------------------------------------------------------
select is(pg_temp.listed(11) || ' ' || pg_temp.listed(12), 'no member', '13 days is not listed, 14 is');
select is(pg_temp.listed(13), 'no', 'a membership 13 days old with no visit is not listed');
select is(pg_temp.listed(27), 'member', 'a membership 14 days old and expiring today is');
select is(pg_temp.listed(15), 'member', 'a voided visit counts as no visit');
select is(pg_temp.listed(16) || ' ' || pg_temp.listed(17), 'member no',
  'expired yesterday and in grace is listed; a future membership is not');
select is(pg_temp.listed(18), 'no', 'class-only is in neither list, whatever the visits');
select is(pg_temp.listed(19), 'no', 'a guest with one counted visit is not listed');
select is(pg_temp.listed(20), 'guest', 'a guest with two visits, the last 20 days ago, is');
select is(pg_temp.listed(21) || ' ' || pg_temp.listed(1), 'no no', 'deactivated members and staff are never listed');
select is(pg_temp.listed(23) || ' ' || pg_temp.listed(28), 'no guest', 'the window is today and the 89 days before it');
select is(pg_temp.listed(25), 'no', 'a member whose latest membership is time-based is not a guest');
select is(pg_temp.listed(26) || ' ' || pg_temp.listed(24), 'no no', 'seen 13 days ago or yesterday: not listed');
select is(pg_temp.listed(30) || ' ' || pg_temp.listed(31), 'member no',
  'a renewal keeps the run: absent and renewed yesterday is listed; after a longer gap the run starts again');
select is(pg_temp.listed(32) || ' ' || pg_temp.listed(33), 'no no', 'a live class-only or monthly membership: not a guest');
select is(pg_temp.listed(34), 'guest', 'a guest last seen exactly 14 days ago is listed');
select is(pg_temp.listed(35), 'no', 'two check-ins on one day are one visit');
select is(
  (select string_agg(member_name || ':' || coalesce(last_visit::text, 'never'), ',')
   from private.gym_absent_members_at(pg_temp.g(1), '2025-06-15', 200, 0)),
  'LONG GONE:2024-08-19,EXPIRED:never,NEVER:never,RENEWED:2025-05-20,VOIDED:never,TWO LIVE:2025-05-30,FOURTEEN:2025-06-01,START FOURTEEN:never',
  'longest absent first, counted from the last visit, else from the membership start');
select is(
  (select count(*)::text || ' ' || max(expiry_date)::text from private.gym_absent_members_at(pg_temp.g(1), '2025-06-15', 200, 0)
   where member_name = 'TWO LIVE'),
  '1 2025-07-20', 'two live memberships: listed once, latest expiry');
select is(
  (select string_agg(member_name || ':' || last_visit::text, ',') from private.gym_absent_guests_at(pg_temp.g(1), '2025-06-15', 200, 0)),
  'LAST DAY:2025-05-02,TWO VISITS:2025-05-26,GUEST FOURTEEN:2025-06-01', 'guests, longest absent first');
select is(
  (select total_count::text || ':' || count(*) over ()::text || ':' || member_name || ':' || phone
   from private.gym_absent_members_at(pg_temp.g(1), '2025-06-15', 2, 4) limit 1),
  '8:2:VOIDED:+237680000015', 'members paging: total over the whole list, with the phone');
select is(
  (select total_count::text || ':' || member_name from private.gym_absent_guests_at(pg_temp.g(1), '2025-06-15', 1, 1)),
  '3:TWO VISITS', 'guests paging');

-- Grace is 3 days: 'Expired' (expiry 06-14) is held up to 06-17, lost from 06-18 (0202's boundary).
select is(
  (select string_agg((select count(*) from private.gym_absences(pg_temp.g(1), d) where member_id = pg_temp.m(16))::text, ',' order by d)
   from (values ('2025-06-17'::date), ('2025-06-18')) v(d)),
  '1,0', 'listed until the grace period ends');

-- A gym that has just started recording: gym 4, one membership held since January.
insert into plans (id, gym_id, name, plan_type, price, billing_interval, duration_days)
values (pg_temp.p(9), pg_temp.g(4), 'Monthly', 'monthly', 1000, 'monthly', 30);
insert into members (id, gym_id, user_id, role, name) values
  (pg_temp.m(36), pg_temp.g(4), pg_temp.u(36), 'member', 'Unseen'),
  (pg_temp.m(37), pg_temp.g(4), pg_temp.u(37), 'member', 'First in');
insert into subscriptions (gym_id, member_id, plan_id, status, start_date, expiry_date)
values (pg_temp.g(4), pg_temp.m(36), pg_temp.p(9), 'active', '2025-01-01', '2025-12-31');
select is(
  (select count(*)::text || ' ' || count(member_id)::text || ' ' || count(total_count)::text
   from private.gym_absent_members_at(pg_temp.g(4), '2025-06-15', 50, 0)),
  '1 0 0', 'no check-in yet: nobody, and the one row that says why');
insert into attendance_events (gym_id, member_id, checked_in_at, checked_out_at, checkout_type)
values (pg_temp.g(4), pg_temp.m(37), '2025-06-02 12:00+01', '2025-06-02 13:00+01', 'manual');
select is(
  (select count(*) from private.gym_absences(pg_temp.g(4), '2025-06-15'))::int, 0,
  'first check-in 13 days ago: nobody has been absent 14 days');
select is(
  (select string_agg(member_name, ',') from private.gym_absent_members_at(pg_temp.g(4), '2025-06-16', 50, 0)),
  'UNSEEN', 'listed 14 days after the first check-in');
select is(
  (select member_since from private.gym_absences(pg_temp.g(4), '2025-06-16')), '2025-06-02'::date,
  'the absence counts from the first check-in, not the January membership');

-- ---- who may read, and only their own gym -----------------------------------------------------------------------
delete from attendance_events where gym_id = pg_temp.g(1);
delete from subscriptions where gym_id = pg_temp.g(1);
select pg_temp.sub(12, 1, private.gym_today(pg_temp.g(1)) - 30, private.gym_today(pg_temp.g(1)) + 30);
select pg_temp.sub(20, 4, private.gym_today(pg_temp.g(1)) - 60, null);
select pg_temp.visit(20, private.gym_today(pg_temp.g(1)) - 40);
select pg_temp.visit(20, private.gym_today(pg_temp.g(1)) - 20);

create function pg_temp.reads(p_user int, p_gym int, p_role text) returns text language plpgsql as $f$
declare v text;
begin
  perform pg_temp.claims(p_user, p_gym, p_role);
  select (select count(member_id) from public.gym_absent_members())::text || '/' || (select count(*) from public.gym_absent_guests())::text into v;
  return v;
exception when others then
  return sqlstate;
end $f$;

set local role authenticated;
select is(pg_temp.reads(1, 1, 'owner'), '1/1', 'owner reads both lists');
select is(pg_temp.reads(2, 1, 'manager'), '1/1', 'manager too');
select is(pg_temp.reads(3, 1, 'supervisor'), '1/1', 'supervisor too');
select is(pg_temp.reads(4, 1, 'receptionist') || ' ' || pg_temp.reads(5, 1, 'coach') || ' ' || pg_temp.reads(12, 1, 'member'),
  '42501 42501 42501', 'receptionist, coach and member are refused');
select is(pg_temp.reads(6, 2, 'owner'), '0/0', 'another gym''s owner sees none of it');
select is(pg_temp.reads(6, 1, 'owner'), '42501', 'and cannot claim this gym');
select is(pg_temp.reads(7, 3, 'owner'), '42501', 'a suspended gym is refused');
select throws_ok(format('select * from private.gym_absent_members_at(%L, current_date, 50, 0)', pg_temp.g(1)), '42501', null,
  'a signed-in caller cannot reach the unguarded forms');
reset role;

select ok(
  not has_function_privilege('anon', 'public.gym_absent_members(integer, integer)', 'execute')
  and not has_function_privilege('anon', 'public.gym_absent_guests(integer, integer)', 'execute'),
  'anon cannot execute either function');
select ok(
  has_function_privilege('authenticated', 'public.gym_absent_members(integer, integer)', 'execute')
  and has_function_privilege('authenticated', 'public.gym_absent_guests(integer, integer)', 'execute'),
  'authenticated can');

select * from finish();
rollback;
