// Shared helpers for the Epic 38 review set-up kit (scripts/epic38-qa). LOCAL Supabase only, never production.
//
// Importing this module runs the local-database guard first: every script of the kit imports it before it touches anything.
// The database is reached only through the local Supabase container (docker exec supabase_db_gym_os psql), the same way the
// Epic 19 and Epic 30-31 kits do, so there is no database URL to point anywhere else; the guard still refuses to run when
// the dashboard .env.local or an environment variable names a host that is not this machine.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { psql, root, here as epic19Here } from "../epic19-qa/lib.mjs"; // the Epic 19 lib also refuses a non-local dashboard .env.local
import { PHONE_A, PHONE_B } from "../epic19-qa/constants.mjs";

export { psql, root };
export const here = path.dirname(new URL(import.meta.url).pathname);
export const SUSPENDED_GYM = "Epic38 QA Suspended Gym";
export const DB_CONTAINER = "supabase_db_gym_os";

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

/** The host of a URL-ish value, or null when it is not a URL at all. */
export function hostOf(value) {
  try { return new URL(value).hostname; } catch { return null; }
}

/** True for a Docker endpoint on this machine: a Unix socket, a Windows pipe, or a TCP address on a local host. */
export const isLocalDockerEndpoint = (endpoint) => /^(unix|npipe):\/\//.test(endpoint) || (/^tcp:\/\//.test(endpoint) && LOCAL_HOSTS.has(hostOf(endpoint) ?? ""));

/**
 * The database is reached with `docker exec`, so the Docker daemon decides which machine is touched: DOCKER_HOST, DOCKER_CONTEXT and the context chosen
 * with `docker context use` can all point at a remote one. Throws unless the endpoint the CLI would use is local. Returns it.
 */
export function assertLocalDocker() {
  let endpoint = process.env.DOCKER_HOST ?? "";
  if (!endpoint) {
    try {
      // With no name, `context inspect` reads the current context, DOCKER_CONTEXT included. It reads local config only and contacts no daemon.
      endpoint = execFileSync("docker", ["context", "inspect", "-f", "{{.Endpoints.docker.Host}}"], { stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
    } catch {
      throw new Error("refusing to run: the Docker context (DOCKER_CONTEXT or the current one) cannot be read, so the daemon cannot be verified as local");
    }
  }
  if (!isLocalDockerEndpoint(endpoint)) throw new Error("refusing to run: DOCKER_HOST or the Docker context points at a daemon that is not on this machine. This kit never touches production.");
  return endpoint;
}

/** Throws unless every database or API URL this process can see is local. Returns what it checked. */
export function assertLocal() {
  const checked = [];
  const bad = (name, value) => { throw new Error(`refusing to run: ${name} points at ${hostOf(value) ?? "an unreadable value"}, not at the local stack (127.0.0.1 or localhost). This kit never touches production.`); };
  for (const name of ["SUPABASE_URL", "DATABASE_URL", "POSTGRES_URL", "NEXT_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_URL"]) {
    const v = process.env[name];
    if (!v) continue;
    // A phone-tunnel URL (EXPO_PUBLIC_SUPABASE_URL set by start-mobile.sh) is a Cloudflare tunnel to the LOCAL stack, but a script cannot tell it from a hosted URL: refuse it too.
    if (!LOCAL_HOSTS.has(hostOf(v) ?? "")) bad(name, v);
    checked.push(`${name}=${hostOf(v)}`);
  }
  const envFile = path.join(root, "apps/dashboard/.env.local");
  if (!existsSync(envFile)) throw new Error("refusing to run: apps/dashboard/.env.local is missing, so the target database cannot be verified as local");
  const line = readFileSync(envFile, "utf8").split("\n").find((l) => l.startsWith("NEXT_PUBLIC_SUPABASE_URL="));
  const url = line ? line.slice(line.indexOf("=") + 1).trim() : "";
  if (!LOCAL_HOSTS.has(hostOf(url) ?? "")) bad("apps/dashboard/.env.local NEXT_PUBLIC_SUPABASE_URL", url);
  checked.push(`dashboard .env.local=${hostOf(url)}`);
  checked.push(`docker=${assertLocalDocker().split(":")[0]}`);
  try {
    execFileSync("docker", ["inspect", "-f", "{{.State.Running}}", DB_CONTAINER], { stdio: ["ignore", "pipe", "pipe"] });
  } catch {
    throw new Error(`the local database container ${DB_CONTAINER} is not running (start the local Supabase stack first)`);
  }
  checked.push(`database=container ${DB_CONTAINER}`);
  return checked;
}

export const guard = (() => {
  try { return assertLocal(); } catch (e) { console.error(`[epic38-qa] ${e.message}`); process.exit(1); }
})();

/** "A" or "B" from the arguments (default A), and the arguments without it. */
export function takeLetter(args) {
  const i = args.findIndex((a) => /^[AB]$/i.test(a));
  return { letter: i === -1 ? "A" : args[i].toUpperCase(), rest: args.filter((_, j) => j !== i) };
}

export const phoneOf = (letter) => (letter === "B" ? PHONE_B : PHONE_A);

/** Rows of a psql -At query as arrays of columns (columns separated by | in the query). */
export function rows(sql) {
  const out = psql(sql);
  return out ? out.split("\n").map((l) => l.split("|")) : [];
}

/**
 * The phone member's home membership: the row with the phone number whose gym is not the suspended gym this kit creates.
 * Every seed now stores the number with a plus sign (the Epic 18 seed did not until 2026-12-15); both forms are still matched, so a row from an older run is found too.
 */
export function phoneMember(letter) {
  const p = phoneOf(letter);
  const r = rows(`select m.id, m.user_id, m.gym_id, m.name, g.name, g.status
    from public.members m join public.gyms g on g.id = m.gym_id
    where m.phone in ('+${p}', '${p}') and upper(g.name) <> upper('${SUSPENDED_GYM}') and m.deactivated_at is null
    order by m.created_at desc limit 1`);
  if (!r.length) throw new Error(`phone member ${letter} (+${p}) not found: run one of the seeds first (see scripts/epic38-qa/README.md, "Which seed first")`);
  const [id, userId, gymId, name, gymName, gymStatus] = r[0];
  return { id, userId, gymId, name, gymName, gymStatus, phone: `+${p}`, letter };
}

const STATE = path.join(here, ".state.json");
export const readState = () => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {});
export const writeState = (s) => writeFileSync(STATE, JSON.stringify(s, null, 2));

/** Prints the local-only line every script starts with. */
export function banner(what) {
  console.log(`[epic38-qa] ${what}  (local only: ${guard.join(", ")})`);
}
