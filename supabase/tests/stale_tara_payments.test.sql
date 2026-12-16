-- Tests 0196_stale_tara_payments_expire_and_cancel.sql.
--
-- A Tara subscription payment nobody approved used to stay `processing` forever:
-- the Renew screens resumed it instead of showing the payer-phone form, and
-- initiate_member_payment() refused a new request. Now an attempt older than
-- ten minutes is expired (flagged / expired_attempt) before that guard, the two
-- read-only screens can ask for the same expiry, and a member or gym staff can
-- cancel an attempt from the fifth minute.

begin;
select plan(17);

insert into tiers (id, name, monthly_price, annual_price, member_cap)
values ('00000000-0000-0000-0000-000000019601', 'Stale Tara Test Tier', 5000, 50000, 20);

insert into gyms (id, name, tier_id, capacity) values
  ('00000000-0000-0000-0000-000000019611', 'Stale Tara Gym A', '00000000-0000-0000-0000-000000019601', 30),
  ('00000000-0000-0000-0000-000000019612', 'Stale Tara Gym B', '00000000-0000-0000-0000-000000019601', 30);

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000019621'), -- Gym A owner
  ('00000000-0000-0000-0000-000000019622'), -- M1 (stale attempt, will renew)
  ('00000000-0000-0000-0000-000000019623'), -- M2 (fresh attempt)
  ('00000000-0000-0000-0000-000000019624'), -- M3 (six minutes old)
  ('00000000-0000-0000-0000-000000019625'), -- M5 (stale, staff expires it)
  ('00000000-0000-0000-0000-000000019626'); -- Gym B owner

