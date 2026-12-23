-- Rollback for migration 0206 (pseudonymous analytics identifier). The apps treat a missing function as a failed read and
-- keep a stored identity, so switch off first and let them reset:
--   update private.analytics_identity set enabled = false;
-- The secret is lost with the table: a re-applied 0206 gives everyone a new identifier, and scripts/analytics-delete-person.mjs
-- can no longer find what was sent under the old one. Delete those first, or keep the secret.
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0206-analytics-identity.sql

set local lock_timeout = '5s';

drop function if exists public.analytics_id();
drop function if exists public.analytics_id_for_deletion(uuid);
drop function if exists private.analytics_id_of(uuid);
drop table if exists private.analytics_identity;
