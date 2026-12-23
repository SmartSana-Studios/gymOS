-- ============================================================================
-- 0201: one gym's trends (Epic 39, Story 39.4).
--
--   private.compute_platform_monthly_usage(gym)     the 0199 and 0200 computations,
--   private.compute_platform_monthly_money(gym)     bodies unchanged but for the
--   private.compute_platform_first_check_in(gym)    gym filter: with a gym, the counted
--                             gyms are that gym alone, left out or not; with NULL,
--                             every gym that is not left out. The zero-argument
--                             forms call them with NULL, so the platform figures and
--                             a gym's figures cannot drift.
--                             In the money computation a payment or refund asks for
--                             its gym's zone only within 14 h of a month edge, as
--                             0199 does for members added: same months, and one gym
--                             stays within 2 s.
--   private.gym_last_visit_day(gym)  latest non-voided visit of a member, any age.
--   gym_monthly_trends(gym)   Super Admin only, computed live: 12 months of one gym,
--                             plus days to its first check-in and its last visit.
--                             No rows for a gym that does not exist.
--   gym_last_visits(gyms)     Super Admin only: the last visit date for the gym list.
--
-- Aggregates and dates only: no member id or name leaves the database.
--
-- Rollback: scripts/rollback-0201-one-gym-trends.sql.
-- ============================================================================

set local lock_timeout = '5s';

create function private.compute_platform_monthly_usage(p_gym_id uuid)
returns table (
  month date,
  in_progress boolean,
  weekly_training_members numeric,
  active_gyms numeric,
  visits_per_active_member numeric,
  members_added bigint,
  staff_added bigint,
  member_retention numeric,
  gym_retention numeric
)
language plpgsql
stable
set search_path = public
set plan_cache_mode = force_custom_plan
set work_mem = '64MB'
set jit = off
as $$
declare
  v_today date := (now() at time zone 'Africa/Douala')::date;
  v_current date := date_trunc('month', v_today::timestamp)::date;
  v_first date := (v_current - interval '11 months')::date;
  -- One month more, for the oldest month's retention.
  v_before date := (v_current - interval '12 months')::date;
  -- Day 0 of the 4-week blocks: a Monday, so a block is four whole weeks.
  v_origin date := date_trunc('week', (v_current - interval '12 months'))::date;
