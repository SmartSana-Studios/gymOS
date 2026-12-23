-- Story 40.4: busy days and hours (0205). The rule is proven through the private *_at form at a FIXED date
-- (today = Wednesday 2025-06-18, so the running week starts Monday 2025-06-16), so no assertion depends on the run date.
-- The role and gym boundary is then proven through the public function, on rows placed relative to the gym's own today.

begin;
select plan(25);

create function pg_temp.g(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0044-0000000001' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.u(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0044-0000000002' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.m(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0044-0000000003' || lpad(to_hex(n), 2, '0'))::uuid $f$;

-- The instant is UTC; 0205 reads it in the gym's zone.
create function pg_temp.visit(p_member int, p_at timestamptz, p_voided boolean default false, p_source text default 'qr')
returns void language sql as $f$
  insert into attendance_events (gym_id, member_id, checked_in_at, checked_out_at, checkout_type, source, entered_by,
                                 voided_at, voided_by, void_reason)
  select m.gym_id, m.id, p_at, p_at + interval '1 hour', 'manual', p_source,
         case when p_source = 'staff' then pg_temp.u(1) end,
         case when p_voided then now() end, case when p_voided then pg_temp.u(1) end,
         case when p_voided then 'entered by mistake' end
  from members m where m.id = pg_temp.m(p_member)
$f$;
-- 'isodow@hour=average', with the window: 'weeks from..to'.
create function pg_temp.grid(p_gym int, p_weeks int, p_today date default '2025-06-18') returns text language sql as $f$
  select min(weeks)::text || ' ' || coalesce(min(from_day)::text, '-') || '..' || coalesce(min(to_day)::text, '-') || ' '
         || coalesce(string_agg(isodow || '@' || hour || '=' || round(average, 3), ',' order by isodow, hour), 'none')
  from private.gym_busy_times_at(pg_temp.g(p_gym), p_today, p_weeks)
$f$;
create function pg_temp.claims(p_user int, p_gym int, p_role text) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.u(p_user), 'role', 'authenticated', 'gym_id', pg_temp.g(p_gym), 'app_role', p_role)::text, true);
end $f$;

-- ---- fixtures ---------------------------------------------------------------------------------------------------
-- Gyms: 1 New York (UTC-4 in June), 2 Douala, first check-in two Mondays ago, 3 suspended with none, 4 first check-in this
-- week, 5 an unknown zone, 6 quiet since April, 7 Douala, for the week boundary. All but 2 and 4 were created in 2024.
insert into tiers (id, name, monthly_price, annual_price, member_cap) values ('00000000-0000-0000-0044-000000000001', 'Busy Tier', 5000, 50000, null);
insert into gyms (id, name, tier_id, capacity, timezone, status, created_at)
select pg_temp.g(n), 'Busy Gym ' || n, '00000000-0000-0000-0044-000000000001', 100, tz, st::gym_status, created::timestamptz
from (values (1, 'America/New_York', 'active', '2024-01-01 12:00+00'), (2, 'Africa/Douala', 'active', '2025-06-04 12:00+00'),
             (3, 'Africa/Douala', 'suspended', '2024-01-01 12:00+00'), (4, 'Africa/Douala', 'active', '2025-06-16 12:00+00'),
             (5, 'Nowhere/Zone', 'active', '2024-01-01 12:00+00'), (6, 'Africa/Douala', 'active', '2024-01-01 12:00+00'),
             (7, 'Africa/Douala', 'active', '2024-01-01 12:00+00')) v(n, tz, st, created);

-- Staff of gym 1: 1 owner, 2 manager, 3 supervisor, 4 receptionist, 5 coach. 6 owner of gym 6, 7 owner of the suspended one.
insert into auth.users (id) select pg_temp.u(n) from generate_series(1, 20) n;
insert into members (id, gym_id, user_id, role, name)
select pg_temp.m(n), pg_temp.g(gym), pg_temp.u(n), role::member_role, 'Busy ' || n
from (values (1, 1, 'owner'), (2, 1, 'manager'), (3, 1, 'supervisor'), (4, 1, 'receptionist'), (5, 1, 'coach'), (6, 6, 'owner'),
             (7, 3, 'owner'), (11, 1, 'member'), (12, 1, 'member'), (13, 2, 'member'), (14, 4, 'member'), (15, 5, 'member'),
             (16, 6, 'member'), (17, 7, 'member')) v(n, gym, role);

