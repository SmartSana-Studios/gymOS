import { Alert } from 'react-native';

import { clearBadgesCache } from '@/lib/badgesView';
import { clearShown } from '@/lib/celebrationView';
import { supabase } from '@/lib/supabase';
import { clearCachedProgressPayload } from '@/services/progress';
import { clearShieldNotices } from '@/services/shieldNotices';
import { clearCachedWorkoutPlan } from '@/services/workoutPlan';

/** The shape of `i18n.t` the confirm alert needs. */
export type LogOutT = (key: string) => string;

/**
 * Story 37.7: the confirm alert and the sign-out sequence of the profile tab, as one shared function (the gates adopt it in Story 37.10). The alert asks "Log out of GymOS?" with a
 * destructive "Log out" and a "Cancel". Confirming clears the five in-memory and stored caches a different member signing in on the same device must never see (the Progress
 * payload, the shown celebrations, the badges cache, the Shield notices and the workout plan), then signs out through the same call. `onSignedOut` runs only once the sign-out
 * has succeeded (the plan step uses it to send the member back to the language step); a failed sign-out shows the same alert the profile tab shows and calls nothing.
 */
export function confirmLogOut(t: LogOutT, onSignedOut?: () => void): void {
  Alert.alert(t('profile.logOutConfirmTitle'), undefined, [
    {
      text: t('profile.logOut'),
      style: 'destructive',
      onPress: () => {
        clearCachedProgressPayload();
        void clearShown();
        void clearBadgesCache();
        void clearShieldNotices();
        clearCachedWorkoutPlan();
        void supabase.auth
          .signOut()
          .then(() => onSignedOut?.())
          .catch(() => Alert.alert(t('profile.errorSaveFailed')));
      },
    },
    { text: t('common.cancel'), style: 'cancel' },
  ]);
}
