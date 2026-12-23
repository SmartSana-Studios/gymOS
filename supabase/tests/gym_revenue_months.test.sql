-- Story 40.3: revenue against last month (0204). The rule is proven through private.gym_revenue_months_at at FIXED dates.
-- The public function, the role and gym boundary and the equality with the Overview card are proven on rows placed
-- relative to the gym's own current month, so no assertion depends on the run date.

begin;
select plan(32);

create function pg_temp.g(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0043-0000000001' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.u(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0043-0000000002' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.m(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0043-0000000003' || lpad(to_hex(n), 2, '0'))::uuid $f$;
create function pg_temp.y(n int) returns uuid language sql immutable as $f$ select ('00000000-0000-0000-0043-0000000004' || lpad(to_hex(n), 2, '0'))::uuid $f$;

create function pg_temp.pay(p_n int, p_gym int, p_member int, p_amount int, p_purpose text, p_at timestamptz,
                            p_status text default 'verified', p_voided boolean default false, p_currency text default 'XAF')
returns void language sql as $f$
  insert into payments (id, gym_id, member_id, amount, currency, method, status, purpose, voided_at, created_at, flagged_reason)
  values (pg_temp.y(p_n), pg_temp.g(p_gym), pg_temp.m(p_member), p_amount, p_currency, 'cash', p_status::payment_status, p_purpose,
          case when p_voided then p_at end, p_at, case when p_status = 'flagged' then 'staff_flagged' end)
$f$;
create function pg_temp.refund(p_payment int, p_gym int, p_amount int, p_at timestamptz) returns void language sql as $f$
  insert into refunds (gym_id, payment_id, amount, currency, reason, actor_id, created_at)
  select pg_temp.g(p_gym), id, p_amount, currency, 'test refund', pg_temp.u(1), p_at from payments where id = pg_temp.y(p_payment)
$f$;
create function pg_temp.claims(p_user int, p_gym int, p_role text) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', pg_temp.u(p_user), 'role', 'authenticated', 'gym_id', pg_temp.g(p_gym), 'app_role', p_role)::text, true);
end $f$;
-- "memberships/fees/sessions revenue refunds net payers per_payer" of one month, XAF unless said.
create function pg_temp.row(p_gym int, p_now timestamptz, p_month date, p_currency text default 'XAF') returns text language sql as $f$
  select concat_ws(' ', memberships || '/' || registration_fees || '/' || sessions, revenue, refunds, net, paying_members,
                   coalesce(round(revenue_per_paying_member, 2)::text, 'none'))
  from private.gym_revenue_months_at(pg_temp.g(p_gym), p_now) where month = p_month and currency = p_currency
$f$;
create function pg_temp.compare(p_gym int, p_now timestamptz) returns text language sql as $f$
  select concat_ws(' ', to_day, previous_to_day, coalesce(previous_net::text, 'none'))
  from private.gym_revenue_months_at(pg_temp.g(p_gym), p_now) where in_progress and currency = 'XAF'
$f$;

-- ---- fixtures ---------------------------------------------------------------------------------------------------
insert into tiers (id, name, monthly_price, annual_price, member_cap) values ('00000000-0000-0000-0043-000000000001', 'Revenue Tier', 5000, 50000, null);
-- A: the rule, at 2025 dates. B: another gym. S: suspended. C: compared months. Z: invalid timezone. L: the live card.
insert into gyms (id, name, tier_id, capacity, timezone, status, created_at)
select pg_temp.g(i), 'Revenue Gym ' || i, '00000000-0000-0000-0043-000000000001', 100, tz, s, c::timestamptz
from (values (1, 'Africa/Douala', 'active'::gym_status, '2025-02-10'), (2, 'Africa/Douala', 'active', '2025-02-10'),
             (3, 'Africa/Douala', 'suspended', '2025-02-10'), (4, 'Africa/Douala', 'active', '2025-10-10'),
             (5, 'Nowhere/Nothing', 'active', '2025-02-10'), (6, 'Africa/Douala', 'active', '2025-02-10'),
             (7, 'Africa/Douala', 'active', '2025-11-02'), (8, 'Pacific/Kiritimati', 'active', '2025-02-10'),
             (9, 'Etc/GMT+12', 'active', '2025-02-10')) v(i, tz, s, c);

-- Users 1..5: owner, manager, supervisor, receptionist, coach of gym 1. 6 owner of 2, 7 owner of 3, 8 owner of 6.
insert into auth.users (id) select pg_temp.u(n) from generate_series(1, 40) n;
insert into members (id, gym_id, user_id, role, name)
select pg_temp.m(n), pg_temp.g(g), pg_temp.u(n), r::member_role, 'Person ' || n
from (values (1, 1, 'owner'), (2, 1, 'manager'), (3, 1, 'supervisor'), (4, 1, 'receptionist'), (5, 1, 'coach'), (6, 2, 'owner'),
             (7, 3, 'owner'), (8, 6, 'owner'), (9, 8, 'owner'), (10, 9, 'owner'), (19, 7, 'member'), (20, 1, 'receptionist'), (11, 1, 'member'), (12, 1, 'member'), (13, 1, 'member'), (14, 2, 'member'),
             (15, 4, 'member'), (16, 5, 'member'), (17, 6, 'member'), (18, 6, 'member')) v(n, g, r);

-- Gym 1, April 2025.
select pg_temp.pay(1, 1, 11, 10000, 'subscription', '2025-04-05 10:00+01');
select pg_temp.pay(2, 1, 11, 2000, 'registration_fee', '2025-04-05 10:00+01');
select pg_temp.pay(3, 1, 12, 1500, 'session', '2025-04-06 10:00+01');
select pg_temp.pay(4, 1, 13, 9999, 'subscription', '2025-04-07 10:00+01', 'pending');
select pg_temp.pay(5, 1, 13, 9999, 'subscription', '2025-04-07 10:00+01', 'flagged');
select pg_temp.pay(6, 1, 13, 9999, 'registration_fee', '2025-04-07 10:00+01', 'verified', true);
-- 00:30 on 1 May in Douala is still 30 April in UTC.
select pg_temp.pay(7, 1, 13, 4000, 'subscription', '2025-04-30 23:30+00');
-- May: a refund of an April payment, and a second currency.
select pg_temp.refund(1, 1, 3000, '2025-05-10 10:00+01');
select pg_temp.pay(8, 1, 12, 20, 'subscription', '2025-05-11 10:00+01', 'verified', false, 'EUR');
-- Gym 2 pays in April too.
select pg_temp.pay(9, 2, 14, 77000, 'subscription', '2025-04-05 10:00+01');

-- ---- the rule ---------------------------------------------------------------------------------------------------
select is(pg_temp.row(1, '2025-06-15 12:00+01', '2025-04-01'), '10000/2000/1500 13500 0 13500 2 6750.00',
  'split three ways, the total is their sum; pending, flagged and voided are not counted; another gym is not');
select is(pg_temp.row(1, '2025-06-15 12:00+01', '2025-05-01'), '4000/0/0 4000 3000 1000 1 4000.00',
  'gym-local month; a refund of an earlier month is in its own month, apart; per paying member is before refunds');
select is(pg_temp.row(1, '2025-06-15 12:00+01', '2025-05-01', 'EUR'), '20/0/0 20 0 20 1 20.00', 'another currency has its own row');
select is(pg_temp.row(1, '2025-06-15 12:00+01', '2025-03-01'), '0/0/0 0 0 0 0 none', 'no payment after the first record: 0, and none per paying member');
select is(
  (select count(*)::text || ' ' || min(month)::text || ' ' || max(month)::text || ' ' || string_agg(distinct currency, ',')
   from private.gym_revenue_months_at(pg_temp.g(1), '2025-06-15 12:00+01')),
  '24 2024-07-01 2025-06-01 EUR,XAF', '12 months, one row per currency');
select is(
  (select count(*)::text || ' ' || count(net)::text || ' ' || count(paying_members)::text
   from private.gym_revenue_months_at(pg_temp.g(1), '2025-06-15 12:00+01') where month < '2025-02-01' and currency = 'XAF'),
  '7 0 0', 'months before the gym''s first record have no figures');
select is(
  (select string_agg(distinct currency, ',') || ' ' || count(*)::text || ' ' || sum(net)::text
   from private.gym_revenue_months_at(pg_temp.g(6), '2025-06-15 12:00+01')),
  'XAF 12 0', 'a gym with no payment reads 0 XAF');

-- A refunded session payment comes out of the month's net like any other.
select pg_temp.refund(3, 1, 500, '2025-06-02 10:00+01');
select is(pg_temp.row(1, '2025-06-15 12:00+01', '2025-06-01'), '0/0/0 0 500 -500 0 none', 'a month of refunds only is negative');

-- A staff member's payment is revenue, but staff are not paying members.
select pg_temp.pay(10, 1, 20, 600, 'subscription', '2025-03-05 10:00+01');
select pg_temp.pay(11, 1, 11, 400, 'subscription', '2025-03-05 10:00+01');
select is(pg_temp.row(1, '2025-06-15 12:00+01', '2025-03-01'), '1000/0/0 1000 0 1000 1 400.00',
  'a staff payer raises revenue, neither paying members nor the figure per paying member');

-- ---- the same days of last month --------------------------------------------------------------------------------
-- Gym 4: November 2025.
select pg_temp.pay(20, 4, 15, 100, 'subscription', '2025-11-01 00:00+01');
select pg_temp.pay(21, 4, 15, 200, 'session', '2025-11-15 23:59+01');
select pg_temp.pay(22, 4, 15, 400, 'subscription', '2025-11-16 00:00+01');
select pg_temp.pay(23, 4, 15, 800, 'subscription', '2025-11-30 23:59+01');
select pg_temp.refund(20, 4, 10, '2025-11-15 12:00+01');
select pg_temp.pay(24, 4, 15, 5000, 'subscription', '2025-12-01 00:00+01');
select is(pg_temp.compare(4, '2025-12-15 23:59:30+01'), '2025-12-15 2025-11-15 290', 'the same number of days of the previous month, net');
select is(pg_temp.compare(4, '2025-12-15 11:00+01'), '2025-12-15 2025-11-15 100',
  'the matching day is cut at the same gym-local time of day');
select is(pg_temp.compare(4, '2025-12-31 12:00+01'), '2025-12-31 2025-11-30 1490', 'the 31st against a 30-day month: compared whole');
select is(pg_temp.compare(4, '2025-12-30 12:00+01'), '2025-12-30 2025-11-30 690', 'the 30th exists in November: cut there at noon');
select is(pg_temp.compare(4, '2025-11-20 12:00+01'), '2025-11-20 2025-10-20 none',
  'a gym created after the previous month''s first day: no data');
select is(pg_temp.compare(7, '2025-12-15 12:00+01'), '2025-12-15 2025-11-15 none', 'created on the 2nd: still no data');
select is(pg_temp.compare(4, '2026-01-15 12:00+01'), '2026-01-15 2025-12-15 5000', 'a full previous month compares');
select is(pg_temp.compare(4, '2026-02-15 12:00+01'), '2026-02-15 2026-01-15 0', 'a quiet previous period is 0, not no data');
select is(pg_temp.compare(1, '2025-07-15 12:00+01'), '2025-07-15 2025-06-15 -500', 'compared net includes refunds');
select is(
  (select count(*)::int from private.gym_revenue_months_at(pg_temp.g(4), '2025-12-15 12:00+01')
   where not in_progress and (to_day is not null or previous_to_day is not null or previous_net is not null)),
  0, 'only the running month carries the comparison');

select pg_temp.pay(30, 5, 16, 100, 'subscription', '2025-04-30 23:30+00');
select is(pg_temp.row(5, '2025-06-15 12:00+01', '2025-04-01'), '100/0/0 100 0 100 1 100.00', 'an invalid timezone reads as UTC');

-- ---- equal to the Overview card ---------------------------------------------------------------------------------
create temp table bounds as select * from private.gym_local_month_bounds('Africa/Douala', now());
select pg_temp.pay(40, 6, 17, 10000, 'subscription', (select month_start from bounds));
select pg_temp.pay(41, 6, 17, 2000, 'registration_fee', now());
select pg_temp.pay(42, 6, 18, 9999, 'registration_fee', now(), 'verified', true);
select pg_temp.pay(43, 6, 18, 9999, 'subscription', now(), 'pending');
select pg_temp.pay(44, 6, 18, 800, 'subscription', (select next_month_start - interval '1 minute' from bounds));
select pg_temp.pay(45, 6, 18, 700, 'subscription', (select month_start - interval '1 minute' from bounds));
select pg_temp.pay(46, 6, 18, 600, 'subscription', (select next_month_start from bounds));
select pg_temp.refund(40, 6, 2500, now());
select pg_temp.refund(45, 6, 100, now());

create temp table seen (label text primary key, mine bigint, card bigint);
grant all on seen to authenticated;
set local role authenticated;
select pg_temp.claims(8, 6, 'owner');
insert into seen select 'no sessions', net, public.gym_revenue_mtd() from public.gym_revenue_months() where in_progress;
reset role;
select pg_temp.pay(47, 6, 18, 3000, 'session', now());
select pg_temp.pay(48, 6, 17, 1200, 'session', now());
select pg_temp.refund(48, 6, 200, now());
set local role authenticated;
insert into seen select 'sessions', net, public.gym_revenue_mtd() + public.gym_session_revenue_mtd()
from public.gym_revenue_months() where in_progress;
reset role;

select is((select mine::text || ' ' || card::text from seen where label = 'no sessions'), '10200 10200',
  'the running month''s net equals the Overview card on mixed data');
select is((select mine::text || ' ' || card::text from seen where label = 'sessions'), '14200 14200',
  'with sessions it equals the card''s figure plus its guest-sessions line');

-- ---- who may read, and only their own gym -----------------------------------------------------------------------
create function pg_temp.reads(p_user int, p_gym int, p_role text) returns text language plpgsql as $f$
declare v text;
begin
  perform pg_temp.claims(p_user, p_gym, p_role);
  select count(*)::text || ':' || coalesce(sum(revenue) filter (where in_progress), 0)::text into v from public.gym_revenue_months();
  return v;
exception when others then
  return sqlstate;
end $f$;

create function pg_temp.to_day(p_user int, p_gym int) returns date language plpgsql as $f$
begin
  perform pg_temp.claims(p_user, p_gym, 'owner');
  return (select to_day from public.gym_revenue_months() where in_progress);
end $f$;

set local role authenticated;
select is(pg_temp.to_day(9, 8), (now() at time zone 'Pacific/Kiritimati')::date, 'to_day is the gym''s local date, UTC+14');
select is(pg_temp.to_day(10, 9), (now() at time zone 'Etc/GMT+12')::date, 'and UTC-12');
select is(pg_temp.reads(8, 6, 'owner'), '12:17000', 'owner reads 12 months');
select is(pg_temp.reads(1, 1, 'owner') || ' ' || pg_temp.reads(2, 1, 'manager') || ' ' || pg_temp.reads(3, 1, 'supervisor'),
  '12:0 12:0 12:0', 'owner, manager and supervisor of a gym see none of another''s money');
select is(pg_temp.reads(4, 1, 'receptionist') || ' ' || pg_temp.reads(5, 1, 'coach') || ' ' || pg_temp.reads(11, 1, 'member'),
  '42501 42501 42501', 'receptionist, coach and member are refused');
select is(pg_temp.reads(6, 6, 'owner'), '42501', 'another gym''s owner cannot claim this gym');
select is(pg_temp.reads(7, 3, 'owner'), '42501', 'a suspended gym is refused');
select throws_ok(format('select * from private.gym_revenue_months_at(%L, now())', pg_temp.g(1)), '42501', null,
  'the form that takes a gym is not callable');
reset role;

select ok(not has_function_privilege('anon', 'public.gym_revenue_months()', 'execute'), 'anon cannot execute it');
select ok(has_function_privilege('authenticated', 'public.gym_revenue_months()', 'execute'), 'authenticated can');

select * from finish();
rollback;