-- Gym 1. Monday 2025-06-09 23:30 in New York is Tuesday 03:30 UTC.
select pg_temp.visit(11, '2025-06-10 03:30+00');
-- Monday 18:00 local: one QR scan and one desk entry, then the same hour three weeks earlier.
select pg_temp.visit(11, '2025-06-09 22:00+00');
select pg_temp.visit(12, '2025-06-09 22:59+00', false, 'staff');
select pg_temp.visit(11, '2025-05-19 22:15+00');
-- Not counted: voided, staff, the running week (Monday 00:00 local on).
select pg_temp.visit(12, '2025-06-09 22:30+00', true);
select pg_temp.visit(5, '2025-06-09 22:30+00');
select pg_temp.visit(1, '2025-06-10 12:00+00');
select pg_temp.visit(11, '2025-06-16 04:00+00');
select pg_temp.visit(11, '2025-06-17 22:00+00');
-- Sunday 2025-06-15 23:59 local is the last minute of the window.
select pg_temp.visit(12, '2025-06-16 03:59+00');
-- The first minute of the 4-week window (Monday 2025-05-19 00:00 local), and the last minute before it.
select pg_temp.visit(11, '2025-05-19 04:00+00');
select pg_temp.visit(12, '2025-05-19 03:59+00');
-- The first day of the 12-week window (2025-03-24), and the day before it.
select pg_temp.visit(11, '2025-03-24 16:00+00');
select pg_temp.visit(11, '2025-03-23 16:00+00');

-- Gym 2: first check-in Monday 2025-06-02, then Friday 2025-06-13, 07:00 local.
select pg_temp.visit(13, '2025-06-02 06:00+00');
select pg_temp.visit(13, '2025-06-13 06:00+00');
-- Gym 4: only this week.
select pg_temp.visit(14, '2025-06-17 06:00+00');
-- Gym 5: an unknown zone reads as UTC.
select pg_temp.visit(15, '2025-05-05 12:00+00');
select pg_temp.visit(15, '2025-06-10 03:30+00');
-- Gym 6: nothing since April.
select pg_temp.visit(16, '2025-04-07 12:00+00');
-- Gym 7: Sunday 23:30 UTC is Monday 00:30 in Douala; a week later that is the running week.
select pg_temp.visit(17, '2025-06-08 23:30+00');
select pg_temp.visit(17, '2025-06-15 23:30+00');

-- ---- the rule ---------------------------------------------------------------------------------------------------
select is(pg_temp.grid(1, 4), '4 2025-05-19..2025-06-15 1@0=0.250,1@18=0.750,1@23=0.250,7@23=0.250',
  '4 weeks: local day and hour, visits over 4; voided, staff, this week and older visits left out, desk entries counted');
select is(pg_temp.grid(1, 12), '12 2025-03-24..2025-06-15 1@0=0.083,1@12=0.083,1@18=0.250,1@23=0.083,7@23=0.167',
  '12 weeks: a wider window and a divisor of 12');
select is((select count(*)::int from private.gym_busy_times_at(pg_temp.g(1), '2025-06-18', 4) where isodow = 2), 0,
  'the 23:30 visit is on its local Monday, not the UTC Tuesday');
select is(pg_temp.grid(1, 99), pg_temp.grid(1, 4), 'any other window reads as 4');
select is(pg_temp.grid(1, null), pg_temp.grid(1, 4), 'no window reads as 4');
select is(pg_temp.grid(1, 4, '2025-06-16'), pg_temp.grid(1, 4, '2025-06-22'), 'every day of a week has the same window');
select is(pg_temp.grid(2, 4), '2 2025-06-02..2025-06-15 1@7=0.500,5@7=0.500',
  'first check-in two Mondays ago: divided by 2, however old the gym');
