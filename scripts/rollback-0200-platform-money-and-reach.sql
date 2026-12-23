-- Rollback for migration 0200 (money and reach). Drops the new stored figures (they are computed, nothing is lost) and puts
-- platform_monthly_usage(), its refresh and platform_metrics() back as 0199 and 0198 left them.
-- Roll the Super Admin app back first: the metrics page reads the new columns. Run this before the 0199 or 0198 rollback,
-- and after the 0201 one; this script refuses otherwise.
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0200-platform-money-and-reach.sql

set local lock_timeout = '5s';

do $guard$
begin
  if to_regprocedure('private.compute_platform_monthly_usage(uuid)') is not null then
    raise exception 'rollback-0200: a later migration is still applied. Run the rollbacks in this order: 0201, 0200, 0199, 0198.';
  end if;
end;
$guard$;

drop function if exists public.platform_monthly_usage();
drop function if exists public.platform_metrics();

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

drop function if exists private.compute_platform_monthly_money();
drop function if exists private.compute_platform_first_check_in();

alter table private.platform_monthly_usage_snapshot
  drop column if exists subscription_payments,
  drop column if exists money_recorded,
  drop column if exists refunds,
  drop column if exists active_cities,
  drop column if exists gyms_without_city,
  drop column if exists median_days_to_first_visit,
  drop column if exists gyms_without_visit;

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

create function public.platform_metrics()
returns table (
  total_gyms bigint,
  total_members bigint,
  total_payments_processed bigint,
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
  if not private.is_super_admin() then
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
  )
  select
    (select count(*) from counted)::bigint,
    (select count(*) from people p where p.role = 'member')::bigint,
    -- 'verified' is the only payment_status meaning confirmed/reconciled
    -- money; voided_at marks a record kept for audit that never counted.
    (select coalesce(sum(pay.amount), 0) from payments pay join counted c on c.id = pay.gym_id
      where pay.status = 'verified' and pay.voided_at is null)::bigint,
    (select count(*) from counted c where c.status = 'active')::bigint,
    (select count(*) from counted c where c.status = 'suspended')::bigint,
    (select count(*) from counted c where c.status = 'deactivated')::bigint,
    (select count(*) from people p where p.role = any (private.staff_roles()))::bigint,
    (select count(*) from gyms g where g.excluded_from_metrics)::bigint;
end;
$$;

revoke all on function public.platform_metrics() from public, anon;
grant execute on function public.platform_metrics() to authenticated, service_role;

do $verify$
begin
  if to_regprocedure('private.compute_platform_monthly_money()') is not null
     or to_regprocedure('private.compute_platform_first_check_in()') is not null then
    raise exception 'rollback-0200: functions still present';
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'private' and table_name = 'platform_monthly_usage_snapshot'
               and column_name in ('money_recorded', 'gyms_without_visit')) then
    raise exception 'rollback-0200: snapshot columns still present';
  end if;
  if (select prosrc from pg_proc where oid = 'private.refresh_platform_monthly_usage()'::regprocedure) like '%compute_platform_monthly_money%' then
    raise exception 'rollback-0200: the refresh is still the 0200 one';
  end if;
end;
$verify$;