begin
  return query
  with counted as (
    select g.id, g.created_at from gyms g where (p_gym_id is null and not g.excluded_from_metrics) or g.id = p_gym_id
  ),
  started as (
    select date_trunc('month', min(private.gym_local_date(c.id, c.created_at))::timestamp)::date as mo from counted c
  ),
  -- mi 0 is the month before the first one shown, mi 12 the current month.
  months as (
    select i as mi, (v_before + make_interval(months => i))::date as mo from generate_series(0, 12) i
  ),
  -- A block touches at most two months: which of its bits fall in the first one and in the next.
  day_months as (
    select (d - v_origin) / 28 as blk, (d - v_origin) % 28 as bit, mo.mi
    from months mo
    cross join lateral (
      select g::date as d from generate_series(mo.mo::timestamp, mo.mo::timestamp + interval '1 month - 1 day', interval '1 day') g
    ) x
  ),
  spans as (
    select f.blk, f.mi,
           coalesce(bit_or(1 << d.bit) filter (where d.mi = f.mi), 0) as here,
           coalesce(bit_or(1 << d.bit) filter (where d.mi = f.mi + 1), 0) as after
    from (select d.blk, min(d.mi) as mi from day_months d group by d.blk) f
    join day_months d on d.blk = f.blk
    group by f.blk, f.mi
  ),
  -- One row per counted member and block with a visit.
  blocks as materialized (
    select p.gym_id, p.id as member_id, v.blk, v.days
    from members p
    join counted c on c.id = p.gym_id
    cross join lateral (
      select (a.visit_day - v_origin) / 28 as blk, bit_or(1 << ((a.visit_day - v_origin) % 28)) as days
      from attendance_counted a
      where a.member_id = p.id and a.visit_day >= v_before
      group by 1
    ) v
    where p.role = 'member'
  ),
  block_weeks as (
    select b.blk, b.gym_id,
           count(*) filter (where b.days & 127 <> 0) as w0,
           count(*) filter (where b.days & (127 << 7) <> 0) as w1,
           count(*) filter (where b.days & (127 << 14) <> 0) as w2,
           count(*) filter (where b.days & (127 << 21) <> 0) as w3
    from blocks b
    group by 1, 2
  ),
  by_week as (
    select v_origin + b.blk * 28 + w.i * 7 as wk, sum(w.members) as members, count(*) as gyms
    from block_weeks b
    cross join lateral (values (0, b.w0), (1, b.w1), (2, b.w2), (3, b.w3)) w(i, members)
    where w.members > 0
    group by 1
  ),
  -- Finished weeks whose Monday is in one of the 12 months.
  weeks as (
    select d::date as wk, date_trunc('month', d)::date as mo
    from generate_series(date_trunc('week', (v_first + 6)::timestamp), (v_today - 7)::timestamp, interval '7 days') d
  ),
  weekly as (
    select w.mo,
           avg(coalesce(b.members, 0)) as members,
           avg(coalesce(b.gyms, 0)) as gyms,
           sum(coalesce(b.members, 0)) as total
    from weeks w left join by_week b on b.wk = w.wk
    group by w.mo
  ),
  block_days as (
    select b.blk, sum(bit_count((b.days & s.here)::bit(28))) as here, sum(bit_count((b.days & s.after)::bit(28))) as after
    from blocks b join spans s on s.blk = b.blk
    group by b.blk
  ),
  month_days as (
    select x.mi, sum(x.days) as days
    from block_days b
    join spans s on s.blk = b.blk
    cross join lateral (values (s.mi, b.here), (s.mi + 1, b.after)) x(mi, days)
    group by x.mi
  ),
  -- The months each member and each gym had a visit in, as bits: kept = bits i-1 and i over bit i-1.
  member_bits as materialized (
    select b.gym_id,
           bit_or((case when b.days & s.here <> 0 then 1 << s.mi else 0 end)
                | (case when b.days & s.after <> 0 then 1 << (s.mi + 1) else 0 end)) as bits
    from blocks b join spans s on s.blk = b.blk
    group by b.gym_id, b.member_id
  ),
  gym_bits as (
    select bit_or(m.bits) as bits from member_bits m group by m.gym_id
  ),
  member_kept as (
    select i as mi,
           count(*) filter (where b.bits & (1 << i) <> 0) as visitors,
           count(*) filter (where b.bits & (3 << (i - 1)) = (3 << (i - 1)))::numeric
             / nullif(count(*) filter (where b.bits & (1 << (i - 1)) <> 0), 0) as share
    from member_bits b cross join generate_series(1, 12) i
    group by i
  ),
  gym_kept as (
    select i as mi,
           count(*) filter (where b.bits & (3 << (i - 1)) = (3 << (i - 1)))::numeric
             / nullif(count(*) filter (where b.bits & (1 << (i - 1)) <> 0), 0) as share
    from gym_bits b cross join generate_series(1, 12) i
    group by i
  ),
  added as (
    -- No zone is further than 14 h from UTC, so only a row that close to a month's edge needs the gym's own zone.
    select case
             when date_trunc('month', (p.created_at at time zone 'UTC') - interval '14 hours')
                = date_trunc('month', (p.created_at at time zone 'UTC') + interval '14 hours')
             then date_trunc('month', p.created_at at time zone 'UTC')::date
             else date_trunc('month', private.gym_local_date(p.gym_id, p.created_at)::timestamp)::date
           end as mo,
           count(*) filter (where p.role = 'member') as members,
           count(*) filter (where p.role = any (private.staff_roles())) as staff
    from members p
    join counted c on c.id = p.gym_id
    where p.created_at >= v_before
    group by 1
  )
  select
    m.mo,
    m.mo = v_current,
    case when m.mo >= s.mo and w.total > 0 then w.members end,
    case when m.mo >= s.mo and w.total > 0 then w.gyms end,
    case when m.mo >= s.mo then md.days::numeric / nullif(mk.visitors, 0) end,
    case when m.mo >= s.mo then coalesce(a.members, 0) end,
    case when m.mo >= s.mo then coalesce(a.staff, 0) end,
    case when m.mo >= s.mo and m.mo < v_current and mk.visitors > 0 then mk.share end,
    case when m.mo >= s.mo and m.mo < v_current and mk.visitors > 0 then gk.share end
  from months m
  cross join started s
  left join weekly w on w.mo = m.mo
  left join month_days md on md.mi = m.mi
  left join member_kept mk on mk.mi = m.mi
  left join gym_kept gk on gk.mi = m.mi
  left join added a on a.mo = m.mo
  where m.mi > 0
  order by m.mo;
