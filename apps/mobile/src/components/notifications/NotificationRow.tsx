import { memo, useCallback } from 'react';
import { Pressable, View } from 'react-native';

import { NotificationIcon } from '@/components/NotificationIcon';
import { notificationsStyles as styles } from '@/components/notifications/notificationsStyles';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { useTheme } from '@/hooks/use-theme';
import type { StatusRole } from '@/lib/themeResolve';

type Props = {
  id: string;
  title: string;
  body: string;
  /** The time of day, at the end of the title line (under the text above 130% font scale). */
  time: string;
  unread: boolean;
  icon: IconName;
  role: StatusRole;
  /** What a screen reader says for the whole row: unread state, type, title, body, day and time (`notificationRowLabel`). */
  label: string;
  /** Above 130% font scale (`notificationRowStacks`) the time drops under the text and the body is shown in full. */
  stacked: boolean;
  divider: boolean;
  /** Stable for the screen's life: the row calls it with its id. */
  onOpen: (id: string) => void;
};

/** One notification (MA-25, UX-DR130, UX-DR82): a divided row inside its day's card (Ladder look, 2026-12-06: the card's 16 of padding at both ends, the hairline from the content edge to the card's edge). From the start edge an 8-pt dot gutter (the dot for an unread row, empty for a read one), the 36-pt
 * type icon, then the text column: the title in `body-strong` and `text-primary` when unread, `body` and `text-secondary` when read; a two-line `body-small` body; the time at the
 * end edge in `body-small`. The whole row is the tap target (56 pt minimum) and ONE accessible element with the joined label, so the unread state is spoken and not only drawn.
 * A read row has no action, so it is not announced as a button. Memoised, every prop a primitive and the handler stable (weakest phone). Props only. */
function NotificationRowBase({ id, title, body, time, unread, icon, role, label, stacked, divider, onOpen }: Props) {
  const { colors } = useTheme();
  const focus = useFocusRing();
  const press = useCallback(() => onOpen(id), [onOpen, id]);
  return (
    <Pressable
      accessible
      accessibilityRole={unread ? 'button' : undefined}
      accessibilityLabel={label}
      onPress={press}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      style={({ pressed }) => [styles.rowOuter, pressed && { backgroundColor: colors.surfaceRaised }]}>
      <View style={[styles.rowContent, !divider && styles.rowContentLast, { borderBottomColor: colors.border }]}>
        <View style={styles.dotGutter}>{unread ? <View style={[styles.dot, { backgroundColor: colors.textPrimary }]} /> : null}</View>
        <NotificationIcon icon={icon} role={role} />
        <View style={styles.rowText}>
          <View style={styles.rowTitleLine}>
            <Text variant={unread ? 'body-strong' : 'body'} themeColor={unread ? undefined : 'textSecondary'} style={styles.rowTitle}>
              {title}
            </Text>
            {stacked ? null : (
              <Text variant="body-small" themeColor="textSecondary" style={styles.rowTime}>
                {time}
              </Text>
            )}
          </View>
          <Text variant="body-small" themeColor="textSecondary" truncate={stacked ? 'none' : 'two-lines'}>
            {body}
          </Text>
          {stacked ? (
            <Text variant="body-small" themeColor="textSecondary">
              {time}
            </Text>
          ) : null}
        </View>
      </View>
      <FocusRing visible={focus.focused} radius={0} inside />
    </Pressable>
  );
}

export const NotificationRow = memo(NotificationRowBase);
