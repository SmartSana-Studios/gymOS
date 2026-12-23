-- ============================================================================
-- 0199: monthly usage trends (Epic 39, Story 39.2).
--
--   private.compute_platform_monthly_usage()   the computing query: 12 rows, one
--                             per month ending with the current one, oldest
--                             first. NULL means "no data", never zero.
--   private.platform_monthly_usage_snapshot    those 12 rows as last computed.
--                             RLS on, no policy, no client privilege.
--   private.refresh_platform_monthly_usage()   recomputes the snapshot and
--                             records the run in job_runs. Run by this
--                             migration, hourly by pg_cron, and within a
--                             minute of a gym being left out or counted:
--                             set_gym_excluded_from_metrics() only adds a row
--                             to private.platform_monthly_usage_stale, and a
--                             job every minute refreshes when there is one.
--                             The request never computes or waits.
--   platform_monthly_usage()  Super Admin only: reads the snapshot and says
--                             when it was computed. Aggregates only.
--
-- The figures are stored because computing them takes seconds on the test set
-- (50 gyms, 20,000 members, 12 months) and the page has to load within 2 s.
--
-- "Today", the current month and "finished week" are judged on the date in
-- Africa/Douala. A visit is a non-voided attendance row of a 'member' on its
-- stored visit_day. A week is Monday to Sunday, belongs to the month of its
-- Monday, and counts once it has ended. Members and staff added use created_at
-- as a gym-local date and keep rows deactivated since. Left-out gyms count
-- nowhere; support is in neither role set.
--
--   * before the first counted gym's month: every figure NULL.
--   * a month with no visit: visits per member and both retentions NULL.
--   * a month whose finished weeks hold no visit: both weekly averages NULL.
--   * current month, or no visit the month before: retentions NULL.
--
-- COMPUTING. No new index: each member's days are read off
-- idx_attendance_events_member_visit_day and reduced to one row per fixed
-- 4-week block (Monday aligned), the days visited as bits. Weeks, months and
-- retention are all read off those bits, so the attendance rows are walked
-- once. jit is off: compiling costs more than it saves here.
--
-- Rollback: scripts/rollback-0199-platform-monthly-usage.sql.
-- ============================================================================

set local lock_timeout = '5s';

create function private.compute_platform_monthly_usage()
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
    select g.id, g.created_at from gyms g where not g.excluded_from_metrics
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

revoke all on function private.compute_platform_monthly_usage() from public, anon, authenticated, service_role;

create table private.platform_monthly_usage_snapshot (
  month date primary key,
  in_progress boolean not null,
  weekly_training_members numeric,
  active_gyms numeric,
  visits_per_active_member numeric,
  members_added bigint,
  staff_added bigint,
  member_retention numeric,
  gym_retention numeric,
  computed_at timestamptz not null default now()
);

alter table private.platform_monthly_usage_snapshot enable row level security;
revoke all on private.platform_monthly_usage_snapshot from public, anon, authenticated, service_role;

-- One row per change not yet in the snapshot. Insert only, so marking never waits for a running refresh.
create table private.platform_monthly_usage_stale (
  id bigint generated always as identity primary key,
  marked_at timestamptz not null default now()
);

alter table private.platform_monthly_usage_stale enable row level security;
revoke all on private.platform_monthly_usage_stale from public, anon, authenticated, service_role;

create function private.refresh_platform_monthly_usage()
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
       member_retention, gym_retention)
    select * from private.compute_platform_monthly_usage();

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

-- cron and direct postgres only.
revoke all on function private.refresh_platform_monthly_usage() from public, anon, authenticated, service_role;

create function private.refresh_platform_monthly_usage_if_stale()
returns void
language plpgsql
set search_path = public
as $$
begin
  if exists (select 1 from private.platform_monthly_usage_stale) then
    perform private.refresh_platform_monthly_usage();
  end if;
end;
$$;

revoke all on function private.refresh_platform_monthly_usage_if_stale() from public, anon, authenticated, service_role;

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
  computed_at timestamptz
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
         s.staff_added, s.member_retention, s.gym_retention, s.computed_at
  from private.platform_monthly_usage_snapshot s
  order by s.month;
end;
$$;

revoke all on function public.platform_monthly_usage() from public, anon;
grant execute on function public.platform_monthly_usage() to authenticated, service_role;

-- 0198's setter, plus the stale mark when the value changes, and a row lock that lets check-ins (foreign key inserts) through.
create or replace function set_gym_excluded_from_metrics(p_gym_id uuid, p_excluded boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old boolean;
begin
  if not coalesce(private.is_super_admin(), false) then
    raise exception 'permission denied';
  end if;

  if p_excluded is null then
    raise exception 'set_gym_excluded_from_metrics: invalid_value';
  end if;

  select g.excluded_from_metrics into v_old
  from gyms g where g.id = p_gym_id for no key update;

  if not found then
    raise exception 'set_gym_excluded_from_metrics: gym not found';
  end if;

  if v_old = p_excluded then
    return;
  end if;

  perform set_config('app.gym_metrics_exclusion_update_bypass', 'true', true);

  update gyms set excluded_from_metrics = p_excluded where id = p_gym_id;

  perform set_config('app.gym_metrics_exclusion_update_bypass', 'false', true);

  perform log_audit_event(
    p_action_type => 'gym_metrics_exclusion_changed',
    p_gym_id => p_gym_id,
    p_target_entity_id => p_gym_id::text,
    p_target_entity_type => 'gym',
    p_metadata => jsonb_build_object('old_excluded', v_old, 'new_excluded', p_excluded)
  );

  -- The stored monthly figures are now out of date; the minute job recomputes them.
  insert into private.platform_monthly_usage_stale default values;
end;
$$;


revoke execute on function set_gym_excluded_from_metrics(uuid, boolean) from public, anon;
grant execute on function set_gym_excluded_from_metrics(uuid, boolean) to authenticated;

-- cron.schedule() upserts by name: safe across supabase db reset.
select cron.schedule(
  'platform_monthly_usage',
  '20 * * * *',
  $$ select private.refresh_platform_monthly_usage(); $$
);

select cron.schedule(
  'platform_monthly_usage_stale',
  '* * * * *',
  $$ select private.refresh_platform_monthly_usage_if_stale(); $$
);

select private.refresh_platform_monthly_usage();
