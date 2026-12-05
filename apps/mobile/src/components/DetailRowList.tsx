import { View } from 'react-native';

import { ListRow } from '@/components/ui/ListRow';

export interface DetailRowItem {
  key: string;
  label: string;
  value: string;
}

type Props = {
  rows: readonly DetailRowItem[];
};

/** Story 36.8 (UX-DR40, DESIGN "Label and value"): plain divided label-and-value rows, the shared `ListRow` `detail` variant, one per field the record has; the last has no
 * divider. No box around the list and no ": " between a label and its value. Props only; shared by the plan and the receipt (Story 37.7 reuses the variant). */
export function DetailRowList({ rows }: Props) {
  return (
    <View>
      {rows.map((row, index) => (
        <ListRow key={row.key} variant="detail" title={row.label} value={row.value} divider={index < rows.length - 1} />
      ))}
    </View>
  );
}
