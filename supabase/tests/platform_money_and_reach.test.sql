-- 0200 (Story 39.3): money per currency, cities, time to first check-in, the per-currency total, and what the stored snapshot
-- returns. Every date is relative to today in Africa/Douala, and every existing gym is left out inside this rolled-back
-- transaction, so the figures are exactly those of the rows seeded here.
--
-- Months are numbered back from the current one (k = 0). The counted gyms are created in month 6: A and B in one city, D with
-- no city. C is left out, in another city.
begin;
select plan(34);

create function pg_temp.u(p text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000003930' || p)::uuid $$;
create function pg_temp.claims(p_sub uuid, p_gym uuid, p_role text) returns void language sql as $$
  select set_config('request.jwt.claims',
    jsonb_build_object('sub', p_sub, 'role', 'authenticated', 'gym_id', p_gym, 'app_role', p_role, 'aal', 'aal1')::text, true) $$;
create function pg_temp.mon(k int) returns date language sql as $$
  select (date_trunc('month', now() at time zone 'Africa/Douala') - make_interval(months => k))::date $$;
-- Noon (Douala) on a day of month k.
create function pg_temp.at(k int, p_day int default 10) returns timestamptz language sql as $$
  select (pg_temp.mon(k) + (p_day - 1) + time '12:00') at time zone 'Africa/Douala' $$;
create function pg_temp.money(k int) returns jsonb language sql as $$
  select jsonb_build_array(r.subscription_payments, r.money_recorded, r.refunds)
  from private.compute_platform_monthly_money() r where r.month = pg_temp.mon(k) $$;
create function pg_temp.reach(k int) returns jsonb language sql as $$
  select jsonb_build_array(r.active_cities, r.gyms_without_city)
  from private.compute_platform_monthly_money() r where r.month = pg_temp.mon(k) $$;
create function pg_temp.first_check_in() returns jsonb language sql as $$
  select jsonb_build_array(median_days_to_first_visit, gyms_without_visit) from private.compute_platform_first_check_in() $$;
create function pg_temp.split(p_cash int, p_mobile int, p_bank int) returns jsonb language sql as $$
  select jsonb_build_object('cash', p_cash, 'mobile_money', p_mobile, 'bank_transfer', p_bank) $$;
create function pg_temp.total() returns jsonb language plpgsql as $$
declare v jsonb;
begin
  perform pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
  select m.total_payments_processed into v from public.platform_metrics() m;
  return v;
end $$;
create function pg_temp.exclude(p_gym text, p_excluded boolean) returns void language plpgsql as $$
begin
  perform pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
  set local role authenticated;
  perform set_gym_excluded_from_metrics(pg_temp.u(p_gym), p_excluded);
  reset role;
end $$;
create function pg_temp.pay(p_id text, p_member text, p_amount int, p_method text, p_at timestamptz,
                            p_status payment_status default 'verified', p_currency text default 'XAF',
                            p_voided boolean default false) returns void language sql as $$
  insert into payments (id, gym_id, member_id, amount, currency, method, status, purpose, created_at, voided_at, flagged_reason)
  select pg_temp.u(p_id), m.gym_id, m.id, p_amount, p_currency, p_method, p_status, 'subscription', p_at,
         case when p_voided then now() end, case when p_status = 'flagged' then 'provider_declined' end
  from members m where m.id = pg_temp.u(p_member) $$;
create function pg_temp.saas(p_gym text, p_amount int, p_currency text, p_status payment_status, p_at timestamptz)
returns void language sql as $$
  insert into saas_billing_payments (gym_id, amount, currency, status, created_at)
  values (pg_temp.u(p_gym), p_amount, p_currency, p_status, p_at) $$;
create function pg_temp.refund(p_payment text, p_amount int, p_at timestamptz, p_currency text default 'XAF')
returns void language sql as $$
  insert into refunds (gym_id, payment_id, amount, currency, reason, actor_id, created_at)
  select p.gym_id, p.id, p_amount, p_currency, 'seeded refund', pg_temp.u('01'), p_at from payments p where p.id = pg_temp.u(p_payment) $$;
create function pg_temp.visit(p_member text, p_day date, p_voided boolean default false) returns void language sql as $$
  insert into attendance_events (gym_id, member_id, checked_in_at, checked_out_at, visit_day, voided_at, voided_by, void_reason)
  select m.gym_id, m.id, (p_day + time '12:00') at time zone 'Africa/Douala', (p_day + time '13:00') at time zone 'Africa/Douala',
         p_day, case when p_voided then now() end, case when p_voided then m.user_id end, case when p_voided then 'entered by mistake' end
  from members m where m.id = pg_temp.u(p_member) $$;

insert into auth.users (id) values (pg_temp.u('01')), (pg_temp.u('07'));
update users set is_super_admin = true where id = pg_temp.u('01');
select set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);
update gyms set excluded_from_metrics = true where not excluded_from_metrics;
select set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);

