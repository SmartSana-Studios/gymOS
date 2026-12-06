import { View } from 'react-native';

import { GroupCard } from '@/components/ui/GroupCard';
import { ListRow } from '@/components/ui/ListRow';

export interface DetailRowItem {
  key: string;
  label: string;
  value: string;
}

type Props = {
  rows: readonly DetailRowItem[];
  /** Ladder cards (2026-12-06): draw the rows inside the Profile menu's card, on the screen margin, with the divider running to the card's edge. Absent, the rows are bare and
   * inset by the margin themselves (the onboarding plan keeps this). */
  card?: boolean;
};

/** Story 36.8 (UX-DR40, DESIGN "Label and value"): divided label-and-value rows, the shared `ListRow` `detail` variant, one per field the record has; the last has no
 * divider. No ": " between a label and its value. By default no box around the list; with `card` the rows sit in one `GroupCard` (the plan and the receipt). Props only; shared
 * by the plan, the receipt and the onboarding plan (Story 37.7). */
export function DetailRowList({ rows, card = false }: Props) {
  const list = rows.map((row, index) => <ListRow key={row.key} variant="detail" title={row.label} value={row.value} divider={index < rows.length - 1} inCard={card} />);
  return card ? <GroupCard>{list}</GroupCard> : <View>{list}</View>;
}
