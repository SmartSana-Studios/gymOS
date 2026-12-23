-- ============================================================================
-- 0202: renewals and lost members (Epic 40, Story 40.1). The owner dashboard's Insights page.
--
--   gym_renewal_months()                     the caller's gym: the last 12 months, gym-local, oldest first.
--   gym_lost_members(month, limit, offset)   the members lost in one month; NULL month is the latest month with one.
--                                            came_back: they have since taken a later time-based membership.
--
-- Both take the gym from private.gym_id() and admit Manager, Supervisor and Owner only (the gym-health cards' set),
-- through private.insights_gym_id(). GymOS Support is not admitted: it has no gym-health figures either.
-- SECURITY DEFINER, so the role, gym and suspension checks are here and not in RLS.
--
-- THE RULE, in one place (private.gym_membership_expiries):
--   * time-based memberships only (plans.plan_type <> 'pay_per_session'), members.role = 'member' only. A deactivated
--     member counts.
--   * a month's population: members whose membership expiry_date is in that month AND before today (gym-local). A
--     member counts once per month, on the latest such expiry. A hold or a loyalty reward moves expiry_date on the
--     same row, so it counts in the month of its current expiry. A plan correction edits the row and renews nothing.
--   * renewed: the member has a time-based row at this gym expiring later than that date and starting no later than
--     that date plus gyms.grace_period_days (today's value of the setting).
--   * lost: not renewed, once expiry + grace is before today (the lifecycle job's 'expired' boundary).
--   * a month is provisional while it is running or while any of its expiries is still in grace.
--   * a month with no population, or before the month the gym was created, has NULL figures ("no data").
--
-- The private *_at forms take "today" as an argument, so pgTAP proves the rule at fixed dates.
--
-- Rollback: scripts/rollback-0202-gym-renewals-and-lost-members.sql.
-- ============================================================================

set local lock_timeout = '5s';

create function private.gym_membership_expiries(p_gym_id uuid, p_today date)
returns table (
  month date,
  member_id uuid,
  plan_id uuid,
  expiry_date date,
  renewed boolean,
  grace_ended boolean
)
language sql
stable
set search_path = public
set plan_cache_mode = force_custom_plan
as $$
  -- Materialized: inlined, private.gym_local_date would run once per membership (13 s at 48,000 rows).
  with gym as materialized (
    select g.grace_period_days as grace,
           -- The 12 months shown, cut at the month of the gym's first record.
           greatest(
             (date_trunc('month', p_today::timestamp) - interval '11 months')::date,
             date_trunc('month', private.gym_local_date(g.id, g.created_at)::timestamp)::date
           ) as from_day
    from gyms g
    where g.id = p_gym_id
  ),
  timed as materialized (
    select s.id, s.member_id, s.plan_id, s.start_date, s.expiry_date, s.created_at
    from subscriptions s
    join plans p on p.id = s.plan_id and p.plan_type <> 'pay_per_session'
    join members m on m.id = s.member_id and m.role = 'member'
    where s.gym_id = p_gym_id and s.expiry_date is not null
  ),
  expired as (
    select distinct on (t.member_id, date_trunc('month', t.expiry_date::timestamp))
           date_trunc('month', t.expiry_date::timestamp)::date as month, t.member_id, t.plan_id, t.expiry_date, g.grace
    from timed t
    cross join gym g
    where t.expiry_date >= g.from_day and t.expiry_date < p_today
    order by t.member_id, date_trunc('month', t.expiry_date::timestamp), t.expiry_date desc, t.created_at desc, t.id desc
  )
  -- A join, not EXISTS in the select list: that would rescan every membership once per expiry.
  select e.month, e.member_id, e.plan_id, e.expiry_date,
         count(n.id) > 0,
         e.expiry_date + e.grace < p_today
  from expired e
  left join timed n
    on n.member_id = e.member_id
   and n.expiry_date > e.expiry_date
   and n.start_date <= e.expiry_date + e.grace
  group by e.month, e.member_id, e.plan_id, e.expiry_date, e.grace;
$$;

revoke all on function private.gym_membership_expiries(uuid, date) from public, anon, authenticated, service_role;

create function private.gym_renewal_months_at(p_gym_id uuid, p_today date)
returns table (
  month date,
  in_progress boolean,
  provisional boolean,
  expired_members bigint,
  renewed_members bigint,
  lost_members bigint,
  renewal_rate numeric
)
language sql
stable
set search_path = public
as $$
  with months as (
    select (date_trunc('month', p_today::timestamp) - make_interval(months => i))::date as month
    from generate_series(0, 11) i
  ),
  figures as (
    select e.month,
           count(*) as expired,
           count(*) filter (where e.renewed) as renewed,
           count(*) filter (where not e.renewed and e.grace_ended) as lost,
           bool_or(not e.grace_ended) as in_grace
    from private.gym_membership_expiries(p_gym_id, p_today) e
    group by e.month
  )
  select m.month,
         m.month = date_trunc('month', p_today::timestamp)::date,
         m.month = date_trunc('month', p_today::timestamp)::date or coalesce(f.in_grace, false),
         f.expired,
         f.renewed,
         f.lost,
         f.renewed::numeric / f.expired
  from months m
  left join figures f on f.month = m.month
  order by m.month;
$$;

revoke all on function private.gym_renewal_months_at(uuid, date) from public, anon, authenticated, service_role;

create function private.gym_lost_members_at(p_gym_id uuid, p_today date, p_month date, p_limit integer, p_offset integer)
returns table (
  month date,
  member_id uuid,
  member_name text,
  phone text,
  plan_name text,
  expiry_date date,
  came_back boolean,
  total_count bigint
)
language sql
stable
set search_path = public
as $$
  with lost as materialized (
    select e.month, e.member_id, e.plan_id, e.expiry_date
    from private.gym_membership_expiries(p_gym_id, p_today) e
    where not e.renewed and e.grace_ended
  ),
  chosen as (
    select coalesce(date_trunc('month', p_month::timestamp)::date, (select max(l.month) from lost l)) as month
  )
  select l.month, l.member_id, m.name, m.phone, p.name, l.expiry_date,
         -- Lost in that month all the same: any later-expiring one here started after the grace period.
         exists (
           select 1
           from subscriptions n
           join plans np on np.id = n.plan_id and np.plan_type <> 'pay_per_session'
           where n.member_id = l.member_id and n.gym_id = p_gym_id and n.expiry_date > l.expiry_date
         ),
         count(*) over ()
  from lost l
  join chosen c on c.month = l.month
  join members m on m.id = l.member_id
  join plans p on p.id = l.plan_id
  order by l.expiry_date desc, m.name, l.member_id
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
  offset greatest(coalesce(p_offset, 0), 0);
$$;

revoke all on function private.gym_lost_members_at(uuid, date, date, integer, integer)
  from public, anon, authenticated, service_role;

-- The one door: the caller's gym, or a refusal.
create function private.insights_gym_id()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if coalesce(private.current_member_role() in ('owner', 'supervisor', 'manager'), false) is not true
     or private.current_gym_status() is distinct from 'active' then
    raise exception 'insights: permission denied' using errcode = '42501';
  end if;

  return private.gym_id();
end;
$$;

revoke all on function private.insights_gym_id() from public, anon, authenticated, service_role;

create function public.gym_renewal_months()
returns table (
  month date,
  in_progress boolean,
  provisional boolean,
  expired_members bigint,
  renewed_members bigint,
  lost_members bigint,
  renewal_rate numeric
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
  select * from private.gym_renewal_months_at(v_gym_id, private.gym_today(v_gym_id));
end;
$$;

revoke all on function public.gym_renewal_months() from public, anon;
grant execute on function public.gym_renewal_months() to authenticated, service_role;

create function public.gym_lost_members(p_month date default null, p_limit integer default 50, p_offset integer default 0)
returns table (
  month date,
  member_id uuid,
  member_name text,
  phone text,
  plan_name text,
  expiry_date date,
  came_back boolean,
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
  select * from private.gym_lost_members_at(v_gym_id, private.gym_today(v_gym_id), p_month, p_limit, p_offset);
end;
$$;

revoke all on function public.gym_lost_members(date, integer, integer) from public, anon;
grant execute on function public.gym_lost_members(date, integer, integer) to authenticated, service_role;
