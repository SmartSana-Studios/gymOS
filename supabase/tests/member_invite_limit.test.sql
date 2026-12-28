-- Member app invite limit (migration 0207): 3 per member per hour, service role only.
begin;
select plan(9);

insert into tiers (id, name, monthly_price, annual_price, member_cap) values
  ('00000000-0000-0000-0000-000000207301', 'Invite Tier', 5000, 50000, 30);
insert into gyms (id, name, tier_id, capacity) values
  ('00000000-0000-0000-0000-000000207001', 'Invite Gym A', '00000000-0000-0000-0000-000000207301', 30),
  ('00000000-0000-0000-0000-000000207002', 'Invite Gym B', '00000000-0000-0000-0000-000000207301', 30);
insert into auth.users (id, email, email_confirmed_at)
select ('00000000-0000-0000-0000-0000002072' || n)::uuid, 'inv207-' || n || '@x.example', now()
from unnest(array['01', '02']) n;
insert into members (id, gym_id, user_id, role, name) values
  ('00000000-0000-0000-0000-000000207101', '00000000-0000-0000-0000-000000207001', '00000000-0000-0000-0000-000000207201', 'member', 'One'),
  ('00000000-0000-0000-0000-000000207102', '00000000-0000-0000-0000-000000207001', '00000000-0000-0000-0000-000000207202', 'member', 'Two');

create or replace function pg_temp.claim(member text, gym text default '00000000-0000-0000-0000-000000207001')
returns timestamptz language sql as $f$ select public.claim_member_invite(gym::uuid, member::uuid) $f$;

select is(pg_temp.claim('00000000-0000-0000-0000-000000207101'), null, 'first send allowed');
select is(pg_temp.claim('00000000-0000-0000-0000-000000207101'), null, 'second send allowed');
select is(pg_temp.claim('00000000-0000-0000-0000-000000207101'), null, 'third send allowed');
select is(pg_temp.claim('00000000-0000-0000-0000-000000207101'), now() + interval '1 hour', 'fourth refused, with the time of the next one');
select is(pg_temp.claim('00000000-0000-0000-0000-000000207102'), null, 'the limit is per member');

update private.member_invite_sends set sent_at = now() - interval '1 hour'
where member_id = '00000000-0000-0000-0000-000000207101';
select is(pg_temp.claim('00000000-0000-0000-0000-000000207101'), null, 'allowed again after an hour');

select throws_like(
  $$ select pg_temp.claim('00000000-0000-0000-0000-000000207101', '00000000-0000-0000-0000-000000207002') $$,
  '%not found%', 'a member of another gym is refused');
select ok(not has_function_privilege('authenticated', 'public.claim_member_invite(uuid, uuid)', 'execute'), 'app users cannot call it');
select ok(has_function_privilege('service_role', 'public.claim_member_invite(uuid, uuid)', 'execute'), 'the server can');

select * from finish();
rollback;
