// Removes the Epics 39-41 QA data from the LOCAL database. Run before scripts/ci-local.sh or any pgTAP run.
//   node scripts/epic39-41-qa/teardown.mjs
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { psql, here } from "../epic19-qa/lib.mjs";

const file = path.join(here, "../epic39-41-qa/.seeded.json");
const seeded = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")).users : [];

psql(`begin; set local session_replication_role = replica;
create temp table qa_gyms on commit drop as select id from public.gyms where upper(name) in ('ATLAS QA DOUALA', 'BONAPRISO QA', 'MVAN QA', 'SANDBOX QA');
create temp table qa_users on commit drop as
  select user_id as id from public.members where gym_id in (select id from qa_gyms)
  union select id from public.users where support_proxy_gym_id in (select id from qa_gyms)
  ${seeded.length ? `union select id::uuid from unnest(array[${seeded.map((i) => `'${i}'`).join(",")}]) id` : ""};
do $$
declare t record;
begin
  for t in select c.table_schema s, c.table_name n from information_schema.columns c join information_schema.tables x using (table_schema, table_name)
           where c.column_name = 'gym_id' and c.table_schema in ('public', 'private') and x.table_type = 'BASE TABLE'
  loop execute format('delete from %I.%I where gym_id in (select id from qa_gyms)', t.s, t.n); end loop;
end $$;
delete from public.gyms where id in (select id from qa_gyms);
delete from public.users where id in (select id from qa_users);
delete from auth.identities where user_id in (select id from qa_users);
delete from auth.sessions where user_id in (select id from qa_users);
delete from auth.mfa_factors where user_id in (select id from qa_users);
delete from auth.users where id in (select id from qa_users);
commit;`);
psql("select private.refresh_platform_monthly_usage()");
rmSync(file, { force: true });
console.log("QA data removed:", psql("select (select count(*) from public.gyms) || ' gyms, ' || (select count(*) from public.users) || ' users left'"));
