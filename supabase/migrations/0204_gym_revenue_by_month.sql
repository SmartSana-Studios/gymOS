-- ============================================================================
-- 0204: revenue against last month (Epic 40, Story 40.3). The owner dashboard's Insights page.
--
--   gym_revenue_months()   the caller's gym: the last 12 months, gym-local, oldest first, one row per month and currency.
--
-- Same door as 0202: private.insights_gym_id() (Manager, Supervisor, Owner of an active gym; no GymOS Support).
--
-- THE RULE is the Overview card's (0101, 0113), per currency:
--   * revenue: payments with status 'verified' and no voided_at, by created_at; memberships ('subscription'),
--     registration fees and sessions, by payments.purpose.
--     Payments by someone who is not a member (staff, or no member) count here.
--   * refunds: by the refund's own created_at, whatever month its payment was in.
--   * net = revenue - refunds. It equals gym_revenue_mtd() + gym_session_revenue_mtd(), the card's headline and its
--     guest-sessions line, which 0113 keeps apart.
--   * paying members: distinct members.role = 'member' with a counted payment in the month; per paying member is what
--     those members paid in the month, before refunds, over that number, NULL when it is zero.
--   * a month before the month the gym was created has NULL figures ("no data").
--   * the running month is the whole month window, as on the card. Its row also carries the previous month's net up to
--     the same day and gym-local time of day (the whole previous month when it has no such day); NULL when the gym was
--     created after that month's first day.
--   * money is never summed across currencies: the currencies are those of the 12 months' payments and refunds, 'XAF'
--     when there is none.
--
-- The private *_at form takes "now" as an argument, so pgTAP proves the rule at fixed dates.
--
-- Rollback: scripts/rollback-0204-gym-revenue-by-month.sql.
-- ============================================================================

set local lock_timeout = '5s';

create function private.gym_revenue_months_at(p_gym_id uuid, p_now timestamptz)
returns table (
  month date,
  currency text,
  in_progress boolean,
  memberships bigint,
  registration_fees bigint,
  sessions bigint,
  revenue bigint,
  refunds bigint,
  net bigint,
  paying_members bigint,
  revenue_per_paying_member numeric,
  -- The last three are NULL except on the running month's row.
  to_day date,
  previous_to_day date,
  previous_net bigint
)
language plpgsql
stable
set search_path = public
set plan_cache_mode = force_custom_plan
as $$
#variable_conflict use_column
declare
  v_tz text;
  v_created_at timestamptz;
  v_now timestamp;
  v_today date;
  v_this date;
  v_first date;
  v_record_day date;
  v_record date;
  v_previous date;
  -- Gym-local, exclusive: where the previous month is cut.
  v_previous_cut timestamp;
  v_previous_to date;
  v_from timestamptz;
  v_until timestamptz;
begin
  select coalesce(nullif(btrim(g.timezone), ''), 'UTC'), g.created_at into v_tz, v_created_at
  from gyms g where g.id = p_gym_id;

  -- A blank or invalid timezone reads as UTC (private.gym_local_date's rule), resolved once rather than per payment.
  begin
    perform p_now at time zone v_tz;
  exception when others then
    v_tz := 'UTC';
  end;

  v_now := p_now at time zone v_tz;
  v_today := v_now::date;
  v_this := date_trunc('month', v_now)::date;
  v_first := (v_this - interval '11 months')::date;
  v_previous := (v_this - interval '1 month')::date;
  v_record_day := (v_created_at at time zone v_tz)::date;
  v_record := date_trunc('month', v_record_day::timestamp)::date;
  -- A previous month without today's day number is compared whole.
  if v_today - v_this < v_this - v_previous then
    v_previous_cut := v_previous + (v_now - v_this::timestamp);
    v_previous_to := v_previous + (v_today - v_this);
  else
    v_previous_cut := v_this;
    v_previous_to := v_this - 1;
  end if;
  v_from := v_first::timestamp at time zone v_tz;
  -- Local arithmetic first, then the zone (0095).
  v_until := (v_this + interval '1 month') at time zone v_tz;

  return query
  with entries as materialized (
    select p.created_at at time zone v_tz as at, p.currency, p.purpose, p.member_id, p.amount, 0 as refunded
    from payments p
    where p.gym_id = p_gym_id and p.status = 'verified' and p.voided_at is null
      and p.created_at >= v_from and p.created_at < v_until
    union all
    select r.created_at at time zone v_tz, r.currency, null, null, 0, r.amount
    from refunds r
    where r.gym_id = p_gym_id and r.created_at >= v_from and r.created_at < v_until
  ),
  currencies as (
    select distinct e.currency from entries e
    union all
    select 'XAF' where not exists (select 1 from entries)
  ),
  figures as (
    select date_trunc('month', e.at)::date as month, e.currency,
           sum(e.amount) filter (where e.purpose = 'subscription') as memberships,
           sum(e.amount) filter (where e.purpose = 'registration_fee') as registration_fees,
           sum(e.amount) filter (where e.purpose = 'session') as sessions,
           sum(e.amount) as revenue,
           sum(e.refunded) as refunds,
           count(distinct m.id) as payers,
           sum(e.amount) filter (where m.id is not null) as member_revenue,
           sum(e.amount - e.refunded) filter (where e.at < v_previous_cut) as net_to_cut
    from entries e
    left join members m on m.id = e.member_id and m.role = 'member'
    group by 1, 2
  ),
  months as (
    select (v_this - make_interval(months => i))::date as month from generate_series(0, 11) i
  )
  select mo.month,
         c.currency,
         mo.month = v_this,
         case when mo.month >= v_record then coalesce(f.memberships, 0) end,
         case when mo.month >= v_record then coalesce(f.registration_fees, 0) end,
         case when mo.month >= v_record then coalesce(f.sessions, 0) end,
         case when mo.month >= v_record then coalesce(f.revenue, 0) end,
         case when mo.month >= v_record then coalesce(f.refunds, 0) end,
         case when mo.month >= v_record then coalesce(f.revenue - f.refunds, 0) end,
         case when mo.month >= v_record then coalesce(f.payers, 0) end,
         case when mo.month >= v_record then f.member_revenue::numeric / nullif(f.payers, 0) end,
         case when mo.month = v_this then v_today end,
         case when mo.month = v_this then v_previous_to end,
         case when mo.month = v_this and v_record_day <= v_previous then coalesce(pf.net_to_cut, 0)::bigint end
  from months mo
  cross join currencies c
  left join figures f on f.month = mo.month and f.currency = c.currency
  left join figures pf on pf.month = v_previous and pf.currency = c.currency
  order by mo.month, c.currency;
end;
$$;

revoke all on function private.gym_revenue_months_at(uuid, timestamptz) from public, anon, authenticated, service_role;

create function public.gym_revenue_months()
returns table (
  month date,
  currency text,
  in_progress boolean,
  memberships bigint,
  registration_fees bigint,
  sessions bigint,
  revenue bigint,
  refunds bigint,
  net bigint,
  paying_members bigint,
  revenue_per_paying_member numeric,
  to_day date,
  previous_to_day date,
  previous_net bigint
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
  select * from private.gym_revenue_months_at(v_gym_id, now());
end;
$$;

revoke all on function public.gym_revenue_months() from public, anon;
grant execute on function public.gym_revenue_months() to authenticated, service_role;
