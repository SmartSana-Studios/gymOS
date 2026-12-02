import { View } from 'react-native';

import { planStyles as styles } from '@/components/plan/planStyles';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import type { StatusRole } from '@/lib/themeResolve';

type Props = {
  name: string;
  /** The status as a chip: the role's colour, its glyph and the word, so colour is never the only cue. */
  status: { role: StatusRole; label: string };
  /** The one summary line: the price per period. */
  summary: string;
};

/** MA-13 (UX-DR127): the plan name is the dominant element at `headline` (a header, wrapping in full), the status chip on the line UNDER it (never beside it, so a long name
 * wraps cleanly) and one `body` `text-secondary` summary line. Props only. */
export function PlanSummary({ name, status, summary }: Props) {
  return (
    <View style={styles.summary}>
      <Text variant="headline" accessibilityRole="header">
        {name}
      </Text>
      <StatusChip role={status.role} label={status.label} />
      <Text variant="body" themeColor="textSecondary">
        {summary}
      </Text>
    </View>
  );
}
