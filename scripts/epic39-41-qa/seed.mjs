// Epics 39-41 local browser QA seed. LOCAL Supabase only. Run on a database with no gyms; teardown.mjs removes it again.
//   node scripts/epic39-41-qa/seed.mjs
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { admin, psql, must, here } from "../epic19-qa/lib.mjs";

const PW = "QaPass-2026!";
const DAY = 86400000;
const NOW = Date.now();

if (psql("select count(*) from public.gyms") !== "0") throw new Error("the local database already has gyms: run teardown.mjs first");

// Seeded random numbers: two runs give the same shape.
let s = 39;
const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (list) => list[int(0, list.length - 1)];

const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replaceAll("'", "''")}'`);
const ts = (ms) => new Date(ms).toISOString();
const day = (ms) => new Date(ms + 3600e3).toISOString().slice(0, 10); // Africa/Douala, UTC+1

async function login(email, name) {
  const r = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true });
  if (r.error) throw new Error(`${email}: ${r.error.message}`);
  must(await admin.from("users").update({ must_change_password: false, display_name: name }).eq("id", r.data.user.id), email);
  return r.data.user.id;
}

const tier = must(await admin.from("tiers").select("id").ilike("name", "grind").single(), "tier").id;
const city = (name) => psql(`select id from public.cities where country_code = 'CM' and name = '${name}'`);

// joins: members added per month, oldest first. The last entry is the current month.
const GYMS = [
  { key: "atlas", name: "Atlas QA Douala", city: "Douala", months: 14, joins: [14, 10, 9, 11, 8, 10, 12, 9, 8, 11, 13, 9, 10, 6], usd: false },
  { key: "bona", name: "Bonapriso QA", city: "Douala", months: 8, joins: [8, 6, 7, 5, 6, 8, 5, 4], usd: true },
  { key: "mvan", name: "Mvan QA", city: "Yaoundé", months: 3, joins: [9, 7, 6], usd: false },
  { key: "test", name: "Sandbox QA", city: "Douala", months: 6, joins: [4, 3, 3, 3, 2, 2], usd: false },
];
const FIRST = ["Amina", "Boris", "Chloe", "Dieudonne", "Esther", "Franck", "Gisele", "Hugo", "Irene", "Jules", "Karine", "Landry", "Mireille", "Nadine", "Olivier", "Pauline", "Serge", "Therese", "Yannick", "Vanessa"];
const LAST = ["Njoya", "Ekani", "Ndongo", "Fotso", "Kamga", "Tchinda", "Mbarga", "Essomba", "Atangana", "Nkoulou", "Owona", "Tagne", "Fouda", "Mvondo", "Abega", "Kouam"];

const sql = [];
const insert = (table, row) => sql.push(`insert into ${table} (${Object.keys(row).join(", ")}) values (${Object.values(row).map(q).join(", ")});`);
let phone = 0;
const accounts = [];
const users = [];

