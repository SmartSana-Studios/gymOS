import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';

import { createThemePreferenceStore } from '@/lib/themePreference';

/**
 * Story 32.5: the production wiring. AsyncStorage for the stored choice,
 * `Appearance.setColorScheme` so keyboards, native alerts and the native tab
 * bar follow the app theme. The one read starts when this module loads (the
 * first import of the scheme provider), in parallel with the session and font
 * loads the root gate already waits for.
 */
export const themePreferenceStore = createThemePreferenceStore(
  {
    getItem: (key) => AsyncStorage.getItem(key),
    setItem: (key, value) => AsyncStorage.setItem(key, value),
  },
  (override) => Appearance.setColorScheme(override),
);

void themePreferenceStore.load();
