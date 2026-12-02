import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import type { IconName } from '@/constants/icons';
import { radiusTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import type { StatusRole } from '@/lib/themeResolve';

/** Story 36.12 (UX-DR82; DESIGN `notification-icon`): the type icon of a notification row, a 36-pt circle in the status tint of its role with a 20-pt glyph in that role's
 * text colour, never the gym accent. It is decoration: the row's spoken label already names the type, so the circle and its glyph are hidden from assistive technology.
 * Memoised, two primitives and a role in, nothing built per render but the one colour pair. Props only. */
export interface NotificationIconProps {
  icon: IconName;
  role: StatusRole;
}

export const NOTIFICATION_ICON_SIZE = 36;

const styles = StyleSheet.create({
  circle: { width: NOTIFICATION_ICON_SIZE, height: NOTIFICATION_ICON_SIZE, borderRadius: radiusTokens.pill, alignItems: 'center', justifyContent: 'center' },
});

function NotificationIconBase({ icon, role }: NotificationIconProps) {
  const status = useTheme().colors.status[role];
  return (
    <View style={[styles.circle, { backgroundColor: status.tint }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Icon name={icon} size="sm" tint={status.text} />
    </View>
  );
}

export const NotificationIcon = memo(NotificationIconBase);
