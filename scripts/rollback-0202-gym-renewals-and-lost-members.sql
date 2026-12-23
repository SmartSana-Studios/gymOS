-- Rollback for migration 0202 (renewals and lost members). Drops the six functions; no data is touched.
-- Roll the dashboard back first: the Insights page reads gym_renewal_months() and gym_lost_members().
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0202-gym-renewals-and-lost-members.sql

set local lock_timeout = '5s';

drop function if exists public.gym_renewal_months();
drop function if exists public.gym_lost_members(date, integer, integer);
drop function if exists private.insights_gym_id();
drop function if exists private.gym_lost_members_at(uuid, date, date, integer, integer);
drop function if exists private.gym_renewal_months_at(uuid, date);
drop function if exists private.gym_membership_expiries(uuid, date);
