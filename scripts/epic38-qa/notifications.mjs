// Fill the phone member's notification history (MA-25) so the type icons N-01 to N-08, the unread badge and the scroll container can be reviewed. LOCAL Supabase only.
//   node scripts/epic38-qa/notifications.mjs [A|B] en|fr [count] [clear]
// Replaces the member's whole history with 12 rows (or `count` rows, 1 to 60; 50 is the screen's cap, where it shows its cap note), a mix of read and unread,
// spread over about 9 days (10 more days per further lap of 12), with titles and bodies in the chosen language. The wording is the wording the real senders write
// (migrations 0084, 0191 and private.send_push_notification). `clear` only empties the history.
import { psql, takeLetter, phoneMember, banner } from "./lib.mjs";

const usage = "usage: notifications.mjs [A|B] en|fr [count 1-60] [clear]";
const { letter, rest } = takeLetter(process.argv.slice(2));
const lang = rest.find((a) => a === "en" || a === "fr");
if (!lang) { console.error(usage); process.exit(2); }
const clear = rest.includes("clear");
const countArg = rest.find((a) => /^\d+$/.test(a));
const count = countArg === undefined ? 12 : Number(countArg);
if (count < 1 || count > 60) { console.error(usage); process.exit(2); }
banner(`notifications ${letter} ${lang}${countArg ? ` ${count}` : ""}${clear ? " clear" : ""}`);

const m = phoneMember(letter);
const q = (s) => s.replace(/'/g, "''");
const gym = m.gymName;
const reminder = (need) => psql(`select title || '|' || body from private.engagement_reminder_text('${lang}', ${need})`).split("|");

const en = {
  "N-01": ["Membership expiring — 7 days", `Your ${gym} membership expires in 7 days.`],
  "N-02": ["Membership expiring — 1 day", `Your ${gym} membership expires tomorrow.`],
  "N-03": ["Membership expired", `Your ${gym} membership has expired. Renew to restore access.`],
  "N-04": ["Payment confirmed", `Your payment of 15000 XAF to ${gym} was confirmed.`],
  "N-05": ["Payment failed", `Your payment to ${gym} could not be completed. Please try again or contact the front desk.`],
  "N-06": ["Your gym is quiet right now", `It's a great time to train at ${gym} — occupancy is low.`],
  "N-07": ["Class reminder", 'Your class "QA Boxing" starts in 60 minutes.'],
};
const fr = {
  "N-01": ["Abonnement bientôt expiré — 7 jours", `Votre abonnement à ${gym} expire dans 7 jours.`],
  "N-02": ["Abonnement bientôt expiré — 1 jour", `Votre abonnement à ${gym} expire demain.`],
  "N-03": ["Abonnement expiré", `Votre abonnement à ${gym} a expiré. Renouvelez-le pour rétablir votre accès.`],
  "N-04": ["Paiement confirmé", `Votre paiement de 15000 XAF à ${gym} a été confirmé.`],
  "N-05": ["Échec du paiement", `Votre paiement à ${gym} n'a pas pu être effectué. Veuillez réessayer ou contacter la réception.`],
  "N-06": ["Votre salle est calme en ce moment", `C'est le moment idéal pour vous entraîner à ${gym} — l'affluence est faible.`],
  "N-07": ["Rappel de cours", 'Votre cours « QA Boxing » commence dans 60 minutes.'],
};
const text = lang === "fr" ? fr : en;

// [type, hours ago, read]. Five unread, newest first, so the badge reads 5 and the list needs a scroll on a small phone.
const PLAN = [
  ["N-08", 2, false], ["N-04", 20, false], ["N-07", 26, false], ["N-01", 50, true], ["N-02", 74, true], ["N-06", 76, false],
  ["N-05", 98, true], ["N-03", 122, true], ["N-08", 146, false], ["N-07", 170, true], ["N-04", 194, true], ["N-06", 218, true],
];

const before = Number(psql(`select count(*) from public.notifications where member_id = '${m.id}'`));
let added = 0;
const values = Array.from({ length: count }, (_, i) => {
  const [type, h, read] = PLAN[i % PLAN.length];
  const hours = h + 240 * Math.floor(i / PLAN.length); // each further lap of the 12 rows is 10 days older
  const [title, body] = type === "N-08" ? reminder(hours < 100 ? 2 : 1) : text[type];
  added += 1;
  return `('${m.id}', '${m.gymId}', '${type}', '${q(title)}', '${q(body)}', now() - interval '${hours} hours', ${read ? `now() - interval '${hours - 1} hours'` : "null"})`;
});
psql(`begin;
delete from public.notifications where member_id = '${m.id}';
${clear ? "" : `insert into public.notifications (member_id, gym_id, type, title, body, created_at, read_at) values\n${values.join(",\n")};`}
commit;`);
if (clear) added = 0;
const after = psql(`select count(*) || ' rows, ' || count(*) filter (where read_at is null) || ' unread, types ' || coalesce(string_agg(distinct type, ' ' order by type), '-') from public.notifications where member_id = '${m.id}'`);
console.log(`member ${m.name} (${m.phone}, ${gym}): removed ${before} earlier row(s), added ${added} in ${lang === "fr" ? "French" : "English"}; now ${after}.`);
console.log("Open Notifications from the Home bell (pull to refresh if it was already open): the bell badge reads the unread count.");
