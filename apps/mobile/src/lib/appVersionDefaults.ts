import Constants from 'expo-constants';

import { shortVersion } from '@/lib/appVersion';

/** The running app's version ("1.9"), read from the Expo config that app.config.js builds from the root package.json.
 * Story 36.2 places it on Profile as a quiet line; "" when unreadable. */
export function appVersion(): string {
  return shortVersion(Constants.expoConfig?.version);
}
