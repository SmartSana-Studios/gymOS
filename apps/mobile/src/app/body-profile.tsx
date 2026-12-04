import { Redirect, useLocalSearchParams } from 'expo-router';

import BodyProfileScreen from '@/app/onboarding/body-profile';

/** MA-27 opened from the Profile row (`?from=profile`): the same screen as the optional step after sign-up, on a route of the onboarded group. The `onboarding` group is closed
 * to a member whose sign-up is finished, so a push to the step itself landed on Home (found 2026-12-04). A bare link would draw the sign-up version, blank, whose Save erases the
 * saved values and whose Skip never ends for a finished member, so it goes to Profile. */
export default function BodyProfileRoute() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  if (from !== 'profile') return <Redirect href="/profile" />;
  return <BodyProfileScreen />;
}
