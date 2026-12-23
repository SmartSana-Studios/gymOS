-- Rollback for migration 0199 (monthly usage trends). Drops the stored figures (they are computed, nothing is lost), their jobs
-- and functions, and puts set_gym_excluded_from_metrics() back as 0198 left it. job_runs rows stay.
-- Roll the Super Admin app back first: the metrics page calls platform_monthly_usage().
-- Run the 0201 and 0200 rollbacks first, in that order; this script refuses otherwise.
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0199-platform-monthly-usage.sql

set local lock_timeout = '5s';

do $guard$
begin
  if to_regprocedure('private.compute_platform_monthly_money()') is not null then
    raise exception 'rollback-0199: a later migration is still applied. Run the rollbacks in this order: 0201, 0200, 0199, 0198.';
  end if;
end;
$guard$;

select cron.unschedule(jobid) from cron.job where jobname in ('platform_monthly_usage', 'platform_monthly_usage_stale');

-- The setter as 0198 left it (grants are kept by create or replace).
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
  from gyms g where g.id = p_gym_id for update;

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
end;
$$;


drop function if exists public.platform_monthly_usage();
drop function if exists private.refresh_platform_monthly_usage_if_stale();
drop function if exists private.refresh_platform_monthly_usage();
drop table if exists private.platform_monthly_usage_stale;
drop table if exists private.platform_monthly_usage_snapshot;
drop function if exists private.compute_platform_monthly_usage();

do $verify$
begin
  if to_regprocedure('public.platform_monthly_usage()') is not null
     or to_regprocedure('private.refresh_platform_monthly_usage()') is not null
     or to_regprocedure('private.compute_platform_monthly_usage()') is not null
     or to_regprocedure('private.refresh_platform_monthly_usage_if_stale()') is not null
     or to_regclass('private.platform_monthly_usage_stale') is not null
     or to_regclass('private.platform_monthly_usage_snapshot') is not null then
    raise exception 'rollback-0199: objects still present';
  end if;
  if exists (select 1 from cron.job where jobname in ('platform_monthly_usage', 'platform_monthly_usage_stale')) then
    raise exception 'rollback-0199: a cron job is still scheduled';
  end if;
  if (select prosrc from pg_proc where oid = 'public.set_gym_excluded_from_metrics(uuid, boolean)'::regprocedure) like '%platform_monthly_usage%' then
    raise exception 'rollback-0199: the setter is still the 0199 one';
  end if;
end;
$verify$;