select is(pg_temp.grid(2, 12), '2 2025-06-02..2025-06-15 1@7=0.500,5@7=0.500', 'for 12 weeks too');
select is(pg_temp.grid(2, 4, '2025-06-09'), '1 2025-06-02..2025-06-08 1@7=1.000', 'a first check-in on a Monday starts that week');
update members set deactivated_at = '2025-06-14' where id = pg_temp.m(12);
select is(pg_temp.grid(1, 4), '4 2025-05-19..2025-06-15 1@0=0.250,1@18=0.750,1@23=0.250,7@23=0.250',
  'a deactivated member''s visits still count');
select is(pg_temp.grid(7, 4), '1 2025-06-09..2025-06-15 1@0=1.000',
  'the week boundary is the gym''s: UTC Sunday 23:30 is Monday in Douala');
select is(pg_temp.grid(4, 4), '0 -..- none', 'no full week since the first check-in: no window, no cell');
select is(pg_temp.grid(3, 4), '0 -..- none', 'no check-in at all: no window either');
select is(pg_temp.grid(5, 4), '4 2025-05-19..2025-06-15 2@3=0.250', 'an unknown zone reads as UTC');
select is(pg_temp.grid(6, 4), '4 2025-05-19..2025-06-15 none', 'no visit in the window: the window and no cell');

-- ---- who may read, and only their own gym -----------------------------------------------------------------------
delete from attendance_events where gym_id = pg_temp.g(1);
-- The Friday of the gym's own last finished week, at noon in New York, and a first check-in long before the 12 weeks.
select pg_temp.visit(11, now() - interval '20 weeks');
select pg_temp.visit(11, ((date_trunc('week', private.gym_today(pg_temp.g(1))::timestamp) - interval '3 days') + time '16:00') at time zone 'UTC');

create function pg_temp.reads(p_user int, p_gym int, p_role text) returns text language plpgsql as $f$
declare v text;
begin
  perform pg_temp.claims(p_user, p_gym, p_role);
  select count(*) filter (where average is not null)::text into v from public.gym_busy_times();
  return v;
exception when others then
  return sqlstate;
end $f$;

create function pg_temp.window_weeks(p_call text) returns text language plpgsql as $f$
declare v text;
begin
  execute format('select max(weeks)::text from public.%s', p_call) into v;
  return v;
end $f$;

set local role authenticated;
select is(pg_temp.reads(1, 1, 'owner'), '1', 'owner reads the grid');
select is(pg_temp.window_weeks('gym_busy_times(12)') || ' ' || pg_temp.window_weeks('gym_busy_times()'), '12 4',
  'the asked period reaches the rule; none is 4');
select is(pg_temp.reads(2, 1, 'manager') || ' ' || pg_temp.reads(3, 1, 'supervisor'), '1 1', 'manager and supervisor too');
select is(pg_temp.reads(4, 1, 'receptionist') || ' ' || pg_temp.reads(5, 1, 'coach') || ' ' || pg_temp.reads(11, 1, 'member'),
  '42501 42501 42501', 'receptionist, coach and member are refused');
select is(pg_temp.reads(6, 6, 'owner'), '0', 'another gym''s owner sees none of it');
select is(pg_temp.reads(6, 1, 'owner'), '42501', 'and cannot claim this gym');
select is(pg_temp.reads(7, 3, 'owner'), '42501', 'a suspended gym is refused');
select throws_ok(format('select * from private.gym_busy_times_at(%L, current_date, 4)', pg_temp.g(1)), '42501', null,
  'a signed-in caller cannot reach the unguarded form');
reset role;

select ok(not has_function_privilege('anon', 'public.gym_busy_times(integer)', 'execute'), 'anon cannot execute it');
select ok(has_function_privilege('authenticated', 'public.gym_busy_times(integer)', 'execute'), 'authenticated can');

select * from finish();
rollback;
