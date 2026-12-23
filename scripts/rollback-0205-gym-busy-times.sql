-- Rollback for migration 0205 (busy days and hours). Drops the two functions; no data is touched.
-- Roll the dashboard back first: the Insights page reads gym_busy_times().
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0205-gym-busy-times.sql

set local lock_timeout = '5s';

drop function if exists public.gym_busy_times(integer);
drop function if exists private.gym_busy_times_at(uuid, date, integer);
