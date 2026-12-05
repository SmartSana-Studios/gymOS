import { Alert } from 'react-native';

import { clearBadgesCache } from '@/lib/badgesView';
import { clearShown } from '@/lib/celebrationView';
import { supabase } from '@/lib/supabase';
import { clearCachedProgressPayload } from '@/services/progress';
import { clearShieldNotices } from '@/services/shieldNotices';
import { clearCachedWorkoutPlan } from '@/services/workoutPlan';

/** The shape of `i18n.t` the confirm alert needs. */
export type LogOutT = (key: string) => string;

/** Story 37.10: what a screen that shows a spinner while signing out is told. `onStart` runs when the member confirms; `onFailed` runs when the sign-out failed, just before the failure alert. Both optional. */
export interface LogOutOptions {
  onStart?: () => void;
  onFailed?: () => void;
}

/**
 * Story 37.7: the confirm alert and the sign-out sequence of the profile tab, as one shared function (the two gates adopted it in Story 37.10). The alert asks "Log out of GymOS?" with a
 * destructive "Log out" and a "Cancel". Confirming clears the five in-memory and stored caches a different member signing in on the same device must never see (the Progress
 * payload, the shown celebrations, the badges cache, the Shield notices and the workout plan), then signs out through the same call. `onSignedOut` runs only once the sign-out
 * has succeeded (the plan step uses it to send the member back to the language step); a failed sign-out shows the same alert the profile tab shows and calls nothing. Story 37.10: the third argument
 * is additive (a gate shows its button's spinner between `onStart` and the end of the screen, or `onFailed`); with it omitted the sequence is exactly what it was.
 */
export function confirmLogOut(t: LogOutT, onSignedOut?: () => void, options?: LogOutOptions): void {
  Alert.alert(t('profile.logOutConfirmTitle'), undefined, [
    {
      text: t('profile.logOut'),
      style: 'destructive',
      onPress: () => {
        options?.onStart?.();
        clearCachedProgressPayload();
        void clearShown();
        void clearBadgesCache();
        void clearShieldNotices();
        clearCachedWorkoutPlan();
        // supabase-js resolves with `{ error }` for some failures (an offline revoke, for one) and the session stays, so a resolved error takes the same path as a rejection.
        const failed = () => {
          options?.onFailed?.();
          Alert.alert(t('profile.errorSaveFailed'));
        };
        void supabase.auth
          .signOut()
          .then((result) => {
            if (result?.error) failed();
            else onSignedOut?.();
          })
          .catch(failed);
      },
    },
    { text: t('common.cancel'), style: 'cancel' },
  ]);
}