-- ---- an empty platform -------------------------------------------------------------------------------------------
select is((select count(*)::int from private.compute_platform_monthly_money() r
           where num_nonnulls(r.subscription_payments, r.money_recorded, r.refunds, r.active_cities, r.gyms_without_city) = 0), 12,
  'no counted gym: 12 months, every money and city figure no data');
select is(pg_temp.first_check_in(), '[null, 0]'::jsonb, 'no counted gym: no median, none without a check-in');
select is(pg_temp.total(), null, 'no money at all: the total names no currency');

-- ---- seed --------------------------------------------------------------------------------------------------------
insert into tiers (id, name, monthly_price, annual_price, member_cap) values (pg_temp.u('20'), 'Money Tier', 5000, 50000, 100);
insert into gyms (id, name, tier_id, allow_gymos_support, created_at)
select pg_temp.u(x), 'Money ' || x, pg_temp.u('20'), true, pg_temp.at(6, 1) from unnest(array['30', '31', '32', '33']) x;
select set_config('app.gym_location_bypass', 'true', true);
with c as (select id, country_code, row_number() over (order by country_code, slug) as n from public.cities)
update gyms g set country = c.country_code, city_id = c.id from c
where c.n = case when g.id = pg_temp.u('32') then 2 else 1 end
  and g.id in (pg_temp.u('30'), pg_temp.u('31'), pg_temp.u('32'));
select set_config('app.gym_location_bypass', 'false', true);
select pg_temp.exclude('32', true);
insert into auth.users (id) select pg_temp.u(x) from unnest(array['41', '42', '43', '44', '45']) x;
insert into members (id, gym_id, user_id, role, name, created_at)
select pg_temp.u(m), pg_temp.u(g), pg_temp.u(m), r::member_role, 'P' || m, pg_temp.at(6, 1)
from (values ('41', '30', 'member'), ('42', '31', 'member'), ('43', '32', 'member'), ('44', '31', 'coach'), ('45', '33', 'member')) v(m, g, r);

select is((select count(distinct city_id)::int from gyms where id in (pg_temp.u('30'), pg_temp.u('31'))) * 10
          + (select count(*)::int from gyms where id = pg_temp.u('33') and city_id is null), 11,
  'control: A and B share a city, D has none');
select is(pg_temp.money(5), '[null, null, null]'::jsonb, 'gyms but never any money: no data, no invented currency');

-- ---- first check-in ----------------------------------------------------------------------------------------------
select is(pg_temp.first_check_in(), '[null, 3]'::jsonb, 'no gym has a check-in: no median, three gyms without');
select pg_temp.visit('43', pg_temp.mon(6));          -- left-out gym
select pg_temp.visit('44', pg_temp.mon(6));          -- staff
select pg_temp.visit('45', pg_temp.mon(6), true);    -- voided
select is(pg_temp.first_check_in(), '[null, 3]'::jsonb, 'left-out, staff and voided visits are no first check-in');
select pg_temp.visit('41', pg_temp.mon(6) + 3);
select pg_temp.visit('41', pg_temp.mon(6) + 20);
select pg_temp.visit('42', pg_temp.mon(6) + 10);
select is(pg_temp.first_check_in(), '[7, 1]'::jsonb, 'median of 3 and 10 whole days, rounded; one gym without');
select pg_temp.visit('45', pg_temp.mon(6) - 1);
select is(pg_temp.first_check_in(), '[3, 0]'::jsonb, 'a visit dated before the gym counts as 0 days, not less');

