-- Epic 19 local QA: wipes the "Epic19 QA Gym" (+ its second tenant) and their accounts. LOCAL DB ONLY.
begin;
set local session_replication_role = replica;  -- bypass FKs/append-only triggers
do $$
declare g uuid; t text;
begin
  for g in select id from public.gyms where upper(name) in ('EPIC19 QA GYM', 'EPIC19 QA OTHER GYM', 'EPIC38 QA SUSPENDED GYM') loop
    for t in select c.conrelid::regclass::text from pg_constraint c
             join pg_attribute a on a.attrelid=c.conrelid and a.attname='gym_id'
             where c.contype='f' and c.confrelid='public.gyms'::regclass loop
      execute format('delete from %s where gym_id = $1', t) using g;
    end loop;
    delete from public.gyms where id = g;
  end loop;
  -- The two phone-testable numbers are shared with the Epic 18 QA seed: drop any member row
  -- (any gym) that points at them so the user rows below can go.
  delete from public.members where user_id in (
    select id from auth.users where phone in ('237699000001', '237670000001'));
  -- Every gym gets a GymOS Support proxy user (users.support_proxy_gym_id, ON DELETE CASCADE); with FKs bypassed above the gym delete leaves it behind, and
  -- support_proxy_actor.test.sql (pgTAP) then counts more proxies than gyms. Drop every proxy whose gym is gone, and its auth row.
  delete from auth.users where id in (select u.id from public.users u where u.is_support_proxy and not exists (select 1 from public.gyms g where g.id = u.support_proxy_gym_id));
  delete from public.users u where u.is_support_proxy and not exists (select 1 from public.gyms g where g.id = u.support_proxy_gym_id);
end $$;
commit;

begin;
-- A development build registers a push token, and that foreign key does not cascade.
delete from public.device_push_tokens where user_id in (select id from auth.users
  where email like '%@epic19qa.test' or phone like '237671900%' or phone like '237671901%'
     or phone in ('237699000001', '237670000001'));
delete from public.users where id in (select id from auth.users
  where email like '%@epic19qa.test' or phone like '237671900%' or phone like '237671901%'
     or phone in ('237699000001', '237670000001'));
delete from auth.users
  where email like '%@epic19qa.test' or phone like '237671900%' or phone like '237671901%'
     or phone in ('237699000001', '237670000001');
delete from auth.identities where user_id not in (select id from auth.users);
commit;
