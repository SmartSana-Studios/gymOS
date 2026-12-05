// Put a phone member in a review state that no earlier kit scripts (EXPERIENCE Flow 23). LOCAL Supabase only.
//   node scripts/epic38-qa/states.mjs expiring [A|B]        subscription expiring_soon, expiry in 3 days
//   node scripts/epic38-qa/states.mjs grace [A|B]           subscription grace_period, expiry yesterday (inside the gym's grace window)
//   node scripts/epic38-qa/states.mjs active [A|B]          subscription active, 30 days left (back from expiring, grace, expired or no plan)
//   node scripts/epic38-qa/states.mjs noplan [A|B]          no subscription at all
//   node scripts/epic38-qa/states.mjs onboarded [A|B]       skip onboarding: goal, experience and name filled, onboarding_completed_at set (the seeds leave both phone members NOT onboarded)
//   node scripts/epic38-qa/states.mjs fresh [A|B] named|unnamed   back to not onboarded (unnamed also clears the display name: onboarding starts at the profile step)
//   node scripts/epic38-qa/states.mjs suspended on|off [A|B]      the member's gym is suspended (the gate) / restored
//   node scripts/epic38-qa/states.mjs suspend-in-place on|off [A|B]   suspend the gym the phone is ALREADY signed in to, for the neutral wording on MA-10, MA-16, MA-26, MA-17, MA-30 (README)
// A = +237 699000001, B = +237 670000001 (the only two numbers with a test OTP, 123456). Run a seed first (README).
import { psql, rows, takeLetter, phoneMember, banner, SUSPENDED_GYM } from "./lib.mjs";

const usage = "usage: states.mjs expiring|grace|active|noplan|onboarded [A|B]  |  fresh [A|B] named|unnamed  |  suspended on|off [A|B]  |  suspend-in-place on|off [A|B]";
const [state, ...args] = process.argv.slice(2);
const { letter, rest } = takeLetter(args);
if (!state) { console.error(usage); process.exit(2); }
banner(`states ${state} ${letter} ${rest.join(" ")}`.trim());

