import { memo, useCallback } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { workoutStyles as styles } from '@/components/workout/workoutStyles';
import { useTheme } from '@/hooks/use-theme';
import type { MarkButtonState } from '@/lib/workoutPlanView';

type Props = {
  id: string;
  /** The formatted ordinal ("3."), from `formatOrdinal`. */
  ordinal: string;
  name: string;
  setsReps: string;
  note: string | null;
  /** The "Completed 2×, last 12 Mar" line, null with no completion. */
  completed: string | null;
  /** What a screen reader says for the text of the row as one element (`exerciseSpokenLabel`). */
  spoken: string;
  buttonLabel: string;
  /** The button's spoken label ("Mark Back squat complete"): it replaces the children, so the exercise name is in it. */
  buttonSpoken: string;
  state: MarkButtonState;
  /** Above 130% font scale (`workoutRowStacks`) the button drops under the ordinal and the text, at the start edge. */
  stacked: boolean;
  divider: boolean;
  onMark: (id: string) => void;
};

/** One row of the workout plan (MA-26, UX-DR132): a plain divided row, not a card. The ordinal in `heading` at the start, the exercise name in `body-strong` (wrapping in
 * full), sets and reps in `body-small`, the coach note in `body-small` `text-secondary` at two lines, the completion line in `body-small` `status-success-text`, and at the
 * end "Mark complete" as the compact outline button. The ordinal and the text are ONE accessible element with the joined sentence; the row itself is not accessible, so the
 * button stays its own control after it. Memoised, every prop a primitive and the handler stable (weakest phone). Props only. */
function WorkoutExerciseRowBase({ id, ordinal, name, setsReps, note, completed, spoken, buttonLabel, buttonSpoken, state, stacked, divider, onMark }: Props) {
  const { colors } = useTheme();
  const press = useCallback(() => onMark(id), [onMark, id]);
  return (
    <View style={styles.rowOuter}>
      <View style={[styles.rowContent, !divider && styles.rowContentLast, stacked && styles.rowContentStacked, { borderBottomColor: colors.border }]}>
        <View accessible accessibilityLabel={spoken} style={[styles.rowText, !stacked && styles.rowTextBeside]}>
          <Text variant="heading" style={styles.ordinal}>
            {ordinal}
          </Text>
          <View style={styles.rowLines}>
            <Text variant="body-strong">{name}</Text>
            <Text variant="body-small">{setsReps}</Text>
            {note ? (
              <Text variant="body-small" themeColor="textSecondary" truncate="two-lines">
                {note}
              </Text>
            ) : null}
            {completed ? (
              <Text variant="body-small" style={{ color: colors.status.success.text }}>
                {completed}
              </Text>
            ) : null}
          </View>
        </View>
        <View style={stacked ? styles.rowActionStacked : styles.rowAction}>
          <Button
            label={buttonLabel}
            accessibilityLabel={buttonSpoken}
            variant="secondary"
            size="compact"
            loading={state === 'loading'}
            disabled={state === 'disabled'}
            onPress={press}
          />
        </View>
      </View>
    </View>
  );
}

export const WorkoutExerciseRow = memo(WorkoutExerciseRowBase);
