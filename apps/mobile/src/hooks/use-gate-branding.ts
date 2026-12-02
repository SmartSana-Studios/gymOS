import { useCallback, useEffect, useRef, useState } from 'react';

import { useOnForeground } from '@/hooks/use-on-foreground';
import { useSession } from '@/hooks/use-session';
import { gateIdentity, gateIdentityShown, type GateIdentityView } from '@/lib/gateIdentity';
import { getGymBranding, type GymBranding } from '@/services/milestones';

/**
 * Story 37.9 (FR-261, UX-DR184, UX-DR207): the gym's name and logo for a gate screen (MA-31 and MA-32). The one read is `getGymBranding(gymId)`: the member's own gym
 * row through the member's own signed-in session, the same row and columns (`name`, `logo_url`) Home and the celebration already read, so nothing is shown to anyone
 * who could not see it today. No migration, no policy, no RPC, no anonymous read. It builds no cache of its own: the branding cache of Story 32.6 and 34.5 lives
 * inside `GymAccentColorProvider`, which is off at the gates (a gym's colour never shows on a gate), and `getGymBranding` remembers the last good name per gym.
 *
 * A result belongs to the gym id it was read for, so a result for another gym, or one that arrives after the screen is gone, is never shown. A read that returned
 * nothing (offline on a cold start) is tried again when the app returns to the foreground, and only while nothing is shown, so a good result is never replaced by a
 * failed one. It never throws and never reports a failure: with nothing read the block is simply empty.
 */
export function useGateBranding(): GateIdentityView {
  const { gymId } = useSession();
  const [read, setRead] = useState<{ gymId: string; branding: GymBranding } | null>(null);
  const [attempt, setAttempt] = useState(0);

  const identity = gateIdentity(read !== null && read.gymId === gymId ? read.branding : null);
  const shown = gateIdentityShown(identity);

  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  });
  const retry = useCallback(() => {
    if (!shownRef.current) setAttempt((count) => count + 1);
  }, []);
  useOnForeground(retry);

  useEffect(() => {
    if (!gymId) return;
    let cancelled = false;
    void getGymBranding(gymId).then((branding) => {
      if (!cancelled) setRead({ gymId, branding });
    });
    return () => {
      cancelled = true;
    };
  }, [gymId, attempt]);

  return identity;
}
