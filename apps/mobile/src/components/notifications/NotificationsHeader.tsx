import { memo } from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/ladder/AppHeader';
import { notificationsStyles as styles } from '@/components/notifications/notificationsStyles';
import { Text } from '@/components/ui/Text';

type Props = {
  title: string;
  /** The one summary sentence ("3 unread", "You're all caught up"), or null when there is none (an empty list, a skeleton, an error face). */
  summary: string | null;
  onClose: () => void;
};

/** MA-25 (UX-DR130): the title row, the title in `headline` at the start (a header for a screen reader) and Close (`x`, the shared back control) at the END edge as this screen is
 * a modal, and under it the summary line in `body` `text-secondary`. Neither is ever inside the skeleton. Props only. */
function NotificationsHeaderBase({ title, summary, onClose }: Props) {
  return (
    <>
      <AppHeader title={title} onClose={onClose} />
      {summary ? (
        <View style={styles.summaryRow}>
          <Text variant="body" themeColor="textSecondary">
            {summary}
          </Text>
        </View>
      ) : null}
    </>
  );
}

export const NotificationsHeader = memo(NotificationsHeaderBase);
