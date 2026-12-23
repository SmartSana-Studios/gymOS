-- Story 41.3: the pseudonymous analytics identifier (migration 0206).
begin;
select plan(25);

create or replace function pg_temp.claims(uid text, aal text default 'aal1') returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', '{"sub":"' || uid || '","role":"authenticated","aal":"' || aal || '"}', true);
end $f$;
-- The id the caller gets, asked as the authenticated role.
create or replace function pg_temp.id_of(uid text, aal text default 'aal1') returns text language plpgsql as $f$
declare v text;
begin
  perform pg_temp.claims(uid, aal);
  set local role authenticated;
  v := public.analytics_id();
  reset role;
  return v;
end $f$;

insert into tiers (id, name, monthly_price, annual_price, member_cap) values
  ('00000000-0000-0000-0000-000000413301', 'Id Tier', 5000, 50000, 30);
insert into gyms (id, name, tier_id, capacity) values
  ('00000000-0000-0000-0000-000000413001', 'Id Gym A', '00000000-0000-0000-0000-000000413301', 30),
  ('00000000-0000-0000-0000-000000413002', 'Id Gym B', '00000000-0000-0000-0000-000000413301', 30);
insert into auth.users (id, email, email_confirmed_at)
select ('00000000-0000-0000-0000-0000004131' || n)::uuid, 'id413-' || n || '@x.example', now()
from unnest(array['01', '02', '03', '04', '05', '06', '07']) n;
update users set is_super_admin = true where id = '00000000-0000-0000-0000-000000413104';
insert into private.support_accounts (user_id, activated_at) values ('00000000-0000-0000-0000-000000413103', now());
insert into members (gym_id, user_id, role, name, deactivated_at) values
  ('00000000-0000-0000-0000-000000413001', '00000000-0000-0000-0000-000000413101', 'member', 'Two Gyms', null),
  ('00000000-0000-0000-0000-000000413002', '00000000-0000-0000-0000-000000413101', 'member', 'Two Gyms', null),
  ('00000000-0000-0000-0000-000000413001', '00000000-0000-0000-0000-000000413102', 'owner', 'Owner', null),
  ('00000000-0000-0000-0000-000000413001', '00000000-0000-0000-0000-000000413103', 'member', 'Support', null),
  ('00000000-0000-0000-0000-000000413001', '00000000-0000-0000-0000-000000413104', 'member', 'Admin', null),
  ('00000000-0000-0000-0000-000000413001', '00000000-0000-0000-0000-000000413105', 'member', 'Gone', now()),
  -- A current member elsewhere with a past support membership, and no support account: only the role keeps it out.
  ('00000000-0000-0000-0000-000000413001', '00000000-0000-0000-0000-000000413107', 'member', 'Was Support', null),
  ('00000000-0000-0000-0000-000000413002', '00000000-0000-0000-0000-000000413107', 'support', 'Was Support', now());

select is((select enabled from private.analytics_identity), false, 'the switch ships off');
select is((select length(secret) from private.analytics_identity), 32, 'a 32-byte secret was generated in the database');
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413101'), null, 'switch off: no identifier');

update private.analytics_identity set enabled = true;

select matches(pg_temp.id_of('00000000-0000-0000-0000-000000413101'), '^u_[0-9a-f]{64}$', 'a member gets a random-looking identifier');
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413101'), pg_temp.id_of('00000000-0000-0000-0000-000000413101'),
  'the same user gets the same identifier (one for all gyms)');
select isnt(pg_temp.id_of('00000000-0000-0000-0000-000000413101'), pg_temp.id_of('00000000-0000-0000-0000-000000413102'),
  'two users get different identifiers');
select ok(position('000000413101' in pg_temp.id_of('00000000-0000-0000-0000-000000413101')) = 0, 'the user id is not readable in it');
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413103'), null, 'a support account gets none');
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413107'), null, 'a support-role membership gets none');
-- The gym's support proxy actor (0141), created with the gym.
select isnt((select id from users where support_proxy_gym_id = '00000000-0000-0000-0000-000000413001' and is_support_proxy), null, 'the gym has a support proxy');
select is(pg_temp.id_of((select id::text from users where support_proxy_gym_id = '00000000-0000-0000-0000-000000413001')), null,
  'a support proxy gets none');
select is(public.analytics_id_for_deletion((select id from users where support_proxy_gym_id = '00000000-0000-0000-0000-000000413001')), null,
  'deletion has none for a support proxy');
select is(public.analytics_id_for_deletion('00000000-0000-0000-0000-000000413101'), pg_temp.id_of('00000000-0000-0000-0000-000000413101'),
  'deletion looks for the same identifier the user sends');
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413102', 'aal2'), null, 'a second-factor session gets none');
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413104'), null, 'the Super Admin gets none');
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413105'), null, 'a deactivated membership only: none');
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413106'), null, 'a user of no gym gets none');

select set_config('request.jwt.claims', '', true);
select is(public.analytics_id(), null, 'no user: null, not an error');
select ok(not has_function_privilege('anon', 'public.analytics_id()', 'execute'), 'anon cannot call it');
select ok(not has_function_privilege('authenticated', 'public.analytics_id_for_deletion(uuid)', 'execute')
          and not has_function_privilege('anon', 'public.analytics_id_for_deletion(uuid)', 'execute'),
  'no client can ask for another account''s identifier');
select ok(not has_table_privilege('anon', 'private.analytics_identity', 'select')
          and not has_table_privilege('authenticated', 'private.analytics_identity', 'select')
          and not has_table_privilege('service_role', 'private.analytics_identity', 'select'),
  'no app role can read the secret');
select ok(not has_function_privilege('authenticated', 'private.analytics_id_of(uuid)', 'execute')
          and not has_function_privilege('service_role', 'private.analytics_id_of(uuid)', 'execute'),
  'no app role can call the derivation itself');

update private.analytics_identity set enabled = false;
select is(pg_temp.id_of('00000000-0000-0000-0000-000000413101'), null, 'switched off again: none');
select matches(public.analytics_id_for_deletion('00000000-0000-0000-0000-000000413101'), '^u_[0-9a-f]{64}$',
  'deletion still finds the identifier with the switch off');
select is(public.analytics_id_for_deletion('00000000-0000-0000-0000-000000413999'), null, 'an unknown account has none');

select * from finish();
rollback;
