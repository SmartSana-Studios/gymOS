-- Tests 0197_late_subscription_payment_applies_renewal.sql.
--
-- A Tara success that arrives after a subscription request was expired (ten minutes)
-- or cancelled used to be dropped: the member was charged, nothing renewed, nothing
-- audited. Now a flagged / expired_attempt subscription payment is verified as a
-- late_confirmation and the normal renewal runs. Every other flagged reason still
-- renews nothing.

begin;
select plan(16);

insert into tiers (id, name, monthly_price, annual_price, member_cap)
values ('00000000-0000-0000-0000-000000019701', 'Late Sub Test Tier', 5000, 50000, 20);

insert into gyms (id, name, tier_id, capacity) values
  ('00000000-0000-0000-0000-000000019711', 'Late Sub Gym', '00000000-0000-0000-0000-000000019701', 30);

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000019721'), -- M1 expired attempt
  ('00000000-0000-0000-0000-000000019722'), -- M2 staff_flagged
  ('00000000-0000-0000-0000-000000019723'), -- M3 provider_declined
  ('00000000-0000-0000-0000-000000019724'), -- M4 deactivated
  ('00000000-0000-0000-0000-000000019725'); -- M5 on-time (processing) control

insert into members (id, gym_id, user_id, role, name, deactivated_at) values
  ('00000000-0000-0000-0000-000000019741', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019721', 'member', 'M1 Late', null),
  ('00000000-0000-0000-0000-000000019742', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019722', 'member', 'M2 Staff Flagged', null),
  ('00000000-0000-0000-0000-000000019743', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019723', 'member', 'M3 Declined', null),
  ('00000000-0000-0000-0000-000000019744', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019724', 'member', 'M4 Deactivated', now()),
  ('00000000-0000-0000-0000-000000019745', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019725', 'member', 'M5 On Time', null);

insert into plans (id, gym_id, name, plan_type, price, currency, billing_interval, duration_days) values
  ('00000000-0000-0000-0000-000000019751', '00000000-0000-0000-0000-000000019711', 'Late Sub Monthly', 'monthly', 15000, 'XAF', 'monthly', 30);

insert into subscriptions (id, gym_id, member_id, plan_id, status, start_date, expiry_date, created_at)
select ('00000000-0000-0000-0000-0000000197' || n)::uuid, '00000000-0000-0000-0000-000000019711', ('00000000-0000-0000-0000-0000000197' || (n::int - 20)::text)::uuid,
       '00000000-0000-0000-0000-000000019751', 'grace_period', current_date - 40, current_date - 10, now() - interval '1 day'
from (values ('61'), ('62'), ('63'), ('64'), ('65')) v(n);

insert into payments (id, gym_id, member_id, amount, currency, method, status, flagged_reason, provider, created_at) values
  ('00000000-0000-0000-0000-000000019771', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019741', 15000, 'XAF', 'mobile_money', 'flagged', 'expired_attempt',   'taramoney', now() - interval '20 minutes'),
  ('00000000-0000-0000-0000-000000019772', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019742', 15000, 'XAF', 'mobile_money', 'flagged', 'staff_flagged',      'taramoney', now() - interval '20 minutes'),
  ('00000000-0000-0000-0000-000000019773', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019743', 15000, 'XAF', 'mobile_money', 'flagged', 'provider_declined',  'taramoney', now() - interval '20 minutes'),
  ('00000000-0000-0000-0000-000000019774', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019744', 15000, 'XAF', 'mobile_money', 'flagged', 'expired_attempt',   'taramoney', now() - interval '20 minutes');
insert into payments (id, gym_id, member_id, amount, currency, method, status, provider, created_at) values
  ('00000000-0000-0000-0000-000000019775', '00000000-0000-0000-0000-000000019711', '00000000-0000-0000-0000-000000019745', 15000, 'XAF', 'mobile_money', 'processing', 'taramoney', now() - interval '1 minute');

-- ============================================================================
-- M1: a late success on an expired attempt renews the member.
-- ============================================================================
select isnt(
  (select complete_verified_payment('00000000-0000-0000-0000-000000019771', 100)),
  null,
  'a late success on an expired subscription attempt returns the new subscription'
);
select is(
  (select status::text || '/' || flagged_reason from payments where id = '00000000-0000-0000-0000-000000019771'),
  'verified/late_confirmation',
  'the payment is verified and marked late_confirmation'
);
select is(
  (select count(*)::int from subscriptions where member_id = '00000000-0000-0000-0000-000000019741' and status = 'active' and expiry_date >= current_date + 30),
  1,
  'the member has a new active subscription of at least the plan duration'
);
select is(
  (select count(*)::int from audit_log where gym_id = '00000000-0000-0000-0000-000000019711' and action_type = 'subscription_late_payment' and target_entity_id = '00000000-0000-0000-0000-000000019741'),
  1,
  'the late payment is audited as subscription_late_payment'
);
select is(
  (select count(*)::int from audit_log where gym_id = '00000000-0000-0000-0000-000000019711' and action_type = 'subscription_payment_renewal' and target_entity_id = '00000000-0000-0000-0000-000000019741'),
  1,
  'the renewal itself is audited as subscription_payment_renewal'
);
select is(
  (select subscription_id is not null from payments where id = '00000000-0000-0000-0000-000000019771'),
  true,
  'the payment points at the subscription it renewed'
);

-- A redelivery changes nothing.
select is(
  (select complete_verified_payment('00000000-0000-0000-0000-000000019771', 100)),
  null,
  'a replayed delivery is a no-op'
);
select is(
  (select count(*)::int from subscriptions where member_id = '00000000-0000-0000-0000-000000019741' and status = 'active'),
  1,
  'a replayed delivery does not renew twice'
);

-- ============================================================================
-- Other flagged reasons never renew.
-- ============================================================================
select is(
  (select complete_verified_payment('00000000-0000-0000-0000-000000019772', 100)),
  null,
  'a success on a staff-flagged payment renews nothing'
);
select is(
  (select status::text || '/' || flagged_reason from payments where id = '00000000-0000-0000-0000-000000019772'),
  'flagged/staff_flagged',
  'the staff-flagged payment keeps its status and reason'
);
select is(
  (select complete_verified_payment('00000000-0000-0000-0000-000000019773', 100)),
  null,
  'a success on a provider-declined payment renews nothing'
);
select is(
  (select count(*)::int from subscriptions where member_id in ('00000000-0000-0000-0000-000000019742', '00000000-0000-0000-0000-000000019743') and status = 'active'),
  0,
  'neither of those members was renewed'
);

-- ============================================================================
-- A deactivated member: the money is real, the payment is verified, no renewal.
-- ============================================================================
select is(
  (select complete_verified_payment('00000000-0000-0000-0000-000000019774', 100)),
  null,
  'a deactivated member''s late payment returns no subscription'
);
select is(
  (select status::text from payments where id = '00000000-0000-0000-0000-000000019774'),
  'verified',
  'the deactivated member''s late payment is verified: the money is real'
);
select is(
  (select count(*)::int from subscriptions where member_id = '00000000-0000-0000-0000-000000019744' and status = 'active'),
  0,
  'and no renewal was created for the deactivated member'
);

-- ============================================================================
-- The on-time path is unchanged.
-- ============================================================================
select isnt(
  (select complete_verified_payment('00000000-0000-0000-0000-000000019775', 100)),
  null,
  'an on-time success still renews, as before'
);

select * from finish();
rollback;
