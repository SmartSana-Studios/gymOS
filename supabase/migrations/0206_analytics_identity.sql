-- ============================================================================
-- 0206: a pseudonymous analytics identifier per person (Epic 41, Story 41.3).
--
--   private.analytics_identity     one row: the switch (default OFF) and a
--                                  secret generated here. No app role can read it.
--   analytics_id()                 the caller's own identifier, or NULL: switch
--                                  off, not a member or staff user, GymOS Support
--                                  or Super Admin.
--   analytics_id_for_deletion()    service_role only: the identifier of one
--                                  account, for scripts/analytics-delete-person.mjs.
--
-- The identifier is 'u_' + HMAC-SHA256(user id, secret): the same for one user on
-- every device, app and gym. The 'u_' prefix lets the apps tell it from the
-- SDK's own anonymous id.
--
-- Switch on (only once the privacy policy and store answers are published):
--   update private.analytics_identity set enabled = true;
--
-- Rollback: scripts/rollback-0206-analytics-identity.sql.
-- ============================================================================

set local lock_timeout = '5s';

create table private.analytics_identity (
  only_row boolean primary key default true check (only_row),
  enabled  boolean not null default false,
  secret   bytea not null default extensions.gen_random_bytes(32) check (length(secret) = 32)
);

alter table private.analytics_identity enable row level security;
revoke all on private.analytics_identity from public, anon, authenticated, service_role;

insert into private.analytics_identity default values;

create function private.analytics_id_of(p_user_id uuid)
returns text
language sql
stable
set search_path = public
as $$
  select 'u_' || encode(extensions.hmac(convert_to(p_user_id::text, 'UTF8'), a.secret, 'sha256'), 'hex')
  from private.analytics_identity a;
$$;

revoke all on function private.analytics_id_of(uuid) from public, anon, authenticated, service_role;

create function public.analytics_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select private.analytics_id_of(auth.uid())
  where auth.uid() is not null
    and (select a.enabled from private.analytics_identity a)
    -- Only Support and Super Admin hold a second factor.
    and coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2'
    and not exists (select 1 from users u where u.id = auth.uid() and (u.is_super_admin or u.is_support_proxy))
    and not exists (select 1 from private.support_accounts s where s.user_id = auth.uid())
    and not exists (select 1 from members m where m.user_id = auth.uid() and m.role = 'support')
    -- A current member or staff of at least one gym.
    and exists (select 1 from members m where m.user_id = auth.uid() and m.deactivated_at is null);
$$;

revoke all on function public.analytics_id() from public, anon;
grant execute on function public.analytics_id() to authenticated, service_role;

-- Works whatever the switch says. NULL for an id that is no account, so a mistyped one is refused: run the deletion before the
-- account row is removed.
create function public.analytics_id_for_deletion(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select private.analytics_id_of(p_user_id)
  where exists (select 1 from users u where u.id = p_user_id and not u.is_support_proxy);
$$;

revoke all on function public.analytics_id_for_deletion(uuid) from public, anon, authenticated;
grant execute on function public.analytics_id_for_deletion(uuid) to service_role;
