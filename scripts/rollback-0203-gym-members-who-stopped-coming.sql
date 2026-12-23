-- Rollback for migration 0203 (members who stopped coming). Drops the five functions; no data is touched.
-- Roll the dashboard back first: the Insights page reads gym_absent_members() and gym_absent_guests().
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0203-gym-members-who-stopped-coming.sql

set local lock_timeout = '5s';

drop function if exists public.gym_absent_members(integer, integer);
drop function if exists public.gym_absent_guests(integer, integer);
drop function if exists private.gym_absent_members_at(uuid, date, integer, integer);
drop function if exists private.gym_absent_guests_at(uuid, date, integer, integer);
drop function if exists private.gym_absences(uuid, date);
