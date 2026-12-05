import { memo } from 'react';
import { View } from 'react-native';

import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';

export interface MeasurementDisplayRow {
  key: string;
  label: string;
  /** The latest value as written ("86 cm"). */
  value: string;
  /** The change to the previous recorded value ("-1.5 cm"), or null when there is none to show. */
  delta: string | null;
  /** The one spoken sentence of the row (value first, then the change), from the pure `measurementRowLabel`. */
  spoken: string;
}

type Props = {
  title: string;
  rows: MeasurementDisplayRow[];
};

/** Story 36.5 (MA-15): the measurements as one divided list under a section header: the label at the start with the change under it, the latest value at the end. A row
 * exists only for a field with two or more recorded values (the screen decides, `buildMeasurementRows`), and the change is never given a status colour. The whole block is
 * absent with no row. Props only. */
function ProgressMeasurementsBase({ title, rows }: Props) {
  if (rows.length === 0) return null;
  return (
    <View>
      <SectionHeader title={title} />
      {rows.map((row, index) => (
        <ListRow key={row.key} title={row.label} value={row.value} meta={row.delta ?? undefined} accessibilityLabel={row.spoken} divider={index < rows.length - 1} />
      ))}
    </View>
  );
}

export const ProgressMeasurements = memo(ProgressMeasurementsBase);
