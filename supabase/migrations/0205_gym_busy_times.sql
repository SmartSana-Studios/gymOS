-- ============================================================================
-- 0205: busy days and hours (Epic 40, Story 40.4). The day-of-week by hour grid on the owner dashboard's Insights page.
--
--   gym_busy_times(weeks)   the caller's gym: average check-ins per weekday and hour over the last 4 or 12 weeks.
--
-- Same door as 0202: private.insights_gym_id() (Manager, Supervisor, Owner of an active gym; no GymOS Support).
--
-- THE RULE:
--   * the window is the last 4 or 12 finished weeks, Monday to Sunday, gym-local; the running week is left out. Any value
--     other than 12 reads as 4.
--   * only full weeks since the gym's first counted member check-in are divided by: the window starts no earlier than
--     the first Monday on or after that check-in's day. A gym with no check-in yet has no week.
--   * a visit is an attendance_counted row (non-voided) of a member with role = 'member'. A deactivated member's visits
--     count: they happened. Staff never count.
--   * every row has a real recorded time (0174: 'qr' is the scan time, 'staff' is when the desk recorded the entry; no
--     path takes a typed time), so both sources count.
--   * the week, weekday and hour all come from checked_in_at in the gym's current timezone (blank or invalid: UTC), not
--     from the stored visit_day, so they cannot disagree after a timezone change.
--   * average = visits of that weekday and hour / weeks in the window.
--
-- One row per weekday and hour that has a visit, each carrying the window. A window with no visit, or with no finished
-- week (weeks = 0, no dates), is one row whose isodow, hour and average are NULL.
--
-- The private *_at form takes "today" as an argument, so pgTAP proves the rule at fixed dates.
--
-- Rollback: scripts/rollback-0205-gym-busy-times.sql.
-- ============================================================================

set local lock_timeout = '5s';

create function private.gym_busy_times_at(p_gym_id uuid, p_today date, p_weeks integer)
returns table (
  weeks integer,
  from_day date,
  to_day date,
  -- 1 is Monday, 7 is Sunday.
  isodow integer,
  hour integer,
  average numeric
)
language plpgsql
stable
set search_path = public
set plan_cache_mode = force_custom_plan
as $$
#variable_conflict use_column
declare
  v_asked integer := case when p_weeks = 12 then 12 else 4 end;
  v_tz text;
  v_first_at timestamptz;
  -- The Monday of the running week: the window ends the day before.
  v_until date := date_trunc('week', p_today::timestamp)::date;
  v_from date;
  v_weeks integer;
begin
  select coalesce(nullif(btrim(g.timezone), ''), 'UTC') into v_tz
  from gyms g where g.id = p_gym_id;

  -- A blank or invalid timezone reads as UTC (private.gym_local_date's rule), resolved once rather than per visit.
  begin
    perform now() at time zone v_tz;
  exception when others then
    v_tz := 'UTC';
  end;

  select a.checked_in_at into v_first_at
  from attendance_counted a
  join members m on m.id = a.member_id and m.role = 'member'
  where a.gym_id = p_gym_id
  order by a.checked_in_at
  limit 1;

  -- Six days on, then back to Monday: the first Monday on or after the first check-in's local day.
  v_from := greatest(
    v_until - 7 * v_asked,
    date_trunc('week', ((v_first_at at time zone v_tz)::date + 6)::timestamp)::date
  );
  -- greatest() skips a NULL: without this a gym with no check-in would get the whole window.
  v_weeks := case when v_first_at is null then 0 else greatest((v_until - v_from) / 7, 0) end;

  return query
  with win as (
    select v_weeks as weeks,
           case when v_weeks > 0 then v_from end as from_day,
           case when v_weeks > 0 then v_until - 1 end as to_day
  ),
  cells as (
    select extract(isodow from a.checked_in_at at time zone v_tz)::integer as isodow,
           extract(hour from a.checked_in_at at time zone v_tz)::integer as hour,
           count(*) as visits
    from attendance_counted a
    join members m on m.id = a.member_id and m.role = 'member'
    where a.gym_id = p_gym_id
      and a.checked_in_at >= v_from::timestamp at time zone v_tz
      and a.checked_in_at < v_until::timestamp at time zone v_tz
    group by 1, 2
  )
  select w.weeks, w.from_day, w.to_day, c.isodow, c.hour, c.visits::numeric / w.weeks
  from win w
  left join cells c on w.weeks > 0
  order by c.isodow, c.hour;
end;
$$;

revoke all on function private.gym_busy_times_at(uuid, date, integer) from public, anon, authenticated, service_role;

create function public.gym_busy_times(p_weeks integer default 4)
returns table (
  weeks integer,
  from_day date,
  to_day date,
  isodow integer,
  hour integer,
  average numeric
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_gym_id uuid := private.insights_gym_id();
begin
  return query
  select * from private.gym_busy_times_at(v_gym_id, private.gym_today(v_gym_id), p_weeks);
end;
$$;

revoke all on function public.gym_busy_times(integer) from public, anon;
grant execute on function public.gym_busy_times(integer) to authenticated, service_role;
