import { memo } from 'react';

import { ListRow } from '@/components/ui/ListRow';

type Props = {
  title: string;
  /** The date and time, then the gym name. */
  meta: string;
  /** The duration of a closed check-in; null while it is open. */
  value: string | null;
  divider: boolean;
};

/** One check-in row (MA-11, UX-DR125): a divided `ListRow` inside its month's card, the title "Checked in" in `body-strong`, the date and time then the gym on line two, the duration at the end
 * of a closed check-in. Not pressable (a check-in has no detail), so a screen reader reads it as one element. Memoised, every prop a primitive. Props only. */
function HistoryCheckInRowBase({ title, meta, value, divider }: Props) {
  return <ListRow title={title} meta={meta} value={value ?? undefined} divider={divider} inCard />;
}

export const HistoryCheckInRow = memo(HistoryCheckInRowBase);
