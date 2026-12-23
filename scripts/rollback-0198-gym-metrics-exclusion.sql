-- Rollback for migration 0198 (leaving gyms out of platform metrics).
-- DESTRUCTIVE: drops gyms.excluded_from_metrics and with it which gyms were left out. Audit rows of type
-- gym_metrics_exclusion_changed stay. Roll the Super Admin app back first: the metrics and gym detail pages read the new
-- columns and function.
-- Run the 0201, 0200 and 0199 rollbacks first, in that order; this script refuses otherwise.
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0198-gym-metrics-exclusion.sql

set local lock_timeout = '5s';

do $guard$
begin
  if to_regclass('private.platform_monthly_usage_snapshot') is not null then
    raise exception 'rollback-0198: a later migration is still applied. Run the rollbacks in this order: 0201, 0200, 0199, 0198.';
  end if;
end;
$guard$;

drop function if exists public.set_gym_excluded_from_metrics(uuid, boolean);
drop function if exists public.platform_metrics();

-- platform_metrics() as 0136 left it.
CREATE OR REPLACE FUNCTION public.platform_metrics()
 RETURNS TABLE(total_gyms bigint, total_members bigint, total_payments_processed bigint, active_gyms bigint, suspended_gyms bigint, deactivated_gyms bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not private.is_super_admin() then
    raise exception 'permission denied';
  end if;

  return query
  select
    (select count(*) from gyms)::bigint,
    (select count(*) from members where role <> 'support')::bigint,
    -- 'verified' is the only payment_status meaning confirmed/reconciled
    -- money; voided_at marks a record kept for audit that never counted.
    (select coalesce(sum(amount), 0) from payments where status = 'verified' and voided_at is null)::bigint,
    (select count(*) from gyms where status = 'active')::bigint,
    (select count(*) from gyms where status = 'suspended')::bigint,
    (select count(*) from gyms where status = 'deactivated')::bigint;
end;
$function$
;

revoke all on function public.platform_metrics() from public, anon;
grant execute on function public.platform_metrics() to authenticated, service_role;

drop trigger if exists pin_gym_metrics_exclusion on public.gyms;
drop function if exists private.pin_gym_metrics_exclusion();

alter table public.gyms drop column if exists excluded_from_metrics;

do $verify$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'gyms' and column_name = 'excluded_from_metrics'
  ) then
    raise exception 'rollback-0198: gyms.excluded_from_metrics still present';
  end if;
  if exists (
    select 1 from pg_proc
    where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
      and proname in ('set_gym_excluded_from_metrics', 'pin_gym_metrics_exclusion')
  ) then
    raise exception 'rollback-0198: functions still present';
  end if;
end;
$verify$;
