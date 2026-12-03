// Change the phone member's gym for the review extras. LOCAL Supabase only.
//   node scripts/epic38-qa/gym.mjs colour pale|dark|reset [A|B]   gyms.primary_color #FFF3B0 (very pale), #12122E (very dark) or the original
//   node scripts/epic38-qa/gym.mjs classes none|restore [A|B]     hide / bring back the gym's upcoming class sessions (the Classes empty state)
// After a colour change force-quit and reopen the app: the gym branding is cached on the phone.
import { psql, takeLetter, phoneMember, banner, readState, writeState } from "./lib.mjs";

const usage = "usage: gym.mjs colour pale|dark|reset [A|B]  |  classes none|restore [A|B]";
const [what, mode, ...args] = process.argv.slice(2);
const { letter } = takeLetter(args);
if (!what || !mode) { console.error(usage); process.exit(2); }
banner(`gym ${what} ${mode} ${letter}`);

const m = phoneMember(letter);
const FIXTURES = { pale: "#FFF3B0", dark: "#12122E" };
// A recognisable moment in the past: a cancelled_at that no real cancellation can have, so "restore" undoes exactly what "none" did and nothing else.
const SENTINEL = "2000-01-01 00:00:00+00";

switch (what) {
  case "colour": {
    const current = psql(`select coalesce(primary_color, '') from public.gyms where id = '${m.gymId}'`);
    const state = readState();
    if (mode === "pale" || mode === "dark") {
      // Remember the colour from before the first change, per gym (a re-seed makes a new gym id, so a stale note is never applied to a new gym).
      if (!state.colour || state.colour.gymId !== m.gymId) state.colour = { gymId: m.gymId, original: Object.values(FIXTURES).includes(current) ? "" : current };
      writeState(state);
      psql(`update public.gyms set primary_color = '${FIXTURES[mode]}' where id = '${m.gymId}'`);
    } else if (mode === "reset") {
      const note = state.colour && state.colour.gymId === m.gymId ? state.colour : null;
      // No note: the seeds leave the colour NULL, so a fixture colour goes back to NULL and any other colour is left alone.
      const target = note ? note.original : Object.values(FIXTURES).includes(current) ? "" : null;
      if (target === null) { console.log(`gym "${m.gymName}" colour is ${current || "(none)"}: not one of the two fixtures and nothing remembered, left alone.`); break; }
      psql(`update public.gyms set primary_color = ${target ? `'${target}'` : "null"} where id = '${m.gymId}'`);
      delete state.colour;
      writeState(state);
    } else { console.error(usage); process.exit(2); }
    const now = psql(`select coalesce(primary_color, '(none)') from public.gyms where id = '${m.gymId}'`);
    console.log(`gym "${m.gymName}" primary_color: ${current || "(none)"} -> ${now}`);
    console.log("Force-quit and reopen the app on the phone: the branding is cached.");
    break;
  }
  case "classes": {
    const upcoming = (cond) => Number(psql(`select count(*) from public.class_sessions where gym_id = '${m.gymId}' and scheduled_at > now() and ${cond}`));
    const total = Number(psql(`select count(*) from public.class_sessions where gym_id = '${m.gymId}'`));
    if (mode === "none") {
      // The Classes list (list_bookable_class_sessions) shows upcoming sessions that are not cancelled. Cancelling with the sentinel is reversible and leaves
      // bookings, attendance and reminder history intact, which deleting the sessions would not.
      const n = Number(psql(`with c as (update public.class_sessions set cancelled_at = timestamptz '${SENTINEL}' where gym_id = '${m.gymId}' and scheduled_at > now() and cancelled_at is null returning 1) select count(*) from c`));
      console.log(`gym "${m.gymName}": ${n} upcoming class session(s) hidden (of ${total} sessions in all); ${upcoming("cancelled_at is null")} bookable now.`);
    } else if (mode === "restore") {
      const n = Number(psql(`with c as (update public.class_sessions set cancelled_at = null where gym_id = '${m.gymId}' and cancelled_at = timestamptz '${SENTINEL}' returning 1) select count(*) from c`));
      console.log(`gym "${m.gymName}": ${n} class session(s) brought back; ${upcoming("cancelled_at is null")} upcoming and bookable now.`);
    } else { console.error(usage); process.exit(2); }
    console.log("Pull to refresh Classes on the phone.");
    break;
  }
  default:
    console.error(usage);
    process.exit(2);
}
