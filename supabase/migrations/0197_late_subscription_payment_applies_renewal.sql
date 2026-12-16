-- ============================================================================
-- 0197: A late Tara success on an expired or cancelled subscription request renews the member.
--
-- Found 2026-12-16, after 0196 shipped: complete_verified_payment() handled a late
-- success on a `flagged` / `expired_attempt` request for registration fees (a trace
-- and late_confirmation) and for sessions (the session is created), but for a
-- SUBSCRIPTION request the late branch was a no-op: the member was charged, the
-- renewal was not applied and nothing was audited. Before 0196 such a request stayed
-- `processing` for ever, so a late approval still renewed; 0196 expires it at ten
-- minutes (and lets the member cancel it from the fifth), which would have made
-- that case lose the renewal.
--
-- Now: a success on a flagged / expired_attempt subscription payment verifies it
-- (late_confirmation), writes subscription_late_payment, and runs the normal renewal
-- (carried days, subscription row, subscription_payment_renewal audit, renewal stamp).
-- Any other flagged reason (staff_flagged, wrong_account, reconciliation_mismatch,
-- provider_declined) still renews nothing. A replayed delivery is a no-op once the
-- row is verified. The webhook needs no change: it already forwards a verified
-- delivery for a flagged row (a flagged row may legitimately go flagged -> verified).
--
-- Body: the live complete_verified_payment() (0121) with the one new branch and the
-- v_late flag. Everything else is unchanged.
-- ============================================================================
create or replace function public.complete_verified_payment(p_payment_id uuid, p_fee_amount integer)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_gym_id uuid;
  v_member_id uuid;
  v_purpose text;
  v_amount integer;
  v_currency text;
  v_status payment_status;
  v_flagged_reason text;
  v_deactivated_at timestamptz;
  v_plan_id uuid;
  v_duration_days integer;
  v_new_expiry date;
  v_new_subscription_id uuid;
  v_prev_expiry date;
  v_session guest_sessions;
  v_late boolean := false;
