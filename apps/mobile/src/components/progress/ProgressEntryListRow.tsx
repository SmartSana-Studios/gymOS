import { memo, useCallback } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { ListRow } from '@/components/ui/ListRow';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor, TOUCH_MIN } from '@/lib/a11y';
import type { DeleteState } from '@/lib/progressEntriesView';

const styles = StyleSheet.create({
  action: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['1'], minHeight: TOUCH_MIN.ios, paddingHorizontal: spacingTokens['2'], borderRadius: radiusTokens.control },
});

const ACTION_SLOP = hitSlopFor(TOUCH_MIN.android, TOUCH_MIN.ios, Platform.OS);
const BUSY = Object.freeze({ busy: true, disabled: true });
const DISABLED = Object.freeze({ disabled: true });

type DeleteActionProps = {
  /** The spoken label ("Delete entry from 10 Nov"): it replaces the children for a screen reader, so the date is in it. */
  label: string;
  text: string;
  state: DeleteState;
  onPress: () => void;
};

/** DESIGN "Destructive text action": the `status-danger-text` label with a `trash` glyph, no container, 44 high (48 on Android through the hit slop). Disabled it drops to
 * `text-tertiary`; deleting it swaps the glyph for a small `text-secondary` spinner and ignores taps. */
function DeleteAction({ label, text, state, onPress }: DeleteActionProps) {
  const { colors } = useTheme();
  const focus = useFocusRing({ disabled: state !== 'enabled' });
  const enabled = state === 'enabled';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={state === 'deleting' ? BUSY : enabled ? undefined : DISABLED}
      disabled={!enabled}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      hitSlop={ACTION_SLOP}
      style={styles.action}>
      {state === 'deleting' ? <ActivityIndicator size="small" color={colors.textSecondary} /> : <Icon name="trash" size="sm" color={enabled ? 'status-danger-text' : 'text-tertiary'} />}
      <Text variant="body" style={{ color: enabled ? colors.status.danger.text : colors.textTertiary }}>
        {text}
      </Text>
      <FocusRing visible={focus.focused} radius={radiusTokens.control} />
    </Pressable>
  );
}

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

/** One row of the entries list (MA-28, UX-DR138): a plain divided `ListRow` (the date as the title, the field names as the meta line) with the Delete action at the end.
 * The row is not pressable: Delete is its own control, so the row's text is read as text. Memoised, every prop a primitive and the handler stable, so deleting one row
 * does not re-render the others (only their state prop changes). Props only. */
function ProgressEntryListRowBase({ id, date, summary, deleteLabel, deleteText, state, stacked, divider, onDelete }: Props) {
  const press = useCallback(() => onDelete(id), [onDelete, id]);
  return (
    <ListRow
      title={date}
      meta={summary}
      divider={divider}
      stackTrailing={stacked}
      trailing={
        <View>
          <DeleteAction label={deleteLabel} text={deleteText} state={state} onPress={press} />
        </View>
      }
    />
  );
}

export const ProgressEntryListRow = memo(ProgressEntryListRowBase);
