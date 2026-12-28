-- Rollback for migration 0207 (member app invite limit). Deploy the previous dashboard FIRST: the current one sends no
-- invite while claim_member_invite is missing. Only the last hour of send records is lost.
--   psql -v ON_ERROR_STOP=1 --single-transaction -f scripts/rollback-0207-member-invite-limit.sql

set local lock_timeout = '5s';

drop function if exists public.claim_member_invite(uuid, uuid);
drop table if exists private.member_invite_sends;