insert into members (id, gym_id, user_id, role, name) values
  ('00000000-0000-0000-0000-000000019641', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019621', 'owner', 'Gym A Owner'),
  ('00000000-0000-0000-0000-000000019642', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019622', 'member', 'M1 Stale'),
  ('00000000-0000-0000-0000-000000019643', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019623', 'member', 'M2 Fresh'),
  ('00000000-0000-0000-0000-000000019644', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019624', 'member', 'M3 Six Minutes'),
  ('00000000-0000-0000-0000-000000019645', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019625', 'member', 'M5 Staff Expires'),
  ('00000000-0000-0000-0000-000000019646', '00000000-0000-0000-0000-000000019612', '00000000-0000-0000-0000-000000019626', 'owner', 'Gym B Owner');

insert into plans (id, gym_id, name, plan_type, price, currency, billing_interval, duration_days) values
  ('00000000-0000-0000-0000-000000019651', '00000000-0000-0000-0000-000000019611', 'Stale Tara Monthly', 'monthly', 15000, 'XAF', 'monthly', 30);

insert into subscriptions (id, gym_id, member_id, plan_id, status, start_date, expiry_date, created_at) values
  ('00000000-0000-0000-0000-000000019661', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019642', '00000000-0000-0000-0000-000000019651', 'grace_period', current_date - 40, current_date - 10, now() - interval '1 day'),
  ('00000000-0000-0000-0000-000000019662', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019643', '00000000-0000-0000-0000-000000019651', 'grace_period', current_date - 40, current_date - 10, now() - interval '1 day');

insert into payments (id, gym_id, member_id, amount, currency, method, status, provider, created_at) values
  ('00000000-0000-0000-0000-000000019671', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019642', 15000, 'XAF', 'mobile_money', 'processing', 'taramoney', now() - interval '20 minutes'),
  ('00000000-0000-0000-0000-000000019672', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019643', 15000, 'XAF', 'mobile_money', 'processing', 'taramoney', now() - interval '2 minutes'),
  ('00000000-0000-0000-0000-000000019673', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019644', 15000, 'XAF', 'mobile_money', 'processing', 'taramoney', now() - interval '6 minutes'),
  ('00000000-0000-0000-0000-000000019675', '00000000-0000-0000-0000-000000019611', '00000000-0000-0000-0000-000000019645', 15000, 'XAF', 'mobile_money', 'processing', 'taramoney', now() - interval '20 minutes');

set local role authenticated;

-- ============================================================================
-- M1: a twenty-minute-old attempt no longer blocks a new request.
-- ============================================================================
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000019622","role":"authenticated","gym_id":"00000000-0000-0000-0000-000000019611","app_role":"member"}', true);

select lives_ok(
  $$select initiate_member_payment()$$,
  'a member whose old attempt was never approved can start a new one'
);

reset role;
select is(
  (select status::text || '/' || flagged_reason from payments where id = '00000000-0000-0000-0000-000000019671'),
  'flagged/expired_attempt',
  'the old attempt was expired, not left processing'
);
select is(
  (select count(*)::int from audit_log where action_type = 'subscription_attempt_expired' and gym_id = '00000000-0000-0000-0000-000000019611'),
  1,
  'the expiry was audited as subscription_attempt_expired'
);
select is(
  (select count(*)::int from payments where member_id = '00000000-0000-0000-0000-000000019642' and status = 'processing'),
  1,
  'M1 now has exactly one processing attempt, the new one'
);
set local role authenticated;

-- ============================================================================
-- M2: a two-minute-old attempt still blocks, and cannot be cancelled yet.
-- ============================================================================
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000019623","role":"authenticated","gym_id":"00000000-0000-0000-0000-000000019611","app_role":"member"}', true);

select throws_like(
  $$select initiate_member_payment()$$,
  '%payment_already_pending%',
  'a fresh attempt still blocks a second request'
);
select throws_like(
  $$select cancel_pending_payment('00000000-0000-0000-0000-000000019672')$$,
  '%payment_too_recent%',
  'an attempt under five minutes old cannot be cancelled'
);
select lives_ok(
  $$select expire_stale_member_payments('00000000-0000-0000-0000-000000019643')$$,
  'asking for expiry on a member with a fresh attempt is accepted'
);
reset role;
select is(
  (select status::text from payments where id = '00000000-0000-0000-0000-000000019672'),
  'processing',
  'the expiry call leaves the fresh attempt alone'
);
set local role authenticated;

-- ============================================================================
-- M3: a six-minute-old attempt can be cancelled by its own member only.
-- ============================================================================
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000019623","role":"authenticated","gym_id":"00000000-0000-0000-0000-000000019611","app_role":"member"}', true);
select throws_like(
  $$select cancel_pending_payment('00000000-0000-0000-0000-000000019673')$$,
  '%permission denied%',
  'another member cannot cancel someone else''s attempt'
);

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000019624","role":"authenticated","gym_id":"00000000-0000-0000-0000-000000019611","app_role":"member"}', true);
select lives_ok(
  $$select cancel_pending_payment('00000000-0000-0000-0000-000000019673')$$,
  'the member can cancel their own attempt after five minutes'
);
select throws_like(
  $$select cancel_pending_payment('00000000-0000-0000-0000-000000019673')$$,
  '%payment_not_pending%',
  'a cancelled attempt cannot be cancelled again'
);
reset role;
select is(
  (select status::text || '/' || flagged_reason from payments where id = '00000000-0000-0000-0000-000000019673'),
  'flagged/expired_attempt',
  'the cancelled attempt is flagged with the existing expired_attempt reason'
);
select is(
  (select count(*)::int from audit_log where action_type = 'subscription_attempt_cancelled' and gym_id = '00000000-0000-0000-0000-000000019611'),
  1,
  'the cancel was audited as subscription_attempt_cancelled'
);
set local role authenticated;

-- ============================================================================
-- Staff of the gym can expire a stale attempt; staff of another gym cannot.
-- ============================================================================
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000019626","role":"authenticated","gym_id":"00000000-0000-0000-0000-000000019612","app_role":"owner"}', true);
select throws_like(
  $$select expire_stale_member_payments('00000000-0000-0000-0000-000000019645')$$,
  '%permission denied%',
  'staff of another gym cannot expire this gym''s attempts'
);

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-000000019621","role":"authenticated","gym_id":"00000000-0000-0000-0000-000000019611","app_role":"owner"}', true);
select lives_ok(
  $$select expire_stale_member_payments('00000000-0000-0000-0000-000000019645')$$,
  'staff of the gym can expire a stale attempt'
);
reset role;
select is(
  (select status::text from payments where id = '00000000-0000-0000-0000-000000019675'),
  'flagged',
  'the stale attempt staff expired is flagged'
);

-- ============================================================================
-- Anonymous callers have no access.
-- ============================================================================
set local role anon;
select throws_like(
  $$select cancel_pending_payment('00000000-0000-0000-0000-000000019672')$$,
  '%permission denied%',
  'anon cannot call cancel_pending_payment'
);

select * from finish();
rollback;