for (const g of GYMS) {
  const created = NOW - g.months * 30.4 * DAY;
  const gym = must(await admin.from("gyms").insert({
    name: g.name, tier_id: tier, status: "active", default_language: "en", country: "CM", city_id: city(g.city), created_at: ts(created),
  }).select("id").single(), g.name).id;

  const ownerEmail = `owner.${g.key}@qa.test`;
  const ownerId = await login(ownerEmail, `Owner ${g.name}`);
  const owner = must(await admin.from("members").insert({ gym_id: gym, user_id: ownerId, role: "owner", name: `OWNER ${g.key.toUpperCase()}`, created_at: ts(created) }).select("id").single(), "owner").id;
  accounts.push({ email: ownerEmail, gym: g.name, role: "owner" });
  users.push(ownerId);

  const plan = async (name, type, price, currency, duration) => must(await admin.from("plans").insert({
    gym_id: gym, name, plan_type: type, price, currency, billing_interval: "monthly", duration_days: duration,
  }).select("id").single(), name).id;
  const monthly = await plan("Monthly Standard", "monthly", 15000, "XAF", 30);
  const session = await plan("Pay per session", "pay_per_session", 2000, "XAF", null);
  const usd = g.usd ? await plan("Diaspora monthly", "monthly", 30, "USD", 30) : null;

  const pay = (member, sub, amount, currency, purpose, at) => {
    const id = randomUUID();
    insert("public.payments", { id, gym_id: gym, member_id: member, subscription_id: sub, amount, currency, purpose, method: rnd() < 0.55 ? "cash" : "mobile_money", status: "verified", actor_id: ownerId, reason: "QA seed", created_at: ts(at) });
    return id;
  };

  // What the gym pays GymOS, once a month from its third month.
  for (let n = g.months - 2; n >= 0; n -= 1) insert("public.saas_billing_payments", { gym_id: gym, amount: 5000, currency: "XAF", status: "verified", tier_id: tier, billing_interval: "monthly", created_at: ts(NOW - n * 30.4 * DAY - 3600e3) });

  g.joins.forEach((count, index) => {
    const monthsAgo = g.joins.length - 1 - index;
    for (let i = 0; i < count; i += 1) {
      const member = randomUUID(), user = randomUUID();
      users.push(user);
      const joined = Math.max(created + DAY, Math.min(NOW - int(1, 5) * DAY, NOW - monthsAgo * 30.4 * DAY - int(0, 25) * DAY));
      const isSession = rnd() < 0.18;
      const isUsd = !isSession && usd && rnd() < 0.12;
      phone += 1;
      sql.push(`insert into auth.users (id) values (${q(user)});`);
      insert("public.users", { id: user });
      insert("public.members", { id: member, gym_id: gym, user_id: user, role: "member", name: `${pick(FIRST)} ${pick(LAST)}`.toUpperCase(), phone: `+2376000${String(phone).padStart(5, "0")}`, join_date: day(joined), created_at: ts(joined), registration_fee_settled_at: ts(joined) });
      insert("public.member_preferences", { member_id: member, gym_id: gym });

      let activeUntil = 0;
      if (isSession) {
        insert("public.subscriptions", { gym_id: gym, member_id: member, plan_id: session, status: "active", start_date: day(joined), created_at: ts(joined) });
        activeUntil = NOW;
      } else {
        pay(member, null, 5000, "XAF", "registration_fee", joined);
        let start = joined;
        for (;;) {
          const end = start + 30 * DAY;
          const sub = randomUUID();
          const renews = rnd() < 0.8;
          const comesBack = !renews && rnd() < 0.2;
          const next = renews ? end + int(0, 2) * DAY : end + int(20, 45) * DAY;
          const goesOn = (renews || comesBack) && next < NOW - DAY;
          const status = end > NOW ? "active" : goesOn || NOW - end > 7 * DAY ? "expired" : "grace_period";
          insert("public.subscriptions", { id: sub, gym_id: gym, member_id: member, plan_id: isUsd ? usd : monthly, status, start_date: day(start), expiry_date: day(end), created_at: ts(start) });
          const payment = pay(member, sub, isUsd ? 30 : 15000, isUsd ? "USD" : "XAF", "subscription", start);
          if (rnd() < 0.02) insert("public.refunds", { gym_id: gym, payment_id: payment, amount: isUsd ? 10 : 5000, currency: isUsd ? "USD" : "XAF", reason: "QA seed refund", actor_id: ownerId, created_at: ts(Math.min(NOW - 3600e3, start + 2 * DAY)) });
          activeUntil = end;
          if (!goesOn) break;
          start = next;
        }
      }

      // Visits. A few never come; some stop 16 to 50 days ago although they are still members.
      if (rnd() < 0.06) continue;
      const stopped = rnd() < 0.15 ? NOW - int(16, 50) * DAY : NOW;
      const until = Math.min(stopped, activeUntil + 2 * DAY, NOW);
      const habit = 0.12 + rnd() * 0.4;
      for (let t = joined; t < until; t += DAY) {
        const weekday = new Date(t).getUTCDay();
        if (rnd() > habit * (weekday === 0 ? 0.3 : weekday === 6 ? 0.8 : 1)) continue;
        const hour = rnd() < 0.3 ? int(6, 8) : rnd() < 0.65 ? int(17, 20) : int(9, 16);
        const at = Date.parse(`${day(t)}T${String(hour).padStart(2, "0")}:${String(int(0, 59)).padStart(2, "0")}:00+01:00`);
        if (at > NOW - 3600e3 || at < joined) continue;
        insert("public.attendance_events", { gym_id: gym, member_id: member, checked_in_at: ts(at), checked_out_at: ts(at + int(40, 90) * 60e3), checkout_type: "manual", visit_day: day(at), created_at: ts(at) });
        if (isSession) {
          const p = pay(member, null, 2000, "XAF", "session", at - 5 * 60e3);
          insert("public.guest_sessions", { gym_id: gym, member_id: member, payment_id: p, usable_until: ts(at + 7 * DAY), consumed_at: ts(at), validity_mode: "whole_day", covered_kind: "day", covered_day: day(at), created_at: ts(at - 5 * 60e3) });
        }
      }
    }
  });
}

// History is written with triggers off: these rows stand for months that already happened.
psql(`begin; set local session_replication_role = replica;
${sql.join("\n").replaceAll(/insert into public\.users \(id\) values \(('[^']+')\);/g, "insert into public.users (id) values ($1) on conflict (id) do nothing;")}
commit;`);

const superEmail = "superadmin@qa.test";
const superId = await login(superEmail, "QA Super Admin");
psql(`update public.users set is_super_admin = true where id = '${superId}'`);
users.push(superId);
accounts.unshift({ email: superEmail, gym: "(platform)", role: "super admin" });

psql("select private.refresh_platform_monthly_usage()");
writeFileSync(path.join(here, "../epic39-41-qa/.seeded.json"), JSON.stringify({ users }));
console.table(accounts);
console.log(`Password for every account: ${PW}`);
console.log(psql(`select g.name || ': ' || (select count(*) from public.members m where m.gym_id = g.id and m.role = 'member') || ' members, '
  || (select count(*) from public.payments p where p.gym_id = g.id) || ' payments, ' || (select count(*) from public.attendance_events a where a.gym_id = g.id) || ' visits' from public.gyms g order by g.created_at`));
