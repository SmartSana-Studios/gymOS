-- ============================================================================
-- 0196: A Tara payment that nobody approves stops blocking the member.
--
-- Found 2026-12-16 on SmartSana: TESTERS ACCOUNT had a `processing` subscription
-- payment nine hours old. Every Renew opened the waiting screen on it and never
-- showed the payer-phone form, and initiate_member_payment() refused a new
-- request (payment_already_pending). Nothing ever moved the row out of
-- `processing`: only registration-fee and session payments expire (0106/0108).
--
--   initiate_member_payment()          now expires this member's stale
--                                      subscription and session attempts before
--                                      its one-open-payment guard, the way the
--                                      session functions already do.
--   expire_stale_member_payments(id)   the same expiry for the two screens that
--                                      only READ the pending payment (dashboard
--                                      Renew dialog, mobile renew / pay-session)
--                                      and for the staff path, which has no
--                                      server guard at all.
--   cancel_pending_payment(id)         the member, gym staff or a live support session
--                                      gives up on an attempt that has waited at
--                                      least five minutes, to pay from another number.
--                                      Support gets both functions (owner decision
--                                      2026-12-16), registered in
--                                      private.support_capabilities below.
--
-- Both paths set status 'flagged' / flagged_reason 'expired_attempt' (0106's
-- closed set, no new reason), so a late Tara success is already handled by
-- complete_verified_payment() as late_confirmation, for staff to review.
-- Audit action types: <purpose>_attempt_expired (0108's helper) and
-- <purpose>_attempt_cancelled (new here).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- initiate_member_payment(): 0143's body, plus the expiry call before the guard.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.initiate_member_payment()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_gym_id uuid;
  v_member_id uuid;
  v_deactivated_at timestamptz;
  v_subscription_status text;
  v_plan_price integer;
  v_plan_currency text;
  v_provider_key text;
  v_payment_id uuid;
begin
  if (select private.current_member_role())::text is distinct from 'member' then
    raise exception 'permission denied';
  end if;

  v_gym_id := private.gym_id();
  if v_gym_id is null then
    raise exception 'permission denied';
  end if;

  -- Story 11.8: suspension gate. `is distinct from`, never `<>` -- see migration header.
  if private.current_gym_status() is distinct from 'active' then
    raise exception 'initiate_member_payment: gym % is not active', v_gym_id;
  end if;

  -- order by deactivated_at nulls first: same idx_members_active_gym_user
  -- (0003) uniqueness caveat check_in() already documents -- prefer an
  -- active row over a deactivated historical one if both somehow coexist.
  select id, deactivated_at into v_member_id, v_deactivated_at
  from members
  where user_id = auth.uid() and gym_id = v_gym_id
  order by deactivated_at nulls first
  limit 1;

  if v_member_id is null then
    raise exception 'initiate_member_payment: no member record found for the caller';
  end if;

  if v_deactivated_at is not null then
    raise exception 'initiate_member_payment: member is deactivated';
  end if;

  -- 0196: an attempt nobody approved for ten minutes no longer counts as pending.
  perform private.expire_stale_payment(v_member_id, v_gym_id, 'subscription');
  perform private.expire_stale_payment(v_member_id, v_gym_id, 'session');

  -- Review finding: without this, a double-tap, a retry after a client-side
  -- failure, or two devices on the same account could each create their own
  -- `processing` row and fire a second real USSD prompt -- the one-open-
  -- payment-at-a-time analogue of check_in()'s one-open-session enforcement
  -- this function otherwise mirrors.
  if exists (
    select 1 from payments where member_id = v_member_id and status = 'processing'
  ) then
    raise exception 'initiate_member_payment: payment_already_pending for member %', v_member_id;
  end if;

  -- Mirrors apps/dashboard/services/payments.ts's initiatePayment() join
  -- exactly: subscriptions -> plans is a many-to-one FK, so a plain join
  -- (not an array) is correct here. Most-recent-by-created_at, same
  -- "renewal resolves to the new row" precedent as check_in()'s own
  -- subscription-status guard.
  select s.status, p.price, p.currency into v_subscription_status, v_plan_price, v_plan_currency
  from subscriptions s
  join plans p on p.id = s.plan_id
  where s.gym_id = v_gym_id and s.member_id = v_member_id
  order by s.created_at desc
  limit 1;

  if v_plan_price is null then
    raise exception 'initiate_member_payment: no_active_plan for member %', v_member_id;
  end if;

  -- Review finding: the Home CTA only *offers* Renew for expiring_soon/
  -- grace_period/expired -- without this check, any member session could
  -- call this RPC directly (bypassing the UI) and self-initiate a charge
  -- while their subscription is still fully active.
  if v_subscription_status not in ('expiring_soon', 'grace_period', 'expired') then
    raise exception 'initiate_member_payment: not_eligible_for_renewal for member %', v_member_id;
  end if;

  -- Review finding: planSchema explicitly allows a zero-price (free/comp)
  -- plan -- without this, a free-plan member would still get a real
  -- `processing` row and a real 0-amount mobile-money charge attempt.
  if v_plan_price <= 0 then
    raise exception 'initiate_member_payment: no_active_plan for member %', v_member_id;
  end if;

  select active_payment_provider() into v_provider_key;
  if v_provider_key is null then
    raise exception 'initiate_member_payment: no_active_provider';
  end if;

  insert into payments (gym_id, member_id, amount, currency, method, status, provider, credentials_id)
  values (v_gym_id, v_member_id, v_plan_price, v_plan_currency, 'mobile_money', 'processing', v_provider_key, (select c.id from gym_payment_credentials c where c.gym_id = v_gym_id and c.provider_key = v_provider_key and c.retired_at is null))
  returning id into v_payment_id;

  return v_payment_id;
end;
$function$

;

revoke execute on function public.initiate_member_payment() from public, anon;

-- ----------------------------------------------------------------------------
-- expire_stale_member_payments(): ten-minute expiry, on demand.
--
-- Callable by staff of the member's gym, by the member themself, and by a live
-- support session on an assigned gym (listed in private.support_capabilities
-- below; support resolves to the Supervisor ceiling, like the other listed RPCs).
-- ----------------------------------------------------------------------------
create or replace function public.expire_stale_member_payments(p_member_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_gym_id uuid;
begin
  v_role := (select private.support_rpc_role('expire_stale_member_payments'))::text;
  if v_role is null then
    raise exception 'permission denied';
  end if;

  select m.gym_id into v_gym_id from members m where m.id = p_member_id;

  if v_gym_id is null or v_gym_id is distinct from private.support_rpc_gym_id('expire_stale_member_payments') then
    raise exception 'permission denied';
  end if;

  if not (
    v_role in ('owner', 'manager', 'supervisor', 'receptionist')
    or (v_role = 'member' and exists (select 1 from members m where m.id = p_member_id and m.user_id = auth.uid()))
  ) then
    raise exception 'permission denied';
  end if;

  perform private.expire_stale_payment(p_member_id, v_gym_id, 'subscription');
  perform private.expire_stale_payment(p_member_id, v_gym_id, 'session');
end;
$$;

revoke execute on function public.expire_stale_member_payments(uuid) from public, anon;
grant execute on function public.expire_stale_member_payments(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- cancel_pending_payment(): give up on an attempt, from the fifth minute.
-- Same callers as above. The role is resolved before anything about the payment
-- is read, and the suspension gate comes after the role check (a wrong role never
-- learns the gym state).
-- ----------------------------------------------------------------------------
create or replace function public.cancel_pending_payment(p_payment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
  v_gym_id uuid;
  v_member_id uuid;
  v_purpose text;
  v_status text;
  v_method text;
  v_created_at timestamptz;
  v_voided_at timestamptz;
begin
  v_role := (select private.support_rpc_role('cancel_pending_payment'))::text;
  if v_role is null then
    raise exception 'permission denied';
  end if;

  select p.gym_id, p.member_id, p.purpose, p.status::text, p.method, p.created_at, p.voided_at
    into v_gym_id, v_member_id, v_purpose, v_status, v_method, v_created_at, v_voided_at
  from payments p
  where p.id = p_payment_id
  for update;

  if not found or v_gym_id is distinct from private.support_rpc_gym_id('cancel_pending_payment') then
    raise exception 'permission denied';
  end if;

  if not (
    v_role in ('owner', 'manager', 'supervisor', 'receptionist')
    or (v_role = 'member' and exists (select 1 from members m where m.id = v_member_id and m.user_id = auth.uid()))
  ) then
    raise exception 'permission denied';
  end if;

  -- Same suspension gate as initiate_member_payment(): a suspended gym takes no payment actions.
  if private.current_gym_status() is distinct from 'active' then
    raise exception 'cancel_pending_payment: gym % is not active', v_gym_id;
  end if;

  if v_status is distinct from 'processing' or v_voided_at is not null or v_method is distinct from 'mobile_money' then
    raise exception 'cancel_pending_payment: payment_not_pending for payment %', p_payment_id;
  end if;

  if v_created_at > now() - interval '5 minutes' then
    raise exception 'cancel_pending_payment: payment_too_recent for payment %', p_payment_id;
  end if;

  update payments
  set status = 'flagged', flagged_reason = 'expired_attempt'
  where id = p_payment_id;

  perform log_audit_event(
    p_action_type => v_purpose || '_attempt_cancelled',
    p_gym_id => v_gym_id,
    p_target_entity_id => v_member_id::text,
    p_target_entity_type => 'member',
    p_metadata => jsonb_build_object('payment_id', p_payment_id)
  );
end;
$$;

revoke execute on function public.cancel_pending_payment(uuid) from public, anon;
grant execute on function public.cancel_pending_payment(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- Support (owner decision 2026-12-16): a live support session can expire and
-- cancel a stale request for an assigned gym. The registry is data (AD-35), and
-- the audit actions a support caller can now cause are registered with it.
-- ----------------------------------------------------------------------------
insert into private.support_capabilities (capability, kind, object_name) values
  ('stale_payment', 'rpc', 'expire_stale_member_payments'),
  ('stale_payment', 'rpc', 'cancel_pending_payment');

insert into private.support_audit_actions (action_type) values
  ('subscription_attempt_expired'),
  ('session_attempt_expired'),
  ('subscription_attempt_cancelled'),
  ('session_attempt_cancelled')
on conflict do nothing;
