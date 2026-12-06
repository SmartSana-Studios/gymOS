import { memo, useCallback } from 'react';

import { PillButton } from '@/components/ladder/PillButton';
import { ListRow } from '@/components/ui/ListRow';
import type { DeleteState } from '@/lib/progressEntriesView';

type Props = {
  id: string;
  /** The entry's date as written ("10 Nov"). */
  date: string;
  /** The field names the entry recorded, never their values. */
  summary: string;
  deleteLabel: string;
  deleteText: string;
  state: DeleteState;
  /** Above 130% font scale (`entryRowStacks`) Delete drops under the date and the field names. */
  stacked: boolean;
  divider: boolean;
  onDelete: (id: string) => void;
};

/** One row of the entries list (MA-28, UX-DR138) inside its month's `GroupCard` (Ladder look, 2026-12-06): a `ListRow inCard` (the date as the title, the field names as the meta
 * line) with Delete at the end as a compact destructive pill (outlined in the danger colour, 36 high, a 48 touch target). The spoken label ("Delete entry from 10 Nov") contains
 * the visible word. Disabled (offline, or another delete running) it drops to the raised fill; deleting it shows the spinner while the pill keeps its width. The row is not
 * pressable: Delete is its own control, so the row's text is read as text. Memoised, every prop a primitive and the handler stable, so deleting one row does not re-render the
 * others (only their state prop changes). Props only. */
function ProgressEntryListRowBase({ id, date, summary, deleteLabel, deleteText, state, stacked, divider, onDelete }: Props) {
  const press = useCallback(() => onDelete(id), [onDelete, id]);
  return (
    <ListRow
      inCard
      title={date}
      meta={summary}
      divider={divider}
      stackTrailing={stacked}
      trailing={<PillButton size="compact" destructive label={deleteText} accessibilityLabel={deleteLabel} loading={state === 'deleting'} disabled={state === 'disabled'} onPress={press} />}
    />
  );
}

export const ProgressEntryListRow = memo(ProgressEntryListRowBase);
