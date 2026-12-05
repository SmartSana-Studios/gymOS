-- Epic 18 local QA: wipes the "Epic18 QA Gym" and its accounts. LOCAL DB ONLY.
-- Safe on its own while another QA world is up: +237 699000001 (shared with the Epic 19 and Epic 30-31 kits) is removed only when it belongs to no other gym.
-- seed.mjs runs this and then free-phone-a.sql, which takes that number away from whichever gym holds it.
begin;
set local session_replication_role = replica;  -- bypass FKs/append-only triggers
do $$
declare g uuid; t text;
begin
  -- Gym names are upper-cased since migration 0159; a broken earlier run can leave more than one.
  for g in select id from public.gyms where upper(name) = upper('Epic18 QA Gym') loop
    for t in select c.conrelid::regclass::text from pg_constraint c
             join pg_attribute a on a.attrelid=c.conrelid and a.attname='gym_id'
             where c.contype='f' and c.confrelid='public.gyms'::regclass loop
      execute format('delete from %s where gym_id = $1', t) using g;
    end loop;
    delete from public.gyms where id = g;
  end loop;
  -- Every gym gets a GymOS Support proxy user; with FKs bypassed above the gym delete leaves it behind (pgTAP then counts more proxies than gyms).
  delete from auth.users where id in (select u.id from public.users u where u.is_support_proxy and not exists (select 1 from public.gyms x where x.id = u.support_proxy_gym_id));
  delete from public.users u where u.is_support_proxy and not exists (select 1 from public.gyms x where x.id = u.support_proxy_gym_id);
end $$;
commit;

-- Outside replica mode so auth.users cascades (identities, sessions) fire.
begin;
create temporary table epic18_accounts on commit drop as
  select a.id from auth.users a
  where a.email like '%@epic18qa.test' or a.phone like '237671800%'
     or (a.phone = '237699000001' and not exists (select 1 from public.members m where m.user_id = a.id));
-- A development build registers a push token, and that foreign key does not cascade.
delete from public.device_push_tokens where user_id in (select id from epic18_accounts);
delete from public.users where id in (select id from epic18_accounts);
delete from auth.users where id in (select id from epic18_accounts);
-- orphans left by an earlier partial run
delete from auth.identities where user_id not in (select id from auth.users);
commit;
