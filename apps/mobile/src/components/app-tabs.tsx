import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { Platform } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { resolveTabBarStyle } from '@/lib/tabBarStyle';

// Story 34.1: the bar is the real OS-native tab bar (iOS UITabBar, Android Material navigation bar) through `expo-router/unstable-native-tabs`, kept on purpose:
// no custom shape, no raised centre button, no per-tab component, no badge or dot (docs/decisions.md). Every colour comes from `resolveTabBarStyle`
// (lib/tabBarStyle.ts, tested for contrast), so there is no colour literal here. The props below are plain values that follow the theme, the gym accent and the
// language through re-render only: no `key`, so changing theme or language in Profile never remounts the navigator or changes the active tab.
//
// Icons: ten Phosphor PNG template images (Regular, and Fill for the selected tab) exported from `@phosphor-icons/core` at 24 pt (1x, 2x, 3x).
// Story 31.4: five tabs in every state. There is no Progress tab (Progress is a Profile row and a stack route) and the Streak tab is never hidden: it is for
// member engagement, not for gyms, so the bar does not read the engagement gate (a hidden native tab also cannot be navigated to and remounts the navigator).
const PLATFORM = Platform.OS === 'android' ? 'android' : 'ios';

export default function AppTabs() {
  const theme = useTheme();
  const accent = useAccent();
  const { t } = useTranslation();
  const style = resolveTabBarStyle(theme.colors, accent, PLATFORM);

  const home = t('tabs.home');
  const checkIn = t('tabs.checkIn');
  const classes = t('tabs.classes');
  const streak = t('engage.streak.tab');
  const profile = t('tabs.profile');

  return (
    <NativeTabs {...style}>
      <NativeTabs.Trigger name="index" accessibilityLabel={home}>
        <NativeTabs.Trigger.Label>{home}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={{
            default: require('@/assets/images/tabIcons/house.png'),
            selected: require('@/assets/images/tabIcons/house-fill.png'),
          }}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="checkin" accessibilityLabel={checkIn}>
        <NativeTabs.Trigger.Label>{checkIn}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={{
            default: require('@/assets/images/tabIcons/scan.png'),
            selected: require('@/assets/images/tabIcons/scan-fill.png'),
          }}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="classes" accessibilityLabel={classes}>
        <NativeTabs.Trigger.Label>{classes}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={{
            default: require('@/assets/images/tabIcons/calendar-blank.png'),
            selected: require('@/assets/images/tabIcons/calendar-blank-fill.png'),
          }}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="streak" accessibilityLabel={streak}>
        <NativeTabs.Trigger.Label>{streak}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={{
            default: require('@/assets/images/tabIcons/flame.png'),
            selected: require('@/assets/images/tabIcons/flame-fill.png'),
          }}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile" accessibilityLabel={profile}>
        <NativeTabs.Trigger.Label>{profile}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={{
            default: require('@/assets/images/tabIcons/user.png'),
            selected: require('@/assets/images/tabIcons/user-fill.png'),
          }}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
