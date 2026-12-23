/** Story 41.3: which identity the browser SDK carries. The identifier is derived in the database (`analytics_id()`), which answers
 * null while the switch is off and for Support and Super Admin. Nothing here sends a property about the person. */
import type { PostHog } from "posthog-js";
import { mayBeSupport } from "./analytics-session";

/** Every identifier from the database starts with this; the SDK's own anonymous ids never do. */
const PREFIX = "u_";
/** "<account> <identifier, or empty for none>": what the last read said, and for which account. It is how another account is noticed
 * when the sign-out was never seen (a server-side sign-out), and lets a page view go without waiting for the read. */
const ACCOUNT_KEY = "gymos.analytics_account";
/** A slow answer must not hold page views back for long. */
const TIMEOUT_MS = 3000;
/** A failed read is not repeated at every page view. */
const RETRY_AFTER_MS = 5 * 60_000;

type Identity = Pick<PostHog, "get_distinct_id" | "identify" | "reset">;

let current: { account: string; id?: string | null; failedAt?: number; done: Promise<void> } | null = null;

const isIdentified = (posthog: Identity) => String(posthog.get_distinct_id()).startsWith(PREFIX);

function resetIfIdentified(posthog: Identity): void {
  if (isIdentified(posthog)) posthog.reset();
  window.localStorage.removeItem(ACCOUNT_KEY);
}

function withTimeout<T>(promise: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("analytics id timeout")), TIMEOUT_MS);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/** Brings the SDK in line with the session's claims: reset on sign-out or another account, identified for a member or staff user.
 * Never rejects. A failed read leaves the visitor anonymous (or as already confirmed for this account) and is tried again later. */
export function syncIdentity(posthog: Identity, claims: Record<string, unknown> | null, readId: () => Promise<string | null>): Promise<void> {
  try {
    const account = claims && !mayBeSupport(claims) && typeof claims.sub === "string" ? claims.sub : null;
    if (!account) {
      current = null;
      resetIfIdentified(posthog);
      return Promise.resolve();
    }
    if (current?.account === account) {
      // Another tab may have reset the SDK since.
      const lost = !!current.id && posthog.get_distinct_id() !== current.id;
      const retry = current.failedAt !== undefined && Date.now() - current.failedAt >= RETRY_AFTER_MS;
      if (!lost && !retry) return current.done;
    }
    const [storedAccount, storedId] = (window.localStorage.getItem(ACCOUNT_KEY) ?? "").split(" ");
    if (storedAccount !== account) resetIfIdentified(posthog);
    // The SDK already is what the last read said for this account: do not hold the view back, the tab may close first.
    const known = storedAccount === account && (storedId ? posthog.get_distinct_id() === storedId : !isIdentified(posthog));
    const mine: NonNullable<typeof current> = { account, done: Promise.resolve() };
    current = mine;
    const read = withTimeout(readId())
      .then((id) => {
        if (current !== mine) return; // signed out or switched while it was being read
        mine.id = id;
        if (!id) resetIfIdentified(posthog);
        else if (posthog.get_distinct_id() !== id) {
          resetIfIdentified(posthog);
          posthog.identify(id);
        }
        window.localStorage.setItem(ACCOUNT_KEY, `${account} ${id ?? ""}`);
      })
      .catch((err) => {
        if (current === mine) mine.failedAt = Date.now();
        console.error("[analytics] failed to identify", err);
      });
    if (!known) mine.done = read;
    return mine.done;
  } catch (err) {
    console.error("[analytics] failed to identify", err);
    return Promise.resolve();
  }
}
