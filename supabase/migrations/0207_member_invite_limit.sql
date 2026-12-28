-- ============================================================================
-- 0207: limit on member app invites. At most 3 sends per member in any hour, whoever clicks.
--
--   claim_member_invite(gym, member)  records one send and returns NULL, or records nothing and returns the time from which
--                                     the next one is allowed. Called by the dashboard's sendMemberInvite with the service
--                                     role, after it has checked the caller's role and that the member is in their gym.
--
-- An attempt counts even when the WhatsApp gateway then fails: the dashboard offers the message to copy in that case.
--
-- Rollback: drop function public.claim_member_invite(uuid, uuid); drop table private.member_invite_sends;
-- ============================================================================

set local lock_timeout = '5s';

create table private.member_invite_sends (
  member_id uuid not null references public.members (id) on delete cascade,
  sent_at timestamptz not null default now()
);

create index idx_member_invite_sends_member on private.member_invite_sends (member_id, sent_at);

alter table private.member_invite_sends enable row level security;
revoke all on table private.member_invite_sends from public, anon, authenticated, service_role;

create function public.claim_member_invite(p_gym_id uuid, p_member_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max constant integer := 3;
  v_window constant interval := interval '1 hour';
  v_count integer;
  v_oldest timestamptz;
begin
  if not exists (select 1 from members m where m.id = p_member_id and m.gym_id = p_gym_id) then
    raise exception 'claim_member_invite: member % not found', p_member_id;
  end if;

  -- Two clicks at once must not both see the last free place.
  perform pg_advisory_xact_lock(hashtextextended('member_invite:' || p_member_id::text, 0));

  delete from private.member_invite_sends where member_id = p_member_id and sent_at <= now() - v_window;

  select count(*), min(sent_at) into v_count, v_oldest
  from private.member_invite_sends where member_id = p_member_id;

  if v_count >= v_max then
    return v_oldest + v_window;
  end if;

  insert into private.member_invite_sends (member_id) values (p_member_id);
  return null;
end;
$$;

revoke all on function public.claim_member_invite(uuid, uuid) from public, anon, authenticated;
grant execute on function public.claim_member_invite(uuid, uuid) to service_role;
