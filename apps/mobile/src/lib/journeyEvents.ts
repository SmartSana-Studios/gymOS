import {
  ANALYTICS_EVENT,
  type AnalyticsEventName,
  type AnalyticsEventProperties,
} from '@gymos/types';

import { captureEvent } from '@/lib/analytics';
import { NEW_RENEWAL_TALLY, renewalStep, type RenewalSignal, type RenewalTally } from '@/lib/journeyRules';
import { supabase } from '@/lib/supabase';

/** Story 41.2: the member journey events. Each call is fire and forget: nothing here throws, and no action waits for it. */

let lastGymId: string | null = null;

/** The active gym, from the stored session. Offline with an expired token the library (auth-js 2.110.7) tries to refresh it and
 * answers with no session and an error: the gym last read while the app was open is used then. None has been read after a cold
 * start in that state, and the event is dropped. */
async function currentGymId(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  const payload = data.session?.access_token.split('.')[1];
  if (!payload) {
    if (!error) lastGymId = null; // signed out
    return lastGymId;
  }
  const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { gym_id?: unknown };
  lastGymId = typeof claims.gym_id === 'string' ? claims.gym_id : null;
  return lastGymId;
}

type Extra<E extends AnalyticsEventName> = Omit<AnalyticsEventProperties[E], 'gymId'>;

/** Sends one journey event with the gym. Without a gym nothing is sent. */
export async function trackJourney<E extends AnalyticsEventName>(event: E, ...[extra]: keyof Extra<E> extends never ? [] : [Extra<E>]): Promise<void> {
  try {
    const gymId = await currentGymId();
    if (!gymId) return;
    captureEvent(event, { ...extra, gymId } as unknown as AnalyticsEventProperties[E]);
  } catch {
    // Analytics never affects the action.
  }
}

// The payment ids below stay on the phone: they only stop one payment being counted twice (Realtime and the poll both report it).
const renewals = new Map<string, RenewalTally>();

/** Something was learnt about a renewal payment: how it ended, or how a request to cancel it went (lib/journeyRules.ts). */
export function trackRenewal(paymentId: string, signal: RenewalSignal): void {
  const { tally, send } = renewalStep(renewals.get(paymentId) ?? NEW_RENEWAL_TALLY, signal);
  renewals.set(paymentId, tally);
  if (send === 'completed') void trackJourney(ANALYTICS_EVENT.RENEWAL_COMPLETED);
  else if (send) void trackJourney(ANALYTICS_EVENT.RENEWAL_FAILED, { reason: send });
}

/** "Used" means the share sheet was opened and closed again. The OS does not say whether anything was sent. */
export function trackShareUsed(): void {
  void trackJourney(ANALYTICS_EVENT.SHARE_USED);
}
