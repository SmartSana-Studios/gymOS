// Story 41.3: scripts/analytics-delete-person.mjs against a fake network. Nothing here reaches PostHog or Supabase.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run } from '../analytics-delete-person.mjs';

const USER = '00000000-0000-0000-0000-000000413101';
const ENV = {
  SUPABASE_URL: 'https://db.test',
  SUPABASE_SERVICE_ROLE_KEY: 'fake-service',
  POSTHOG_API_HOST: 'https://ph.test/',
  POSTHOG_PROJECT_ID: '7',
  POSTHOG_PERSONAL_API_KEY: 'fake-personal',
};

async function call(args, { env = ENV, persons = [{ id: 'p1' }], deletion = { persons_queued_for_deletion: 1 }, status = {}, identifier = 'u_abc' } = {}) {
  const requests = [];
  const output = [];
  const fetchFn = async (url, init) => {
    requests.push({ url, method: init.method ?? 'GET', body: init.body, headers: init.headers });
    const step = url.includes('/rpc/') ? 'id' : url.includes('bulk_delete') ? 'delete' : 'find';
    const body = { id: identifier, find: { results: persons }, delete: deletion }[step];
    return new Response(JSON.stringify(body), { status: status[step] ?? (step === 'delete' ? 202 : 200) });
  };
  const code = await run(args, env, { fetchFn, log: (line) => output.push(line), error: (line) => output.push(line) });
  assert.ok(!output.join(' ').includes('fake-'), 'no key is printed');
  return { code, requests, output: output.join('\n') };
}

const deletes = (requests) => requests.filter((r) => r.url.includes('bulk_delete'));

test('dry run by default: says what it would do and deletes nothing', async () => {
  const { code, requests, output } = await call(['--user', USER]);
  assert.equal(code, 0);
  assert.match(output, /Dry run: would delete the person u_abc/);
  assert.equal(deletes(requests).length, 0);
  assert.equal(requests[1].url, 'https://ph.test/api/projects/7/persons/?distinct_id=u_abc');
});

test('--apply deletes the person and their events', async () => {
  const { code, requests, output } = await call(['--user', USER, '--apply']);
  assert.equal(code, 0);
  assert.match(output, /Deleted the person u_abc/);
  const [sent] = deletes(requests);
  assert.equal(sent.method, 'POST');
  assert.deepEqual(JSON.parse(sent.body), { distinct_ids: ['u_abc'], delete_events: true, delete_recordings: true });
  assert.equal(sent.headers.Authorization, 'Bearer fake-personal');
});

test('person absent: says none found', async () => {
  const { code, requests, output } = await call(['--user', USER, '--apply'], { persons: [] });
  assert.equal(code, 0);
  assert.match(output, /No person found/);
  assert.match(output, /does not prove there are no events.*distinct_id = u_abc/);
  assert.equal(deletes(requests).length, 0);
});

test('no key: refuses before any request', async () => {
  const { code, requests, output } = await call(['--user', USER, '--apply'], { env: { ...ENV, POSTHOG_PERSONAL_API_KEY: '' } });
  assert.equal(code, 1);
  assert.match(output, /Refusing: not set in the environment: POSTHOG_PERSONAL_API_KEY/);
  assert.equal(requests.length, 0);
});

test('a bad or missing account is refused', async () => {
  for (const args of [[], ['--user', 'jean'], ['--apply'], ['--user', USER, '--force']]) {
    const { code, requests } = await call(args);
    assert.equal(code, 1);
    assert.equal(requests.length, 0);
  }
});

test('an unknown account is refused', async () => {
  const { code, requests, output } = await call(['--user', USER, '--apply'], { identifier: null });
  assert.equal(code, 1);
  assert.match(output, /there is no account/);
  assert.equal(requests.length, 1);
});

test('plain http and ingestion hosts are refused before any request; localhost may use http', async () => {
  for (const change of [{ POSTHOG_API_HOST: 'http://ph.test' }, { SUPABASE_URL: 'http://db.test' }, { POSTHOG_API_HOST: 'https://eu.i.posthog.com' }, { POSTHOG_API_HOST: 'eu.posthog.com' }]) {
    const { code, requests } = await call(['--user', USER, '--apply'], { env: { ...ENV, ...change } });
    assert.equal(code, 1, JSON.stringify(change));
    assert.equal(requests.length, 0);
  }
  const local = await call(['--user', USER], { env: { ...ENV, SUPABASE_URL: 'http://127.0.0.1:54321' } });
  assert.equal(local.code, 0);
});

test('a failure exits non-zero', async () => {
  for (const options of [
    { status: { id: 401 } },
    { status: { find: 403 } },
    { status: { delete: 500 } },
    { deletion: { persons_queued_for_deletion: 0 } },
    { deletion: { persons_queued_for_deletion: 1, deletion_errors: [{ step: 'events' }] } },
  ]) {
    const { code, output } = await call(['--user', USER, '--apply'], options);
    assert.equal(code, 1, JSON.stringify(options));
    assert.doesNotMatch(output, /^Deleted/m);
  }
});
