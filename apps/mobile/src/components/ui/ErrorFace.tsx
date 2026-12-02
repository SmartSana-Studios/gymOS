import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import { errorFaceSpec, type ErrorFaceTone } from '@/lib/ui/feedbackSpec';

/**
 * Story 32.10 (UX-DR80, UX-DR143; DESIGN.md "Error face"): what a failed block
 * of core data shows. A 32-pt `warning-circle` in `status-warning-text` (a
 * recoverable load error is warning, never danger), a `heading`, one `body`
 * sentence and a secondary "Try again" (`common.tryAgain`). It replaces only
 * the block that failed, and its sentence is the screen's own copy, never the
 * words "Network error". Start-aligned. `onRetry` is whatever the screen
 * already does to reload; this only presents it. Leave `onRetry` out where
 * there is nothing to retry and no button shows.
 */
export interface ErrorFaceProps {
  title: string;
  body: string;
  onRetry?: () => void;
  /** The retry button is showing its work (spinner, width kept). */
  retrying?: boolean;
  /** Story 36.11: `info` for a face that is not a failure ("See the front desk"); the default `warning` is the recoverable load error. Never danger. */
  tone?: ErrorFaceTone;
}

const styles = StyleSheet.create({
  block: { alignItems: 'flex-start' },
  action: { alignSelf: 'flex-start' },
});

function ErrorFaceBase({ title, body, onRetry, retrying, tone = 'warning' }: ErrorFaceProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const spec = errorFaceSpec(theme.colors, tone);
  const blockStyle = useMemo(() => [styles.block, { gap: spec.gap }], [spec.gap]);
  return (
    <View style={blockStyle}>
      <Icon name={spec.icon} size={spec.iconSize} tint={spec.iconColor} />
      <Text variant={spec.titleType} accessibilityRole="header">
        {title}
      </Text>
      <Text variant={spec.bodyType}>{body}</Text>
      {onRetry ? (
        <View style={styles.action}>
          <Button label={t('common.tryAgain')} variant="secondary" loading={retrying} onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}

export const ErrorFace = memo(ErrorFaceBase);
