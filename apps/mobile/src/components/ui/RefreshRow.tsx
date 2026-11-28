import { memo, useMemo } from 'react';
import type { AccessibilityActionEvent } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { formatClockTime } from '@/lib/clockTime';

/**
 * Story 32.10 (UX-DR163; EXPERIENCE "Pull to refresh"): the visible equivalent
 * of pull to refresh, at the end of a screen's scroll content: "Updated 14:30"
 * (`engage.updatedAt`, the time through `formatClockTime`, the phone's own
 * clock) and a "Refresh" tertiary action that also carries a "Refresh"
 * accessibility action. The time is the moment the screen's data last loaded,
 * passed in as milliseconds; with none the row is the action alone.
 *
 * `onRefresh` is whatever the screen's pull to refresh already does. No screen
 * adopts this row in Story 32.10.
 */
export interface RefreshRowProps {
  /** When the data last loaded, in epoch milliseconds. */
  updatedAt?: number | null;
  onRefresh: () => void;
  /** A refresh is in flight: the action shows its spinner and ignores taps. */
  refreshing?: boolean;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacingTokens['2'] },
});

function RefreshRowBase({ updatedAt, onRefresh, refreshing }: RefreshRowProps) {
  const { t, i18n } = useTranslation();
  const label = t('common.refresh');
  const time = updatedAt == null ? '' : formatClockTime(updatedAt, i18n.language);
  const actions = useMemo(() => [{ name: 'refresh', label }], [label]);
  const onAction = (event: AccessibilityActionEvent) => {
    if (event.nativeEvent.actionName === 'refresh' && !refreshing) onRefresh();
  };
  return (
    <View style={styles.row}>
      {time ? (
        <Text variant="body-small" themeColor="textSecondary">
          {t('engage.updatedAt', { time })}
        </Text>
      ) : null}
      <Button
        label={label}
        variant="tertiary"
        size="compact"
        loading={refreshing}
        onPress={onRefresh}
        accessibilityActions={actions}
        onAccessibilityAction={onAction}
      />
    </View>
  );
}

export const RefreshRow = memo(RefreshRowBase);