end;
$$;

revoke all on function private.compute_platform_monthly_usage(uuid) from public, anon, authenticated, service_role;

create function private.compute_platform_monthly_money(p_gym_id uuid)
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
set plan_cache_mode = force_custom_plan
set jit = off
as $$
declare
  v_current date := date_trunc('month', now() at time zone 'Africa/Douala')::date;
begin
  return query
  with counted as (
    select g.id, g.city_id, g.created_at from gyms g where (p_gym_id is null and not g.excluded_from_metrics) or g.id = p_gym_id
  ),
  started as (
    select date_trunc('month', min(private.gym_local_date(c.id, c.created_at))::timestamp)::date as mo from counted c
  ),
  months as (
    select (v_current - make_interval(months => i))::date as mo from generate_series(0, 11) i
  ),
  subs as (
    select case
             when date_trunc('month', (b.created_at at time zone 'UTC') - interval '14 hours')
                = date_trunc('month', (b.created_at at time zone 'UTC') + interval '14 hours')
             then date_trunc('month', b.created_at at time zone 'UTC')::date
             else date_trunc('month', private.gym_local_date(c.id, b.created_at)::timestamp)::date
           end as mo, b.currency, sum(b.amount) as amount
    from saas_billing_payments b join counted c on c.id = b.gym_id
    where b.status = 'verified'
    group by 1, 2
  ),
  recorded as (
    select case
             when date_trunc('month', (p.created_at at time zone 'UTC') - interval '14 hours')
                = date_trunc('month', (p.created_at at time zone 'UTC') + interval '14 hours')
             then date_trunc('month', p.created_at at time zone 'UTC')::date
             else date_trunc('month', private.gym_local_date(c.id, p.created_at)::timestamp)::date
           end as mo, p.currency,
           coalesce(sum(p.amount) filter (where p.method = 'cash'), 0) as cash,
           coalesce(sum(p.amount) filter (where p.method not in ('cash', 'bank_transfer')), 0) as mobile_money,
           coalesce(sum(p.amount) filter (where p.method = 'bank_transfer'), 0) as bank_transfer
    from payments p join counted c on c.id = p.gym_id
    where p.status = 'verified' and p.voided_at is null
    group by 1, 2
  ),
  returned as (
    select case
             when date_trunc('month', (r.created_at at time zone 'UTC') - interval '14 hours')
                = date_trunc('month', (r.created_at at time zone 'UTC') + interval '14 hours')
             then date_trunc('month', r.created_at at time zone 'UTC')::date
             else date_trunc('month', private.gym_local_date(c.id, r.created_at)::timestamp)::date
           end as mo, r.currency, sum(r.amount) as amount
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

revoke all on function private.compute_platform_monthly_money(uuid) from public, anon, authenticated, service_role;

create function private.compute_platform_first_check_in(p_gym_id uuid)
returns table (median_days_to_first_visit integer, gyms_without_visit bigint)
language sql
stable
set search_path = public
set plan_cache_mode = force_custom_plan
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
    where (p_gym_id is null and not g.excluded_from_metrics) or g.id = p_gym_id
  )
  -- The filter matters: greatest() skips a NULL and would count a gym with no visit as 0 days.
  -- numeric before round(): round() of a double sends 6.5 to 6.
  select round((percentile_cont(0.5) within group (order by greatest(first_visit - created_on, 0))
                  filter (where first_visit is not null))::numeric)::integer,
         count(*) filter (where first_visit is null)
  from firsts;
