-- ============================================================================
-- 0203: members who stopped coming (Epic 40, Story 40.2). Two lists on the owner dashboard's Insights page.
--
--   gym_absent_members(limit, offset)   the caller's gym: paid members who no longer come.
--   gym_absent_guests(limit, offset)    the caller's gym: pay-per-session members who stopped coming.
--
-- Same door as 0202: private.insights_gym_id() (Manager, Supervisor, Owner of an active gym; no GymOS Support).
-- "Today" is the gym's local date; a visit is an attendance_counted row (non-voided) on its visit_day.
--
-- THE RULE, in one place (private.gym_absences). members.role = 'member' and not deactivated, only.
--   * fixed values, defined here only: 14 days absent, 2 visits, a 90-day window (today and the 89 days before it).
--   * a membership is live when start_date <= today <= expiry_date. A monthly or coach-inclusive one is still held until
--     expiry_date + gyms.grace_period_days (0202's boundary): not yet lost, so listed here.
--   * no absence counts from before the gym's first counted member check-in. A gym with none lists nobody, and
--     gym_absent_members() then returns one row whose figures are all NULL, so the page can say why.
--   * member: holds a live or in-grace monthly or coach-inclusive membership, and was never seen or was last seen 14 days ago or
--     more. "Started" is the start of their unbroken run of such memberships, and must be 14 days ago or more: a next one
--     starting no more than gyms.grace_period_days after the previous expiry keeps the run. Expiry shown: the latest of
--     the run.
--   * guest: the latest membership row (created_at) is pay-per-session (0107's meaning), no live time-based membership
--     of any kind, none still in grace either, visits on at least 2 days in the window, last seen 14 days ago or more.
--   * longest absent first, by the date the absence counts from: last visit, else the start of the run or the
--     first check-in day, whichever is later.
--
-- The private *_at forms take "today" as an argument, so pgTAP proves the rule at fixed dates.
--
-- Rollback: scripts/rollback-0203-gym-members-who-stopped-coming.sql.
-- ============================================================================

set local lock_timeout = '5s';

create function private.gym_absences(p_gym_id uuid, p_today date)
returns table (
  guest boolean,
  member_id uuid,
  last_visit date,
  -- Where a never-seen member's absence counts from: the start of the unbroken run of memberships, or the gym's first
  -- check-in day if later. NULL for a guest.
  member_since date,
  expiry_date date
)
language sql
stable
set search_path = public
set plan_cache_mode = force_custom_plan
as $$
  with rule as (
    select 14 as absent_days, 2 as guest_visits, 90 as window_days
  ),
  people as materialized (
    select m.id
    from members m
    where m.gym_id = p_gym_id and m.role = 'member' and m.deactivated_at is null
  ),
  -- The gym's first counted member check-in; no row when it has none.
  first_checkin as materialized (
    select a.visit_day as day
    from attendance_counted a
    join members m on m.id = a.member_id and m.role = 'member'
    where a.gym_id = p_gym_id and a.visit_day <= p_today
    order by a.visit_day
    limit 1
  ),
  -- Any live time-based membership: its holder is not a guest.
  live as materialized (
    select distinct s.member_id
    from subscriptions s
    join plans p on p.id = s.plan_id and p.plan_type <> 'pay_per_session'
    where s.gym_id = p_gym_id and s.start_date <= p_today and s.expiry_date >= p_today
  ),
  -- Monthly and coach-inclusive memberships begun by today, with the latest expiry among the earlier ones.
  paid as (
    select s.id, s.member_id, s.start_date, s.expiry_date,
           max(s.expiry_date) over (
             partition by s.member_id order by s.start_date, s.expiry_date, s.id
             rows between unbounded preceding and 1 preceding
           ) as covered_until
    from subscriptions s
    join plans p on p.id = s.plan_id and p.plan_type in ('monthly', 'coach_inclusive')
    where s.gym_id = p_gym_id and s.start_date <= p_today
  ),
  numbered as (
    select t.member_id, t.start_date, t.expiry_date, g.grace_period_days as grace,
           count(*) filter (where t.covered_until is null or t.start_date > t.covered_until + g.grace_period_days)
             over (partition by t.member_id order by t.start_date, t.expiry_date, t.id
                   rows between unbounded preceding and current row) as run
    from paid t
    join gyms g on g.id = p_gym_id
  ),
  -- The run still held today, live or in grace. An earlier run ended more than the grace period before the next one
  -- started, so there is at most one per member.
  runs as (
    select n.member_id,
           min(n.start_date) as since,
           max(n.expiry_date) as expiry
    from numbered n
    group by n.member_id, n.run, n.grace
    having max(n.expiry_date) + n.grace >= p_today
  ),
  latest as (
    select distinct on (s.member_id) s.member_id, s.plan_id
    from subscriptions s
    where s.gym_id = p_gym_id
    order by s.member_id, s.created_at desc, s.id desc
  )
  select false, l.member_id, v.last_visit, greatest(l.since, f.day), l.expiry
  from rule r
  cross join first_checkin f
  cross join runs l
  join people m on m.id = l.member_id
  -- One index probe per member (idx_attendance_events_member_visit_day).
  cross join lateral (
    select max(a.visit_day) as last_visit
    from attendance_counted a
    where a.member_id = l.member_id and a.visit_day <= p_today
  ) v
  where l.since <= p_today - r.absent_days
    and coalesce(v.last_visit, greatest(l.since, f.day)) <= p_today - r.absent_days
  union all
  select true, m.id, v.last_visit, null::date, null::date
  from rule r
  cross join people m
  join latest s on s.member_id = m.id
  join plans p on p.id = s.plan_id and p.plan_type = 'pay_per_session'
  cross join lateral (
    select max(a.visit_day) as last_visit, count(distinct a.visit_day) as visits
    from attendance_counted a
    where a.member_id = m.id and a.visit_day <= p_today and a.visit_day > p_today - r.window_days
  ) v
  where not exists (select 1 from live l where l.member_id = m.id)
    and not exists (select 1 from runs l where l.member_id = m.id)
    and v.visits >= r.guest_visits
    and v.last_visit <= p_today - r.absent_days;
$$;

revoke all on function private.gym_absences(uuid, date) from public, anon, authenticated, service_role;

create function private.gym_absent_members_at(p_gym_id uuid, p_today date, p_limit integer, p_offset integer)
returns table (
  member_id uuid,
  member_name text,
  phone text,
  last_visit date,
  expiry_date date,
  total_count bigint
)
language sql
stable
set search_path = public
as $$
  (
    select a.member_id, m.name, m.phone, a.last_visit, a.expiry_date, count(*) over ()
    from private.gym_absences(p_gym_id, p_today) a
    join members m on m.id = a.member_id
    where not a.guest
    order by coalesce(a.last_visit, a.member_since), m.name, a.member_id
    limit least(greatest(coalesce(p_limit, 50), 1), 200)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  union all
  -- No check-in recorded yet: the one row that says so.
  select null, null, null, null, null, null
  where not exists (
    select 1
    from attendance_counted a
    join members m on m.id = a.member_id and m.role = 'member'
    where a.gym_id = p_gym_id and a.visit_day <= p_today
  );
$$;

revoke all on function private.gym_absent_members_at(uuid, date, integer, integer)
  from public, anon, authenticated, service_role;

create function private.gym_absent_guests_at(p_gym_id uuid, p_today date, p_limit integer, p_offset integer)
returns table (
  member_id uuid,
  member_name text,
  phone text,
  last_visit date,
  total_count bigint
)
language sql
stable
set search_path = public
as $$
  select a.member_id, m.name, m.phone, a.last_visit, count(*) over ()
  from private.gym_absences(p_gym_id, p_today) a
  join members m on m.id = a.member_id
  where a.guest
  order by a.last_visit, m.name, a.member_id
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function private.gym_absent_guests_at(uuid, date, integer, integer)
  from public, anon, authenticated, service_role;

create function public.gym_absent_members(p_limit integer default 50, p_offset integer default 0)
returns table (
  member_id uuid,
  member_name text,
  phone text,
  last_visit date,
  expiry_date date,
  total_count bigint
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
  select * from private.gym_absent_members_at(v_gym_id, private.gym_today(v_gym_id), p_limit, p_offset);
end;
$$;

revoke all on function public.gym_absent_members(integer, integer) from public, anon;
grant execute on function public.gym_absent_members(integer, integer) to authenticated, service_role;

create function public.gym_absent_guests(p_limit integer default 50, p_offset integer default 0)
returns table (
  member_id uuid,
  member_name text,
  phone text,
  last_visit date,
  total_count bigint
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
  select * from private.gym_absent_guests_at(v_gym_id, private.gym_today(v_gym_id), p_limit, p_offset);
end;
$$;

revoke all on function public.gym_absent_guests(integer, integer) from public, anon;
grant execute on function public.gym_absent_guests(integer, integer) to authenticated, service_role;
