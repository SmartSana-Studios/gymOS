-- ============================================================================
-- 0200: money and reach (Epic 39, Story 39.3).
--
--   private.compute_platform_monthly_money()  the same 12 months as 0199's
--                             usage figures: money per currency, and cities.
--   private.compute_platform_first_check_in()  one row: median days from a
--                             gym's creation to its first member visit, and
--                             how many gyms have none yet.
--   private.platform_monthly_usage_snapshot    gains those columns (the two
--                             summary figures repeat on every row, like
--                             computed_at), so 0199's refresh rules, jobs and
--                             stale mark apply to them unchanged.
--   platform_monthly_usage()  returns the new columns (dropped and re-created,
--                             same grants).
--   platform_metrics()        total_payments_processed is now one total per
--                             currency (jsonb), no longer one sum of them all.
--
-- MONEY IS NEVER ADDED ACROSS CURRENCIES. Every money figure is a jsonb object
-- keyed by currency. A figure's currencies are those of the counted rows it has
-- ever had: a month without money reads 0 in each, and a figure with no row at
-- all (or a month before the first counted gym) is NULL, "no data".
--
--   subscription_payments  verified saas_billing_payments (gyms paying GymOS).
--   money_recorded         verified, non-voided payments (the gyms' own money),
--                          {"cash", "mobile_money", "bank_transfer"}. Mobile
--                          money is every method that is neither cash nor bank
--                          transfer: mtn_momo, orange_money, manual_momo,
--                          'mobile_money' (gateway collections) and any operator
--                          token the gateway reports (0036 left method open).
--   refunds                by the refund's own month, not subtracted above.
--
-- A row belongs to the month of its created_at in the gym's timezone, the date
-- basis of gym_revenue_mtd(); a blank or invalid timezone reads as UTC
-- (private.gym_local_date). A city counts in a month when a counted gym there
-- had a member visit in it; gyms with a visit and no city are counted apart.
--
-- Rollback: scripts/rollback-0200-platform-money-and-reach.sql.
-- ============================================================================

set local lock_timeout = '5s';

create function private.compute_platform_monthly_money()
returns table (
  month date,
  subscription_payments jsonb,
  money_recorded jsonb,
  refunds jsonb,
  active_cities bigint,
  gyms_without_city bigint
)
language plpgsql
stable
set search_path = public
set jit = off
as $$
declare
  v_current date := date_trunc('month', now() at time zone 'Africa/Douala')::date;
begin
  return query
  with counted as (
    select g.id, g.city_id, g.created_at from gyms g where not g.excluded_from_metrics
  ),
  started as (
    select date_trunc('month', min(private.gym_local_date(c.id, c.created_at))::timestamp)::date as mo from counted c
  ),
  months as (
    select (v_current - make_interval(months => i))::date as mo from generate_series(0, 11) i
  ),
  subs as (
    select date_trunc('month', private.gym_local_date(c.id, b.created_at)::timestamp)::date as mo, b.currency, sum(b.amount) as amount
    from saas_billing_payments b join counted c on c.id = b.gym_id
    where b.status = 'verified'
    group by 1, 2
  ),
  recorded as (
    select date_trunc('month', private.gym_local_date(c.id, p.created_at)::timestamp)::date as mo, p.currency,
           coalesce(sum(p.amount) filter (where p.method = 'cash'), 0) as cash,
           coalesce(sum(p.amount) filter (where p.method not in ('cash', 'bank_transfer')), 0) as mobile_money,
           coalesce(sum(p.amount) filter (where p.method = 'bank_transfer'), 0) as bank_transfer
    from payments p join counted c on c.id = p.gym_id
    where p.status = 'verified' and p.voided_at is null
    group by 1, 2
  ),
  returned as (
    select date_trunc('month', private.gym_local_date(c.id, r.created_at)::timestamp)::date as mo, r.currency, sum(r.amount) as amount
    from refunds r join counted c on c.id = r.gym_id
    group by 1, 2
  ),
  -- One row per month and counted gym with a member visit in it; limit 1 stops at the first one.
  visited as (
    select m.mo, c.id, c.city_id
    from months m
    cross join counted c
    cross join lateral (
      select 1
      from members p
      join attendance_counted a on a.member_id = p.id
      where p.gym_id = c.id and p.role = 'member'
        and a.visit_day >= m.mo and a.visit_day < (m.mo + interval '1 month')::date
      limit 1
    ) v
  ),
  reach as (
    select v.mo, count(distinct v.city_id) as cities, count(*) filter (where v.city_id is null) as no_city
    from visited v
    group by v.mo
  )
  select
    m.mo,
    case when m.mo >= s.mo then (
      select jsonb_object_agg(cur.currency, coalesce(x.amount, 0))
      from (select distinct t.currency from subs t) cur
      left join subs x on x.currency = cur.currency and x.mo = m.mo
    ) end,
    case when m.mo >= s.mo then (
      select jsonb_object_agg(cur.currency, jsonb_build_object(
               'cash', coalesce(x.cash, 0),
               'mobile_money', coalesce(x.mobile_money, 0),
               'bank_transfer', coalesce(x.bank_transfer, 0)))
      from (select distinct t.currency from recorded t) cur
      left join recorded x on x.currency = cur.currency and x.mo = m.mo
    ) end,
    case when m.mo >= s.mo then (
      select jsonb_object_agg(cur.currency, coalesce(x.amount, 0))
      from (select distinct t.currency from returned t) cur
      left join returned x on x.currency = cur.currency and x.mo = m.mo
    ) end,
    case when m.mo >= s.mo then coalesce(r.cities, 0) end,
    case when m.mo >= s.mo then coalesce(r.no_city, 0) end
  from months m
  cross join started s
  left join reach r on r.mo = m.mo
  order by m.mo;
end;
$$;

revoke all on function private.compute_platform_monthly_money() from public, anon, authenticated, service_role;

create function private.compute_platform_first_check_in()
returns table (median_days_to_first_visit integer, gyms_without_visit bigint)
language sql
stable
set search_path = public
as $$
  with firsts as (
    select private.gym_local_date(g.id, g.created_at) as created_on,
           (
             select min(f.day)
             from members p
             cross join lateral (select min(a.visit_day) as day from attendance_counted a where a.member_id = p.id) f
             where p.gym_id = g.id and p.role = 'member'
           ) as first_visit
    from gyms g
    where not g.excluded_from_metrics
  )
  -- The filter matters: greatest() skips a NULL and would count a gym with no visit as 0 days.
  -- numeric before round(): round() of a double sends 6.5 to 6.
  select round((percentile_cont(0.5) within group (order by greatest(first_visit - created_on, 0))
                  filter (where first_visit is not null))::numeric)::integer,
         count(*) filter (where first_visit is null)
  from firsts;
$$;

revoke all on function private.compute_platform_first_check_in() from public, anon, authenticated, service_role;

alter table private.platform_monthly_usage_snapshot
  add column subscription_payments jsonb,
  add column money_recorded jsonb,
  add column refunds jsonb,
  add column active_cities bigint,
  add column gyms_without_city bigint,
  add column median_days_to_first_visit integer,
  add column gyms_without_visit bigint;

create or replace function private.refresh_platform_monthly_usage()
returns void
language plpgsql
set search_path = public
as $$
declare
  v_started_at timestamptz := clock_timestamp();
begin
  -- One refresh at a time. A second one waits, then computes from what the first one's transaction committed.
  perform pg_advisory_xact_lock(hashtext('private.refresh_platform_monthly_usage')::bigint);

  -- Cleared before computing: a mark committed from here on survives for the next run. Outside the inner block, so a failure
  -- clears them too and the hourly run is the retry, not every minute.
  delete from private.platform_monthly_usage_stale where true;

  -- The inner block is a savepoint: on failure the old rows stay and the failure is still recorded.
  begin
    delete from private.platform_monthly_usage_snapshot where true;
    insert into private.platform_monthly_usage_snapshot
      (month, in_progress, weekly_training_members, active_gyms, visits_per_active_member, members_added, staff_added,
       member_retention, gym_retention, subscription_payments, money_recorded, refunds, active_cities, gyms_without_city,
       median_days_to_first_visit, gyms_without_visit)
    select u.month, u.in_progress, u.weekly_training_members, u.active_gyms, u.visits_per_active_member, u.members_added,
           u.staff_added, u.member_retention, u.gym_retention, m.subscription_payments, m.money_recorded, m.refunds,
           m.active_cities, m.gyms_without_city, f.median_days_to_first_visit, f.gyms_without_visit
    from private.compute_platform_monthly_usage() u
    join private.compute_platform_monthly_money() m on m.month = u.month
    cross join private.compute_platform_first_check_in() f;

    insert into job_runs (job_name, started_at, finished_at, status)
    values ('platform_monthly_usage', v_started_at, clock_timestamp(), 'success');
  -- query_canceled (statement timeout) is not part of "others" and has to be named.
  exception when query_canceled or others then
    insert into job_runs (job_name, started_at, finished_at, status, error)
    values ('platform_monthly_usage', v_started_at, clock_timestamp(), 'failure', sqlerrm);

    perform log_audit_event(
      p_action_type => 'platform_monthly_usage_job_failure',
      p_system_actor_label => 'system:platform_monthly_usage_job',
      p_metadata => jsonb_build_object('error', sqlerrm)
    );
  end;
end;
$$;

-- cron and direct postgres only, as before (create or replace keeps the ACL; restated for the guardrail).
revoke all on function private.refresh_platform_monthly_usage() from public, anon, authenticated, service_role;

drop function public.platform_monthly_usage();

create function public.platform_monthly_usage()
returns table (
  month date,
  in_progress boolean,
  weekly_training_members numeric,
  active_gyms numeric,
  visits_per_active_member numeric,
  members_added bigint,
  staff_added bigint,
  member_retention numeric,
  gym_retention numeric,
  computed_at timestamptz,
  subscription_payments jsonb,
  money_recorded jsonb,
  refunds jsonb,
  active_cities bigint,
  gyms_without_city bigint,
  median_days_to_first_visit integer,
  gyms_without_visit bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not coalesce(private.is_super_admin(), false) then
    raise exception 'permission denied';
  end if;

  return query
  select s.month, s.in_progress, s.weekly_training_members, s.active_gyms, s.visits_per_active_member, s.members_added,
         s.staff_added, s.member_retention, s.gym_retention, s.computed_at, s.subscription_payments, s.money_recorded,
         s.refunds, s.active_cities, s.gyms_without_city, s.median_days_to_first_visit, s.gyms_without_visit
  from private.platform_monthly_usage_snapshot s
  order by s.month;
end;
$$;

revoke all on function public.platform_monthly_usage() from public, anon;
grant execute on function public.platform_monthly_usage() to authenticated, service_role;

drop function public.platform_metrics();

create function public.platform_metrics()
returns table (
  total_gyms bigint,
  total_members bigint,
  total_payments_processed jsonb,
  active_gyms bigint,
  suspended_gyms bigint,
  deactivated_gyms bigint,
  total_staff bigint,
  excluded_gyms bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not coalesce(private.is_super_admin(), false) then
    raise exception 'permission denied';
  end if;

  return query
  with counted as (
    select g.id, g.status from gyms g where not g.excluded_from_metrics
  ),
  people as (
    -- Deactivated rows are in neither figure; support is in neither role set.
    select m.role from members m join counted c on c.id = m.gym_id
    where m.deactivated_at is null
  ),
  money as (
    -- 'verified' is the only payment_status meaning confirmed/reconciled
    -- money; voided_at marks a record kept for audit that never counted.
    select pay.currency, sum(pay.amount) as total
    from payments pay join counted c on c.id = pay.gym_id
    where pay.status = 'verified' and pay.voided_at is null
    group by pay.currency
  )
  select
    (select count(*) from counted)::bigint,
    (select count(*) from people p where p.role = 'member')::bigint,
    -- NULL when there is no money at all: no currency to name.
    (select jsonb_object_agg(x.currency, x.total) from money x),
    (select count(*) from counted c where c.status = 'active')::bigint,
    (select count(*) from counted c where c.status = 'suspended')::bigint,
    (select count(*) from counted c where c.status = 'deactivated')::bigint,
    (select count(*) from people p where p.role = any (private.staff_roles()))::bigint,
    (select count(*) from gyms g where g.excluded_from_metrics)::bigint;
end;
$$;

revoke all on function public.platform_metrics() from public, anon;
grant execute on function public.platform_metrics() to authenticated, service_role;

select private.refresh_platform_monthly_usage();