-- ---- cities ------------------------------------------------------------------------------------------------------
select pg_temp.visit('41', pg_temp.mon(4));
select pg_temp.visit('42', pg_temp.mon(4));
select pg_temp.visit('43', pg_temp.mon(4));
select pg_temp.visit('45', pg_temp.mon(4));
select pg_temp.visit('45', pg_temp.mon(3));
select pg_temp.visit('41', pg_temp.mon(3), true);
select pg_temp.visit('44', pg_temp.mon(3));
select is(pg_temp.reach(4), '[1, 1]'::jsonb, 'two gyms in one city and one without: 1 city, 1 city not set');
select is(pg_temp.reach(3), '[0, 1]'::jsonb, 'voided and staff visits make no city active');
select pg_temp.visit('41', pg_temp.mon(1));       -- the 1st of the next month
select is(pg_temp.reach(2), '[0, 0]'::jsonb, 'a month with no visit: zero, the next month''s 1st not in it');

-- ---- money -------------------------------------------------------------------------------------------------------
select pg_temp.pay('51', '41', 1000, 'cash', pg_temp.at(4));
select pg_temp.pay('52', '41', 200, 'mtn_momo', pg_temp.at(4));
select pg_temp.pay('53', '42', 30, 'orange_money', pg_temp.at(4));
select pg_temp.pay('54', '42', 4, 'manual_momo', pg_temp.at(4));
select pg_temp.pay('55', '42', 5000, 'mobile_money', pg_temp.at(4));
select pg_temp.pay('56', '45', 60000, 'bank_transfer', pg_temp.at(4));
select pg_temp.pay('57', '41', 9, 'cash', pg_temp.at(4), 'pending');
select pg_temp.pay('58', '41', 9, 'cash', pg_temp.at(4), 'processing');
select pg_temp.pay('59', '41', 9, 'cash', pg_temp.at(4), 'flagged');
select pg_temp.pay('60', '41', 9, 'cash', pg_temp.at(4), 'verified', 'XAF', true);
select pg_temp.pay('61', '43', 9, 'cash', pg_temp.at(4));
select pg_temp.pay('62', '43', 9, 'cash', pg_temp.at(4), 'verified', 'GBP');
select pg_temp.pay('63', '41', 7, 'cash', pg_temp.at(3), 'verified', 'EUR');
-- 00:30 local on the 1st of month 2 is still month 3 in UTC.
select pg_temp.pay('64', '41', 80, 'cash', (pg_temp.mon(2) + time '00:30') at time zone 'Africa/Douala');
select pg_temp.saas('30', 15000, 'XAF', 'verified', pg_temp.at(5));
select pg_temp.saas('31', 50000, 'XAF', 'verified', pg_temp.at(5));
select pg_temp.saas('30', 20, 'USD', 'verified', pg_temp.at(1));
select pg_temp.saas('30', 9, 'XAF', 'processing', pg_temp.at(5));
select pg_temp.saas('30', 9, 'XAF', 'flagged', pg_temp.at(5));
select pg_temp.saas('32', 9, 'XAF', 'verified', pg_temp.at(5));

select is(pg_temp.money(4) -> 1, jsonb_build_object('XAF', pg_temp.split(1000, 5234, 60000), 'EUR', pg_temp.split(0, 0, 0)),
  'split by method; pending, processing, flagged, voided and left-out rows not counted, no left-out currency');
select is(pg_temp.money(3) -> 1, jsonb_build_object('XAF', pg_temp.split(0, 0, 0), 'EUR', pg_temp.split(7, 0, 0)),
  'two currencies stay apart');
select is(pg_temp.money(2) -> 1 -> 'XAF', pg_temp.split(80, 0, 0), 'the month is the gym-local one');
select is(pg_temp.money(5) -> 0, '{"XAF": 65000, "USD": 0}'::jsonb, 'subscription payments received: verified only, per currency');
select is(pg_temp.money(1) -> 0, '{"XAF": 0, "USD": 20}'::jsonb, 'a month without that currency reads 0');
select is(pg_temp.money(4) -> 2, 'null'::jsonb, 'no refund ever: no data');
select is(pg_temp.money(7), '[null, null, null]'::jsonb, 'before the first counted gym: no data');

