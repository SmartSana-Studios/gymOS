import { memo } from 'react';
import { View } from 'react-native';

import { CountUpNumeral } from '@/components/CountUpNumeral';
import { notificationsStyles as styles } from '@/components/notifications/notificationsStyles';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';

type Props = {
  /** How many of the loaded rows are unread. */
  count: number;
  /** The existing summary sentence ("3 unread", "You're all caught up"). */
  line: string;
};

/** MA-25, in the Ladder look (2026-12-06): a plain `surface` card on the screen margin, no photo (alerts stay sober): the unread count as the display numeral (it counts up
 * once, like the Streak numeral) and the summary sentence under it. The card is ONE accessible element read as the sentence, so a screen reader never says the count twice. */
function NotificationsHeroBase({ count, line }: Props) {
  return (
    <Card style={styles.hero}>
      <View accessible accessibilityLabel={line} style={styles.heroBody}>
        <CountUpNumeral value={count} label={line} variant="display-numeral" />
        <Text variant="body" themeColor="textSecondary">
          {line}
        </Text>
      </View>
    </Card>
  );
}

export const NotificationsHero = memo(NotificationsHeroBase);
