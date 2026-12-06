import { memo, useCallback } from 'react';
import { View } from 'react-native';

import { historyStyles as styles } from '@/components/history/historyStyles';
import { ListRow } from '@/components/ui/ListRow';
import { StatusChip } from '@/components/ui/StatusChip';
import type { StatusRole } from '@/lib/themeResolve';

type Props = {
  id: string;
  /** The amount through `formatFcfa`. */
  title: string;
  /** The date and time, then plan and method. */
  meta: string;
  chipRole: StatusRole;
  chipLabel: string;
  /** One spoken label for the whole row (amount, status word, meta): the label replaces the children for a screen reader, so the chip word has to be in it. */
  label: string;
  /** Above 130% font scale (`historyRowStacks`) the chip drops under the text, at the start edge. */
  stacked: boolean;
  divider: boolean;
  /** Stable for the list's life, so a row re-renders only when one of its own values changes. */
  onOpen: (id: string) => void;
};

/** One payment row (MA-11, UX-DR125): a divided `ListRow` inside its month's card that opens the receipt, the amount in `body-strong` and the status chip at the end, the date and time then
 * "plan · method" on line two. Memoised, every prop a primitive. A chip sits at the start of its own box, so it goes in a plain box that the row centres. Props only. */
function HistoryPaymentRowBase({ id, title, meta, chipRole, chipLabel, label, stacked, divider, onOpen }: Props) {
  const open = useCallback(() => onOpen(id), [onOpen, id]);
  return (
    <ListRow
      title={title}
      meta={meta}
      divider={divider}
      inCard
      stackTrailing={stacked}
      trailing={
        <View style={styles.chip}>
          <StatusChip role={chipRole} label={chipLabel} />
        </View>
      }
      accessibilityLabel={label}
      onPress={open}
    />
  );
}

export const HistoryPaymentRow = memo(HistoryPaymentRowBase);
