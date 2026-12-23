import AsyncStorage from '@react-native-async-storage/async-storage';

import { analyticsClient, dropHeldEvents, holdEventsUntil } from '@/lib/analytics';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';

/** Story 41.3: which identity the SDK carries. The identifier is derived in the database (`analytics_id()`), which answers null
 * while the switch is off. Nothing here sends a property about the person, and nothing throws. */

/** Every identifier from the database starts with this; the SDK's own anonymous ids never do. */
const PREFIX = 'u_';
/** A slow answer must not hold events back for long. */
const TIMEOUT_MS = 3000;
/** The account the SDK's persisted identity belongs to. */
const ACCOUNT_KEY = 'gymos.analytics_account';

type Client = NonNullable<ReturnType<typeof analyticsClient>>;

let current: { userId: string; done: Promise<void> } | null = null;

function resetIfIdentified(client: Client): void {
  // The SDK is persisted, so this also catches an identity from an earlier run of the app.
  if (client.getDistinctId().startsWith(PREFIX)) client.reset();
  void AsyncStorage.removeItem(ACCOUNT_KEY).catch(logFailure);
}

function logFailure(err: unknown): void {
  console.error('[analytics] failed to identify', err);
}

/** True when `work` finished within the limit. */
async function inTime(work: Promise<unknown>): Promise<boolean> {
  return (await withTimeout(work.then(() => true), TIMEOUT_MS)) === true;
}

/** Brings the SDK in line with the signed-in user (null: signed out). A failed read leaves the SDK as it is and is tried again
 * at the next auth event. */
export function syncAnalyticsIdentity(userId: string | null): Promise<void> {
  const client = analyticsClient();
  if (!client) return Promise.resolve();
  if (!userId) {
    if (current) dropHeldEvents();
    current = null;
    // Events raised from here wait for the reset.
    const reset = client.ready().then(() => resetIfIdentified(client));
    const settled = inTime(reset)
      .then((done) => {
        if (!done) dropHeldEvents();
      })
      .catch(logFailure);
    holdEventsUntil(settled);
    return settled;
  }
  if (current?.userId === userId) return current.done;
  if (current) dropHeldEvents();
  const mine = { userId, done: Promise.resolve() };
  current = mine;
  mine.done = (async () => {
    if (!(await inTime(client.ready()))) {
      dropHeldEvents(); // whose identity the SDK holds cannot be checked
      throw new Error('analytics not ready');
    }
    const owner = await AsyncStorage.getItem(ACCOUNT_KEY).catch(() => null);
    if (current !== mine) return;
    // An identity not known to be this account's is dropped before anything is read, so a failed read sends anonymously.
    if (owner !== userId) resetIfIdentified(client);
    const answer = await withTimeout(Promise.resolve(supabase.rpc('analytics_id')), TIMEOUT_MS);
    if (!answer) throw new Error('analytics id timeout');
    const { data, error } = answer;
    if (error) throw error;
    if (current !== mine) return; // signed out or switched while it was being read
    if (!data) return resetIfIdentified(client);
    if (client.getDistinctId() !== data) {
      resetIfIdentified(client);
      client.identify(data);
    }
    await AsyncStorage.setItem(ACCOUNT_KEY, userId).catch(logFailure);
  })().catch((err) => {
    if (current === mine) current = null;
    logFailure(err);
  });
  holdEventsUntil(mine.done);
  return mine.done;
}

/** Follows the session for as long as the app runs, the stored one of a cold start included. Returns the unsubscribe. */
export function startAnalyticsIdentity(): () => void {
  if (!analyticsClient()) return () => {};
  try {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Deferred: calling supabase-js from inside its own auth callback deadlocks.
      setTimeout(() => {
        const userId = session?.user.id ?? null;
        if (userId || event === 'SIGNED_OUT') void syncAnalyticsIdentity(userId);
        else if (event === 'INITIAL_SESSION') {
          // No session at start may only mean an expired token that could not be refreshed offline: the identity stays then.
          void supabase.auth
            .getSession()
            .then(({ data: stored, error }) => (!error && !stored.session ? syncAnalyticsIdentity(null) : undefined))
            .catch(logFailure);
        }
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  } catch (err) {
    logFailure(err);
    return () => {};
  }
}
