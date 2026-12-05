import { Image } from 'expo-image';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { PermissionNotice } from '@/components/ui/PermissionNotice';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { LOG_ENTRY_PHOTO_ERROR_KEYS, LOG_ENTRY_PHOTO_SIZE, type LogEntryPhotoError } from '@/lib/logEntryForm';

/**
 * Story 36.3 (UX-DR84, UX-DR148; EXPERIENCE "Log entry sheet", Photo): the photo field of the Log entry sheet, props only (it holds no picker, no service and no state;
 * the sheet owns `openPhotoPicker` and the photo URI). A visible "Photo" label above; with no photo a compact secondary "Add photo"; with one, a 72 pt thumbnail (`sm`
 * radius) with "Change photo" and "Remove photo" as compact tertiary buttons, beside it or, above 130% font scale (`stacked`), under it. A denied permission is the
 * shared neutral `PermissionNotice` with "Open settings"; a photo that is too large or failed to upload is one inline line with a `warning-circle` and words.
 */
export interface LogEntryPhotoFieldProps {
  photoUri: string | null;
  error: LogEntryPhotoError | null;
  /** Above 130% font scale: the actions go under the thumbnail. */
  stacked: boolean;
  /** Opens the picker, for adding and for changing. */
  onPick: () => void;
  onRemove: () => void;
}

const styles = StyleSheet.create({
  field: { gap: spacingTokens['2'] },
  start: { alignSelf: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'] },
  rowStacked: { flexDirection: 'column', alignItems: 'flex-start' },
  actions: { alignItems: 'flex-start', flexShrink: 1 },
  thumb: { width: LOG_ENTRY_PHOTO_SIZE, height: LOG_ENTRY_PHOTO_SIZE, borderRadius: radiusTokens.sm },
  errorLine: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['2'] },
  errorIcon: { paddingTop: 2 },
  errorText: { flex: 1 },
});

function LogEntryPhotoFieldBase({ photoUri, error, stacked, onPick, onRemove }: LogEntryPhotoFieldProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text variant="label">{t('progress.logEntry.photoLabel')}</Text>
      {photoUri ? (
        <View style={stacked ? [styles.row, styles.rowStacked] : styles.row}>
          <Image source={{ uri: photoUri }} style={styles.thumb} contentFit="cover" accessible accessibilityLabel={t('progress.logEntry.photoAdded')} />
          <View style={styles.actions}>
            <Button label={t('progress.logEntry.changePhoto')} variant="tertiary" size="compact" onPress={onPick} />
            <Button label={t('progress.logEntry.removePhoto')} variant="tertiary" size="compact" onPress={onRemove} />
          </View>
        </View>
      ) : (
        <View style={styles.start}>
          <Button label={t('progress.logEntry.addPhoto')} variant="secondary" size="compact" onPress={onPick} />
        </View>
      )}
      {error === 'permission_denied' ? <PermissionNotice message={t(LOG_ENTRY_PHOTO_ERROR_KEYS.permission_denied)} /> : null}
      {error === 'too_large' || error === 'upload_failed' ? (
        <View style={styles.errorLine} accessibilityLiveRegion="polite">
          <View style={styles.errorIcon}>
            <Icon name="warning-circle" size="sm" color="status-danger-text" />
          </View>
          <Text variant="body-small" style={[styles.errorText, { color: theme.colors.status.danger.text }]}>
            {t(LOG_ENTRY_PHOTO_ERROR_KEYS[error])}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export const LogEntryPhotoField = memo(LogEntryPhotoFieldBase);