$$;

revoke all on function private.compute_platform_first_check_in(uuid) from public, anon, authenticated, service_role;

create or replace function private.compute_platform_monthly_usage()
returns table (
  month date,
  in_progress boolean,
  weekly_training_members numeric,
  active_gyms numeric,
  visits_per_active_member numeric,
  members_added bigint,
  staff_added bigint,
  member_retention numeric,
  gym_retention numeric
)
language sql
stable
set search_path = public
as $$
  select * from private.compute_platform_monthly_usage(null::uuid);
$$;

revoke all on function private.compute_platform_monthly_usage() from public, anon, authenticated, service_role;

create or replace function private.compute_platform_monthly_money()
returns table (
  month date,
  subscription_payments jsonb,
  money_recorded jsonb,
  refunds jsonb,
  active_cities bigint,
  gyms_without_city bigint
)
language sql
stable
set search_path = public
as $$
  select * from private.compute_platform_monthly_money(null::uuid);
$$;

revoke all on function private.compute_platform_monthly_money() from public, anon, authenticated, service_role;

create or replace function private.compute_platform_first_check_in()
returns table (median_days_to_first_visit integer, gyms_without_visit bigint)
language sql
stable
set search_path = public
as $$
  select * from private.compute_platform_first_check_in(null::uuid);
$$;

revoke all on function private.compute_platform_first_check_in() from public, anon, authenticated, service_role;

create function private.gym_last_visit_day(p_gym_id uuid)
returns date
language sql
stable
set search_path = public
as $$
  select max(f.day)
  from members p
  cross join lateral (select max(a.visit_day) as day from attendance_counted a where a.member_id = p.id) f
  where p.gym_id = p_gym_id and p.role = 'member';
$$;

revoke all on function private.gym_last_visit_day(uuid) from public, anon, authenticated, service_role;

create function public.gym_monthly_trends(p_gym_id uuid)
returns table (
  month date,
  in_progress boolean,
  weekly_training_members numeric,
  visits_per_active_member numeric,
  members_added bigint,
  staff_added bigint,
  member_retention numeric,
  subscription_payments jsonb,
  money_recorded jsonb,
  refunds jsonb,
  days_to_first_visit integer,
  last_visit_day date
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

  -- Also the NULL case, which the computations would read as "the whole platform".
  if not exists (select 1 from gyms g where g.id = p_gym_id) then
    return;
  end if;

  return query
  select u.month, u.in_progress, u.weekly_training_members, u.visits_per_active_member, u.members_added, u.staff_added,
         u.member_retention, m.subscription_payments, m.money_recorded, m.refunds, f.median_days_to_first_visit, l.day
  from private.compute_platform_monthly_usage(p_gym_id) u
  join private.compute_platform_monthly_money(p_gym_id) m on m.month = u.month
  cross join private.compute_platform_first_check_in(p_gym_id) f
  cross join (select private.gym_last_visit_day(p_gym_id) as day) l
  order by u.month;
end;
$$;

revoke all on function public.gym_monthly_trends(uuid) from public, anon;
grant execute on function public.gym_monthly_trends(uuid) to authenticated, service_role;

create function public.gym_last_visits(p_gym_ids uuid[])
returns table (gym_id uuid, last_visit_day date)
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
  select g.id, private.gym_last_visit_day(g.id) from gyms g where g.id = any (p_gym_ids);
end;
$$;

revoke all on function public.gym_last_visits(uuid[]) from public, anon;
grant execute on function public.gym_last_visits(uuid[]) to authenticated, service_role;