begin
  -- Lock order: payment row, then member row, before any other write.
  select p.gym_id, p.member_id, p.purpose, p.amount, p.currency, p.status, p.flagged_reason
    into v_gym_id, v_member_id, v_purpose, v_amount, v_currency, v_status, v_flagged_reason
  from payments p
  where p.id = p_payment_id
  for update;

  if not found then
    raise notice 'complete_verified_payment: payment % already verified or not found -- no-op', p_payment_id;
    return null;
  end if;

  perform 1 from members m where m.id = v_member_id for no key update;

  if v_status is distinct from 'processing' then
    -- A late success for an attempt that expiry already flagged: the member
    -- was charged but the row was not applied.
    if v_status = 'flagged' and v_purpose = 'registration_fee' then
      -- Leave a trace so staff can find and refund it. Once per payment, so a
      -- redelivered webhook does not repeat it.
      if not exists (
        select 1 from audit_log a
        where a.action_type = 'registration_fee_late_payment'
          and a.metadata ->> 'payment_id' = p_payment_id::text
      ) then
        update payments
        set flagged_reason = 'late_confirmation'
        where id = p_payment_id and status = 'flagged'
          and flagged_reason in ('expired_attempt', 'provider_declined');

        perform log_audit_event(
          p_action_type => 'registration_fee_late_payment',
          p_gym_id => v_gym_id,
          p_target_entity_id => v_member_id::text,
          p_target_entity_type => 'member',
          p_metadata => jsonb_build_object(
            'payment_id', p_payment_id,
            'amount', v_amount,
            'currency', 'XAF',
            'fee_amount', p_fee_amount
          ),
          p_system_actor_label => 'payment-webhook'
        );
      end if;
    elsif v_status = 'flagged' and v_purpose = 'session' and v_flagged_reason = 'expired_attempt' then
      -- The late session case: the money is real, so the payment is verified
      -- and the session is created. Only an expired attempt qualifies;
      -- wrong_account, reconciliation_mismatch, staff_flagged and
      -- provider_declined never yield a session.
      update payments
      set status = 'verified', flagged_reason = 'late_confirmation', provider_fee_amount = p_fee_amount
      where id = p_payment_id and status = 'flagged' and flagged_reason = 'expired_attempt';

      v_session := private.create_guest_session_for_payment(p_payment_id, v_member_id, v_gym_id);

      perform log_audit_event(
        p_action_type => 'session_late_payment',
        p_gym_id => v_gym_id,
        p_target_entity_id => v_member_id::text,
        p_target_entity_type => 'member',
        p_metadata => jsonb_build_object(
          'payment_id', p_payment_id,
          'guest_session_id', v_session.id,
          'amount', v_amount,
          'currency', v_currency,
          'method', 'mobile_money',
          'fee_amount', p_fee_amount
        ),
        p_system_actor_label => 'payment-webhook'
      );
    elsif v_status = 'flagged' and v_purpose = 'subscription' and v_flagged_reason = 'expired_attempt' then
      -- 0197: the late subscription case. The member was charged after the attempt had
      -- been expired (10 minutes) or cancelled, so the money is real: the payment is
      -- verified and the renewal below runs as it would have on time. Only an expired
      -- or cancelled attempt qualifies; wrong_account, reconciliation_mismatch,
      -- staff_flagged and provider_declined never renew.
      update payments
      set status = 'verified', flagged_reason = 'late_confirmation', provider_fee_amount = p_fee_amount
      where id = p_payment_id and status = 'flagged' and flagged_reason = 'expired_attempt';

      perform log_audit_event(
        p_action_type => 'subscription_late_payment',
        p_gym_id => v_gym_id,
        p_target_entity_id => v_member_id::text,
        p_target_entity_type => 'member',
        p_metadata => jsonb_build_object(
          'payment_id', p_payment_id,
          'amount', v_amount,
          'currency', v_currency,
          'method', 'mobile_money',
          'fee_amount', p_fee_amount
        ),
        p_system_actor_label => 'payment-webhook'
      );

      v_late := true;
    end if;

    if not v_late then
      raise notice 'complete_verified_payment: payment % already verified or not found -- no-op', p_payment_id;
      return null;
    end if;
  end if;

  update payments
  set status = 'verified', provider_fee_amount = p_fee_amount
  where id = p_payment_id and status = 'processing';

  if v_purpose = 'registration_fee' then
    -- The money is real whatever the member's state, so the payment stays
    -- verified. coalesce keeps an earlier settlement time if there is one.
    update members
    set registration_fee_settled_at = coalesce(registration_fee_settled_at, now())
    where id = v_member_id;

    perform log_audit_event(
      p_action_type => 'registration_fee_paid',
      p_gym_id => v_gym_id,
      p_target_entity_id => v_member_id::text,
      p_target_entity_type => 'member',
      p_metadata => jsonb_build_object(
        'payment_id', p_payment_id,
        'amount', v_amount,
        'currency', 'XAF',
        'method', 'mobile_money',
        'fee_amount', p_fee_amount
      ),
      p_system_actor_label => 'payment-webhook'
    );

    return null;
  end if;

  if v_purpose = 'session' then
    -- Verified whatever the member's state; one session per payment (the
    -- unique index on guest_sessions.payment_id backs this).
    v_session := private.create_guest_session_for_payment(p_payment_id, v_member_id, v_gym_id);

    perform log_audit_event(
      p_action_type => 'session_payment_paid',
      p_gym_id => v_gym_id,
      p_target_entity_id => v_member_id::text,
      p_target_entity_type => 'member',
      p_metadata => jsonb_build_object(
        'payment_id', p_payment_id,
        'guest_session_id', v_session.id,
        'amount', v_amount,
        'currency', v_currency,
        'method', 'mobile_money',
        'fee_amount', p_fee_amount
      ),
      p_system_actor_label => 'payment-webhook'
    );

    return null;
  end if;

  select deactivated_at into v_deactivated_at from members where id = v_member_id;

  if v_deactivated_at is not null then
    raise notice 'complete_verified_payment: member % is deactivated -- payment % stays verified, renewal skipped', v_member_id, p_payment_id;
    return null;
  end if;

  select s.plan_id, s.expiry_date into v_plan_id, v_prev_expiry
  from subscriptions s
  where s.member_id = v_member_id
  order by s.created_at desc
  limit 1;

  if v_plan_id is null then
    -- Defensive only -- payment stays verified, renewal skipped.
    raise notice 'complete_verified_payment: member % has no subscription to renew -- payment % stays verified, renewal skipped', v_member_id, p_payment_id;
    return null;
  end if;

  select duration_days into v_duration_days from plans where id = v_plan_id;
  -- Epic 20 retro S-3: carry the remaining days of the period being renewed (see
  -- confirm_renewal); a lapsed or pay-per-session subscription starts from today.
  v_new_expiry := case when v_duration_days is null then null
                       else greatest(private.gym_today(v_gym_id), coalesce(v_prev_expiry, private.gym_today(v_gym_id))) + v_duration_days end;

  insert into subscriptions (gym_id, member_id, plan_id, status, start_date, expiry_date)
  values (v_gym_id, v_member_id, v_plan_id, 'active', private.gym_today(v_gym_id), v_new_expiry)
  returning id into v_new_subscription_id;

  update payments set subscription_id = v_new_subscription_id where id = p_payment_id;

  perform log_audit_event(
    p_action_type => 'subscription_payment_renewal',
    p_gym_id => v_gym_id,
    p_target_entity_id => v_member_id::text,
    p_target_entity_type => 'member',
    p_metadata => jsonb_build_object(
      'payment_id', p_payment_id,
      'subscription_id', v_new_subscription_id,
      'plan_id', v_plan_id,
      'new_expiry_date', v_new_expiry,
      'carried_days', (greatest(private.gym_today(v_gym_id), coalesce(v_prev_expiry, private.gym_today(v_gym_id))) - private.gym_today(v_gym_id)),
      'fee_amount', p_fee_amount
    ),
    p_system_actor_label => 'payment-webhook'
  );

  -- Story 20.3: an on-time renewal earns a subscriber stamp (and R free days at K).
  perform private.award_renewal_stamp(p_payment_id);

  return v_new_subscription_id;
end;
$function$

;

revoke execute on function public.complete_verified_payment(uuid, integer) from public, anon, authenticated;
grant execute on function public.complete_verified_payment(uuid, integer) to service_role;
