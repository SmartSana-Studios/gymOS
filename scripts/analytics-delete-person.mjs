#!/usr/bin/env node
// Story 41.3: delete one account's analytics data (the person and their events) from PostHog. Part of account deletion:
// docs/runbooks/analytics.md section 8.
//
//   node scripts/analytics-delete-person.mjs --user <public.users.id>           dry run (the default): says what it would do
//   node scripts/analytics-delete-person.mjs --user <public.users.id> --apply   deletes
//
// Environment (never written to a file in the repository):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   to derive the account's identifier in the database
//   POSTHOG_API_HOST        https://eu.posthog.com or https://us.posthog.com (not the *.i.posthog.com ingestion host)
//   POSTHOG_PROJECT_ID      the number in the project's address
//   POSTHOG_PERSONAL_API_KEY   scopes person:read and person:write
//
// API: GET /api/projects/:id/persons/?distinct_id=, POST /api/projects/:id/persons/bulk_delete/ (posthog.com/docs/api/persons).
import { pathToFileURL } from 'node:url';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REQUIRED = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'POSTHOG_API_HOST', 'POSTHOG_PROJECT_ID', 'POSTHOG_PERSONAL_API_KEY'];
const USAGE = 'Usage: node scripts/analytics-delete-person.mjs --user <user id> [--apply]';

class Refusal extends Error {}

function parseArgs(argv) {
  let user = null;
  let apply = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--apply') apply = true;
    else if (argv[i] === '--user') user = argv[++i];
    else throw new Refusal(`Unknown argument: ${argv[i]}\n${USAGE}`);
  }
  if (!user || !UUID.test(user)) throw new Refusal(USAGE);
  return { user, apply };
}

/** Both addresses receive a key: https only, except on this machine. */
function checkUrl(name, value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Refusal(`Refusing: ${name} is not an address.`);
  }
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
    throw new Refusal(`Refusing: ${name} must use https.`);
  }
  return url;
}

async function requestJson(fetchFn, what, url, init) {
  const response = await fetchFn(url, { ...init, signal: AbortSignal.timeout(30_000) });
  // The body is not printed: it can echo the request.
  if (!response.ok) throw new Refusal(`${what} failed: HTTP ${response.status}`);
  return response.json();
}

/** Returns the exit code. */
export async function run(argv, env, { fetchFn = fetch, log = console.log, error = console.error } = {}) {
  try {
    const { user, apply } = parseArgs(argv);
    const missing = REQUIRED.filter((name) => !env[name]);
    if (missing.length) throw new Refusal(`Refusing: not set in the environment: ${missing.join(', ')}. Nothing was deleted.`);

    checkUrl('SUPABASE_URL', env.SUPABASE_URL);
    if (checkUrl('POSTHOG_API_HOST', env.POSTHOG_API_HOST).hostname.includes('.i.')) {
      throw new Refusal('Refusing: POSTHOG_API_HOST is an ingestion host (.i.). Use https://eu.posthog.com or https://us.posthog.com.');
    }
    const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
    const identifier = await requestJson(fetchFn, 'Reading the identifier', `${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/analytics_id_for_deletion`, {
      method: 'POST',
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_user_id: user }),
    });
    if (identifier === null) throw new Refusal(`Refusing: there is no account ${user}. Nothing was deleted.`);
    if (typeof identifier !== 'string' || !identifier.startsWith('u_')) throw new Refusal('The database returned no identifier.');

    const persons = `${env.POSTHOG_API_HOST.replace(/\/$/, '')}/api/projects/${encodeURIComponent(env.POSTHOG_PROJECT_ID)}/persons`;
    const headers = { Authorization: `Bearer ${env.POSTHOG_PERSONAL_API_KEY}`, 'Content-Type': 'application/json' };

    const found = await requestJson(fetchFn, 'Looking up the person', `${persons}/?distinct_id=${encodeURIComponent(identifier)}`, { headers });
    if (!Array.isArray(found.results)) throw new Refusal('Looking up the person returned an unexpected answer.');
    if (found.results.length === 0) {
      log(
        `No person found in PostHog for ${identifier}. Nothing was deleted. This does not prove there are no events: ` +
          `in PostHog, open Activity (or SQL) and filter on distinct_id = ${identifier}.`,
      );
      return 0;
    }
    if (!apply) {
      log(`Dry run: would delete the person ${identifier} and all their events from PostHog project ${env.POSTHOG_PROJECT_ID}. Add --apply to do it.`);
      return 0;
    }

    const result = await requestJson(fetchFn, 'Deleting the person', `${persons}/bulk_delete/`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ distinct_ids: [identifier], delete_events: true, delete_recordings: true }),
    });
    const accepted = (result.persons_queued_for_deletion ?? 0) + (result.persons_deleted ?? 0);
    if (result.deletion_errors?.length || accepted < 1) {
      throw new Refusal(`PostHog did not delete the person (queued or deleted: ${accepted}, errors: ${result.deletion_errors?.length ?? 0}). Run it again.`);
    }
    log(`Deleted the person ${identifier} from PostHog; their events are removed by PostHog in the background.`);
    return 0;
  } catch (err) {
    error(err instanceof Refusal ? err.message : `Failed: ${err.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2), process.env);
}