-- ---- refunds -----------------------------------------------------------------------------------------------------
select set_config('gymos_test.recorded', (pg_temp.money(4) -> 1)::text, true);
select pg_temp.refund('51', 400, pg_temp.at(2));
select pg_temp.refund('61', 9, pg_temp.at(2));       -- left-out gym
select is(jsonb_build_array(pg_temp.money(4) -> 1, pg_temp.money(4) -> 2, pg_temp.money(2) -> 2, pg_temp.money(2) -> 1 -> 'XAF'),
  jsonb_build_array(current_setting('gymos_test.recorded')::jsonb, '{"XAF": 0}'::jsonb, '{"XAF": 400}'::jsonb, pg_temp.split(80, 0, 0)),
  'the payment stays in its month, the refund is in its own month and is not subtracted');

-- ---- the all-time total ------------------------------------------------------------------------------------------
select is(pg_temp.total(), '{"XAF": 66314, "EUR": 7}'::jsonb, 'total payments processed: one per currency, refunds not subtracted');

-- ---- the gym's own month, and a timezone that is none ------------------------------------------------------------
-- 00:30 in Douala on the 1st of month k is the previous month in New York (gym 34) and, read as UTC (gym 35), too.
create function pg_temp.edge(k int) returns timestamptz language sql as $$
  select (pg_temp.mon(k) + time '00:30') at time zone 'Africa/Douala' $$;
insert into gyms (id, name, tier_id, timezone, created_at)
select pg_temp.u(g), 'Money ' || g, pg_temp.u('20'), z, pg_temp.at(6, 1)
from (values ('34', 'America/New_York'), ('35', 'Not/AZone')) v(g, z);
insert into auth.users (id) values (pg_temp.u('46')), (pg_temp.u('47'));
insert into members (id, gym_id, user_id, role, name, created_at)
select pg_temp.u(m), pg_temp.u(g), pg_temp.u(m), 'member', 'P' || m, pg_temp.at(6, 1) from (values ('46', '34'), ('47', '35')) v(m, g);
select pg_temp.pay('65', '46', 500, 'cash', pg_temp.at(5), 'verified', 'CHF');
select pg_temp.saas('34', 300, 'CHF', 'verified', pg_temp.edge(3));
select pg_temp.refund('65', 100, pg_temp.edge(3), 'CHF');
select is(jsonb_build_array(pg_temp.money(4) -> 0 -> 'CHF', pg_temp.money(3) -> 0 -> 'CHF',
                            pg_temp.money(4) -> 2 -> 'CHF', pg_temp.money(3) -> 2 -> 'CHF'),
  '[300, 0, 100, 0]'::jsonb, 'a subscription and a refund at a month edge count in the gym''s month, not Douala''s');
select pg_temp.pay('66', '47', 40, 'cash', pg_temp.edge(3), 'verified', 'SEK');
select pg_temp.saas('35', 50, 'SEK', 'verified', pg_temp.edge(3));
select pg_temp.refund('66', 10, pg_temp.edge(3), 'SEK');
select set_config('gymos_test.failed', (select count(*)::text from job_runs where job_name = 'platform_monthly_usage' and status = 'failure'), true);
select private.refresh_platform_monthly_usage();
select is((select count(*)::int from job_runs where job_name = 'platform_monthly_usage' and status = 'failure'),
  current_setting('gymos_test.failed')::int, 'a gym with an invalid timezone does not break the refresh');
select is(jsonb_build_array(pg_temp.money(4) -> 0 -> 'SEK', pg_temp.money(4) -> 1 -> 'SEK' -> 'cash', pg_temp.money(4) -> 2 -> 'SEK'),
  '[50, 40, 10]'::jsonb, 'and its money is read on UTC');

