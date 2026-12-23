-- Rollback for migration 0204 (revenue by month). Drops the two functions; no data is touched.
-- Roll the dashboard back first: the Insights page reads gym_revenue_months().
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0204-gym-revenue-by-month.sql

set local lock_timeout = '5s';

drop function if exists public.gym_revenue_months();
drop function if exists private.gym_revenue_months_at(uuid, timestamptz);
