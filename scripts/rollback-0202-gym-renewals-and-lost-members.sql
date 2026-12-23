-- Rollback for migration 0202 (renewals and lost members). Drops the six functions; no data is touched.
-- Run rollback-0203, 0204 and 0205 first: their functions call private.insights_gym_id(), dropped here.
-- Roll the dashboard back first: the Insights page reads gym_renewal_months() and gym_lost_members().
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0202-gym-renewals-and-lost-members.sql

set local lock_timeout = '5s';

do $guard$
begin
  if to_regprocedure('public.gym_absent_members(integer, integer)') is not null
     or to_regprocedure('public.gym_absent_guests(integer, integer)') is not null
     or to_regprocedure('public.gym_revenue_months()') is not null
     or to_regprocedure('public.gym_busy_times(integer)') is not null then
    raise exception 'rollback-0202: run rollback-0203, rollback-0204 and rollback-0205 first';
  end if;
end;
$guard$;

drop function if exists public.gym_renewal_months();
drop function if exists public.gym_lost_members(date, integer, integer);
drop function if exists private.insights_gym_id();
drop function if exists private.gym_lost_members_at(uuid, date, date, integer, integer);
drop function if exists private.gym_renewal_months_at(uuid, date);
drop function if exists private.gym_membership_expiries(uuid, date);
