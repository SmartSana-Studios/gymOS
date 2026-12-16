import { useEffect, useState } from 'react';

/** How long a Tara request must have waited before the member may cancel it and pay from another number. The database refuses a cancel any earlier, and expires the request
 * itself at ten minutes (migration 0196). */
export const CANCEL_AFTER_MS = 5 * 60_000;

/** Milliseconds until the request created at `sinceMs` (epoch ms) is five minutes old: 0 or less when it already is, `null` when the time is unknown. */
export function msUntilCancelReady(sinceMs: number | null, nowMs: number): number | null {
  if (sinceMs === null || Number.isNaN(sinceMs)) return null;
  return sinceMs + CANCEL_AFTER_MS - nowMs;
}

/** True once the request created at `sinceMs` is five minutes old. `null` (nothing is being watched, or the time is unknown) is never ready. */
export function usePaymentCancelReady(sinceMs: number | null): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const remaining = msUntilCancelReady(sinceMs, Date.now());
    if (remaining === null) {
      setReady(false);
      return;
    }
    if (remaining <= 0) {
      setReady(true);
      return;
    }
    setReady(false);
    const timer = setTimeout(() => setReady(true), remaining);
    return () => clearTimeout(timer);
  }, [sinceMs]);

  return ready;
}