-- ---- gym-local month and UTC month apart --------------------------------------------------------------------------
-- 00:30 in Douala on the 1st of month 3 is still month 4 in UTC; 02:00 UTC on that 1st is still month 4 in New York.
select pg_temp.pay('67', '41', 100, 'cash', pg_temp.at(5), 'verified', 'NOK');
select pg_temp.pay('68', '46', 100, 'cash', pg_temp.at(5), 'verified', 'DKK');
select pg_temp.saas('30', 70, 'NOK', 'verified', pg_temp.edge(3));
select pg_temp.refund('67', 7, pg_temp.edge(3), 'NOK');
select pg_temp.saas('34', 60, 'DKK', 'verified', (pg_temp.mon(3) + time '02:00') at time zone 'UTC');
select pg_temp.refund('68', 6, (pg_temp.mon(3) + time '02:00') at time zone 'UTC', 'DKK');
select is(jsonb_build_array(pg_temp.money(3) -> 0 -> 'NOK', pg_temp.money(4) -> 0 -> 'NOK',
                            pg_temp.money(3) -> 2 -> 'NOK', pg_temp.money(4) -> 2 -> 'NOK'),
  '[70, 0, 7, 0]'::jsonb, 'ahead of UTC: a subscription and a refund count in the gym''s month, not UTC''s');
select is(jsonb_build_array(pg_temp.money(4) -> 0 -> 'DKK', pg_temp.money(3) -> 0 -> 'DKK',
                            pg_temp.money(4) -> 2 -> 'DKK', pg_temp.money(3) -> 2 -> 'DKK'),
  '[60, 0, 6, 0]'::jsonb, 'behind UTC: the same');

-- ---- the stored snapshot, and leaving a gym out ------------------------------------------------------------------
select private.refresh_platform_monthly_usage();
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select results_eq(
  $$select month, subscription_payments, money_recorded, refunds, active_cities, gyms_without_city,
           median_days_to_first_visit, gyms_without_visit from public.platform_monthly_usage()$$,
  $$select m.*, f.* from private.compute_platform_monthly_money() m cross join private.compute_platform_first_check_in() f
    order by m.month$$,
  'the page reads what was computed, the summary on every month');
select pg_temp.exclude('33', true);
select private.refresh_platform_monthly_usage_if_stale();
select pg_temp.claims(pg_temp.u('01'), null, 'super_admin');
select is((select jsonb_build_array(r.money_recorded -> 'XAF' -> 'bank_transfer', r.gyms_without_city, r.median_days_to_first_visit)
           from public.platform_monthly_usage() r where r.month = pg_temp.mon(4)),
  '[0, 0, 7]'::jsonb, 'a gym left out is in no money, city or check-in figure after the next refresh');

-- ---- wrong callers (both functions were re-created) --------------------------------------------------------------
set local role anon;
select throws_ok($$select * from platform_monthly_usage()$$, '42501', null, 'anon: monthly figures refused');
select throws_ok($$select * from platform_metrics()$$, '42501', null, 'anon: totals refused');
reset role;
create function pg_temp.refused(p_sub text, p_role text) returns text language plpgsql as $$
declare v_out text := ''; v_fn text;
begin
  perform pg_temp.claims(pg_temp.u(p_sub), pg_temp.u('31'), p_role);
  set local role authenticated;
  foreach v_fn in array array['platform_monthly_usage', 'platform_metrics'] loop
    begin
      execute format('select * from public.%I()', v_fn);
      v_out := v_out || 'allowed ';
    exception when others then
      v_out := v_out || sqlerrm || ' ';
    end;
  end loop;
  reset role;
  return btrim(v_out);
end $$;
select is(pg_temp.refused('42', 'member'), 'permission denied permission denied', 'member refused');
select is(pg_temp.refused('44', 'owner'), 'permission denied permission denied', 'owner refused');
select is(pg_temp.refused('07', 'support'), 'permission denied permission denied', 'support refused');
select ok(
  not has_function_privilege('anon', 'public.platform_monthly_usage()', 'execute')
  and not has_function_privilege('anon', 'public.platform_metrics()', 'execute')
  and not exists (
    select 1 from unnest(array['anon', 'authenticated', 'service_role']) r,
      unnest(array['private.compute_platform_monthly_money()', 'private.compute_platform_first_check_in()']) fn
    where has_function_privilege(r, fn, 'execute')),
  'no anon EXECUTE, and no client role can run the computations');

select * from finish();
rollback;
