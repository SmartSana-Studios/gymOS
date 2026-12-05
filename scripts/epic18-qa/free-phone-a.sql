-- Takes +237 699000001 away from whichever gym holds it, so seed.mjs can give it to "Awaiting Mobile". LOCAL DB ONLY.
-- DESTRUCTIVE: after the Epic 19 or Epic 30-31 seed this deletes phone A (the member and everything recorded for that member).
-- Phone B and the rest of that gym stay. To get phone A back, run that seed again.
begin;
set local session_replication_role = replica;  -- bypass FKs/append-only triggers
do $$
declare ids uuid[]; r record;
begin
  select coalesce(array_agg(m.id), '{}') into ids
    from public.members m join auth.users u on u.id = m.user_id where u.phone = '237699000001';
  for r in select c.conrelid::regclass::text as tbl, a.attname as col from pg_constraint c
           join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[array_length(c.conkey, 1)]
           where c.contype = 'f' and c.confrelid = 'public.members'::regclass and c.confdeltype <> 'n' loop
    execute format('delete from %s where %I = any($1)', r.tbl, r.col) using ids;
  end loop;
  delete from public.members where id = any(ids);
end $$;
commit;

-- Outside replica mode so auth.users cascades (identities, sessions) fire.
begin;
delete from public.device_push_tokens where user_id in (select id from auth.users where phone = '237699000001');
delete from public.users where id in (select id from auth.users where phone = '237699000001');
delete from auth.users where phone = '237699000001';
commit;