const m = phoneMember(letter);
const q = (s) => s.replace(/'/g, "''");
const subs = () => rows(`select s.status, s.start_date, s.expiry_date, p.name from public.subscriptions s join public.plans p on p.id = s.plan_id where s.member_id = '${m.id}' order by s.created_at desc`);
const show = (label, list) => console.log(`${label}: ${list.length ? list.map((r) => r.join(" | ")).join("; ") : "(none)"}`);

/** A plan with a duration in the member's gym: the lifecycle job only dates subscriptions of those. */
function datedPlan() {
  const r = rows(`select id, name, duration_days from public.plans where gym_id = '${m.gymId}' and plan_type <> 'pay_per_session' and duration_days is not null
    order by (lower(name) = 'monthly standard') desc, created_at limit 1`);
  if (!r.length) {
    const have = rows(`select name, plan_type from public.plans where gym_id = '${m.gymId}'`).map((x) => x.join(":")).join(", ") || "none";
    throw new Error(`gym "${m.gymName}" has no plan with a duration (plans: ${have}); run the epic19 or epic30-31 seed, which creates "Monthly Standard"`);
  }
  return { id: r[0][0], name: r[0][1], days: Number(r[0][2]) };
}

/** Sets the member's latest subscription (or creates one) to a dated plan with the given status and expiry expression. */
function setSubscription(status, expirySql) {
  const p = datedPlan();
  show(`before (${m.name}, ${m.gymName})`, subs());
  psql(`begin;
update public.subscriptions set plan_id = '${p.id}', status = '${status}', start_date = (${expirySql}) - ${p.days}, expiry_date = (${expirySql})
 where id = (select id from public.subscriptions where member_id = '${m.id}' order by created_at desc limit 1);
insert into public.subscriptions (gym_id, member_id, plan_id, status, start_date, expiry_date)
 select '${m.gymId}', '${m.id}', '${p.id}', '${status}', (${expirySql}) - ${p.days}, (${expirySql})
 where not exists (select 1 from public.subscriptions where member_id = '${m.id}');
commit;`);
  show("after", subs());
  console.log(`plan "${p.name}" (${p.days} days)`);
}

const profile = () => rows(`select m.onboarding_completed_at, m.goal, m.experience_level, u.display_name from public.members m join public.users u on u.id = m.user_id where m.id = '${m.id}'`)[0];
const profileLine = ([done, goal, level, name]) => `onboarding_completed_at=${done || "null"} goal=${goal || "null"} experience_level=${level || "null"} display_name=${name || "null"}`;

switch (state) {
  case "expiring": {
    // run_subscription_lifecycle_job: expiring_soon is an expiry date in the next 7 days; 3 is inside the window and not the N-01 (+7) or N-02 (+1) day.
    setSubscription("expiring_soon", "current_date + 3");
    console.log(`Phone ${letter} (${m.phone}) is now EXPIRING: Home shows the expiring chip and Renew as the hero action. Pull to refresh or reopen the app.`);
    break;
  }
  case "grace": {
    const grace = Number(psql(`select grace_period_days from public.gyms where id = '${m.gymId}'`));
    if (!(grace >= 1)) throw new Error(`gym "${m.gymName}" has grace_period_days ${grace}: a grace window needs at least 1 day`);
    // The job expires a row when expiry_date + grace_period_days < today, so an expiry of yesterday is inside the window for any grace of 1 or more.
    setSubscription("grace_period", "current_date - 1");
    console.log(`Phone ${letter} (${m.phone}) is now in GRACE (gym grace window ${grace} day(s), expired yesterday): Home shows the grace chip, Renew and a quieter Check in. Pull to refresh or reopen the app.`);
    break;
  }
  case "active": {
    setSubscription("active", "current_date + 30");
    console.log(`Phone ${letter} (${m.phone}) is now ACTIVE with 30 days left.`);
    break;
  }
  case "noplan": {
    show(`before (${m.name}, ${m.gymName})`, subs());
    psql(`begin;
update public.payments set subscription_id = null where subscription_id in (select id from public.subscriptions where member_id = '${m.id}');
delete from public.subscriptions where member_id = '${m.id}';
commit;`);
    show("after", subs());
    console.log(`Phone ${letter} (${m.phone}) now has NO PLAN (any payment of theirs keeps its row but no longer points at a subscription). Use "states.mjs active ${letter}" to give a plan back.`);
    break;
  }
  case "onboarded": {
    console.log(`before: ${profileLine(profile())}`);
    psql(`begin;
update public.members set onboarding_completed_at = coalesce(onboarding_completed_at, now()), goal = coalesce(goal, 'build_muscle'), experience_level = coalesce(experience_level, 'beginner') where id = '${m.id}';
update public.users set display_name = coalesce(display_name, '${q(m.name)}') where id = '${m.userId}';
commit;`);
    console.log(`after:  ${profileLine(profile())}`);
    console.log(`Phone ${letter} (${m.phone}) is now ONBOARDED: signing in lands on Home (or a gate). Sign out and in again if the app is open.`);
    break;
  }
  case "fresh": {
    const mode = rest.find((a) => a === "named" || a === "unnamed");
    if (!mode) { console.error("usage: states.mjs fresh [A|B] named|unnamed"); process.exit(2); }
    console.log(`before: ${profileLine(profile())}`);
    psql(`begin;
update public.members set onboarding_completed_at = null, goal = null, experience_level = null where id = '${m.id}';
${mode === "unnamed"
    ? `update public.users set display_name = null where id = '${m.userId}';`
    : `update public.users set display_name = coalesce(display_name, '${q(m.name)}') where id = '${m.userId}';`}
commit;`);
    console.log(`after:  ${profileLine(profile())}`);
    console.log(`Phone ${letter} (${m.phone}) is now NOT ONBOARDED, ${mode}. Sign out and in again on the phone, enter OTP 123456: the code screen goes to ${mode === "named" ? "the goal step (MA-06)" : "the profile step (MA-05)"}.`);
    break;
  }
  case "suspended": {
    const mode = rest.find((a) => a === "on" || a === "off");
    if (!mode) { console.error("usage: states.mjs suspended on|off [A|B]"); process.exit(2); }
    const have = rows(`select g.id, g.status from public.gyms g where upper(g.name) = upper('${SUSPENDED_GYM}')`)[0];
    if (mode === "on") {
      // Route proven in a rolled-back transaction (docs/decisions.md, 2026-12-03): a gym INSERTED already suspended stays suspended; a later
      // gyms.status UPDATE is silently reverted by a trigger, so the member is added to a second gym that is suspended at insert, and that gym is made
      // the user's active gym (the sign-in token's gym_id follows users.active_gym_id). The QA gym itself is untouched, so the other phone stays active.
      const already = rows(`select 1 from public.members mm join public.gyms g on g.id = mm.gym_id where mm.user_id = '${m.userId}' and upper(g.name) = upper('${SUSPENDED_GYM}') and mm.deactivated_at is null`).length > 0;
      psql(`begin;
insert into public.gyms (name, tier_id, status, default_language)
 select '${SUSPENDED_GYM}', tier_id, 'suspended', default_language from public.gyms where id = '${m.gymId}'
 on conflict do nothing;
-- The gate shows the gym's logo, and the suspended gym has no staff to upload one: it carries the home gym's current logo (none when that gym has none).
update public.gyms set logo_url = (select logo_url from public.gyms where id = '${m.gymId}') where upper(name) = upper('${SUSPENDED_GYM}');
insert into public.members (gym_id, user_id, role, name, phone, onboarding_completed_at, registration_fee_settled_at)
 select sg.id, '${m.userId}', 'member', '${q(m.name)}', '${m.phone}', now(), now()
 from public.gyms sg where upper(sg.name) = upper('${SUSPENDED_GYM}')
   and not exists (select 1 from public.members x where x.gym_id = sg.id and x.user_id = '${m.userId}' and x.deactivated_at is null);
update public.users set active_gym_id = (select id from public.gyms where upper(name) = upper('${SUSPENDED_GYM}')) where id = '${m.userId}';
commit;`);
      const g = rows(`select id, status from public.gyms where upper(name) = upper('${SUSPENDED_GYM}')`)[0];
      const claim = psql(`select (public.custom_access_token_hook(jsonb_build_object('user_id', '${m.userId}', 'claims', jsonb_build_object('aal', 'aal1'))) -> 'claims' ->> 'gym_id')`);
      console.log(`${already ? "already in place, nothing new" : "done"}: gym "${SUSPENDED_GYM}" (${g[0]}) has status ${g[1]}; ${m.name} is a member of it and it is their active gym.`);
      console.log(`The sign-in token for this user now carries gym_id ${claim}${claim === g[0] ? " (the suspended gym)" : " (NOT the suspended gym: the gate will not show)"}.`);
      console.log(`Phone ${letter} (${m.phone}) is now in a SUSPENDED gym: MA-32. Sign out and in again on the phone (the gym is part of the token). Undo: states.mjs suspended off ${letter}.`);
    } else {
      if (!have) { console.log("nothing to restore: the suspended gym does not exist."); break; }
      psql(`begin;
update public.users set active_gym_id = '${m.gymId}' where id = '${m.userId}';
delete from public.members where user_id = '${m.userId}' and gym_id = '${have[0]}';
commit;`);
      // The gym is shared by the two phone members: remove it (and the support proxy user every gym gets) only when nobody is left in it.
      const left = Number(psql(`select count(*) from public.members where gym_id = '${have[0]}'`));
      if (left === 0) {
        psql(`begin;
set local session_replication_role = replica;
do $$
declare t text; g uuid := '${have[0]}';
begin
  for t in select c.conrelid::regclass::text from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attname = 'gym_id'
           where c.contype = 'f' and c.confrelid = 'public.gyms'::regclass loop
    execute format('delete from %s where gym_id = $1', t) using g;
  end loop;
  delete from public.gyms where id = g;
  delete from auth.users where id in (select u.id from public.users u where u.is_support_proxy and not exists (select 1 from public.gyms x where x.id = u.support_proxy_gym_id));
  delete from public.users u where u.is_support_proxy and not exists (select 1 from public.gyms x where x.id = u.support_proxy_gym_id);
end $$;
commit;`);
        console.log(`restored: ${m.name} is back in "${m.gymName}" and the suspended gym was removed.`);
      } else {
        console.log(`restored: ${m.name} is back in "${m.gymName}". The suspended gym stays because ${left} other member(s) are still in it (run states.mjs suspended off ${letter === "A" ? "B" : "A"} too).`);
      }
      console.log("Sign out and in again on the phone.");
    }
    break;
  }
  case "suspend-in-place": {
    const mode = rest.find((a) => a === "on" || a === "off");
    if (!mode) { console.error("usage: states.mjs suspend-in-place on|off [A|B]"); process.exit(2); }
    // A plain status update is silently reverted by a trigger (see "suspended" above), so triggers are off for this one local statement. The sign-in token
    // does not change: the phone stays on the screen it is on and meets the server's refusal at its next action. The root guard moves it to MA-32 at its next
    // session refresh (a sign-in, a token refresh within the hour, or a force-quit and reopen).
    psql(`begin;
set local session_replication_role = replica;
update public.gyms set status = '${mode === "on" ? "suspended" : "active"}' where id = '${m.gymId}';
commit;`);
    const now = psql(`select status from public.gyms where id = '${m.gymId}'`);
    console.log(`gym "${m.gymName}" status: ${m.gymStatus} -> ${now} (every account of this gym is affected, both phones included)`);
    console.log(mode === "on"
      ? `Do NOT sign out or force-quit. Do the one action on the screen already open (README "Suspended wording inside the app"), then: states.mjs suspend-in-place off ${letter}.`
      : "If the phone moved to the suspended gate meanwhile, force-quit and reopen it.");
    break;
  }
  default:
    console.error(usage);
    process.exit(2);
}
