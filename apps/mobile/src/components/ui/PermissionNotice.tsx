import { memo } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { openSettingsSafely } from '@/lib/openSettings';

/**
 * Story 32.10 (UX-DR148; EXPERIENCE "Permission denied"): the inline line a
 * denied permission shows, the same pattern for the camera and for photos. A
 * 20-pt `lock-simple` glyph in `text-secondary`, one sentence in `body-small`
 * (the screen's own copy: what is needed and why) and an "Open settings"
 * tertiary action (`checkin.openSettings`). The action opens the system
 * settings for the app unless the screen passes its own handler. Neutral, not a
 * warning: a denied permission is the member's choice.
 */
export interface PermissionNoticeProps {
  message: string;
  /** Replaces the default (`Linking.openSettings()`). */
  onOpenSettings?: () => void;
}

const styles = StyleSheet.create({
  block: { gap: spacingTokens['2'] },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['3'] },
  glyph: { paddingTop: 2 },
  message: { flex: 1 },
  action: { alignSelf: 'flex-start' },
});

function openSystemSettings(): void {
  // Story 34.8: a rejected openSettings() is swallowed (Epic 32 closure item 2), not left unhandled.
  void openSettingsSafely(() => Linking.openSettings());
}

function PermissionNoticeBase({ message, onOpenSettings }: PermissionNoticeProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.block}>
      <View style={styles.line}>
        <View style={styles.glyph}>
          <Icon name="lock-simple" size="sm" color="text-secondary" />
        </View>
        <Text variant="body-small" themeColor="textSecondary" style={styles.message}>
          {message}
        </Text>
      </View>
      <View style={styles.action}>
        <Button label={t('checkin.openSettings')} variant="tertiary" size="compact" onPress={onOpenSettings ?? openSystemSettings} />
      </View>
    </View>
  );
}

export const PermissionNotice = memo(PermissionNoticeBase);
