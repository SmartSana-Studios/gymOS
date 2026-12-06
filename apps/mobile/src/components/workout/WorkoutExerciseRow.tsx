import { memo, useCallback } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { workoutStyles as styles } from '@/components/workout/workoutStyles';
import { radiusTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor } from '@/lib/a11y';
import { CHECK_CONTROL } from '@/lib/workoutPlanView';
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
  /** The check control's spoken label ("Mark Back squat complete"): the words are no longer drawn, so this is the only place they live. */
  buttonSpoken: string;
  state: MarkButtonState;
  divider: boolean;
  onMark: (id: string) => void;
};

const CHECK_SLOP = hitSlopFor(CHECK_CONTROL.size, CHECK_CONTROL.size, 'android');

/** One row of the workout plan (MA-26, UX-DR132) inside the plan's `GroupCard` (Ladder look, 2026-12-06): the card's 16 of padding at both ends and the hairline from the content
 * edge to the card's edge. The ordinal in `heading` at the start, the exercise name in `body-strong` (wrapping in full), sets and reps in `body-small`, the coach note in
 * `body-small` `text-secondary` at two lines, the completion line in `body-small` `status-success-text`, and at the end a round check control (the words "Mark complete" are
 * only spoken). The control is 40 drawn with a 48 touch target; an exercise already completed shows it filled in the gym colour (it can still be pressed to log another time).
 * The ordinal and the text are ONE accessible element with the joined sentence; the row itself is not accessible, so the control stays its own button after it. Memoised, every
 * prop a primitive and the handler stable (weakest phone). Props only. */
function WorkoutExerciseRowBase({ id, ordinal, name, setsReps, note, completed, spoken, buttonSpoken, state, divider, onMark }: Props) {
  const { colors } = useTheme();
  const accent = useAccent();
  const focus = useFocusRing({ disabled: state !== 'enabled' });
  const press = useCallback(() => onMark(id), [onMark, id]);
  const done = completed !== null;
  const disabled = state !== 'enabled';
  const glyph = done ? accent.onAccent : colors.textSecondary;
  return (
    <View style={styles.rowOuter}>
      <View style={[styles.rowContent, !divider && styles.rowContentLast, { borderBottomColor: colors.border }]}>
        <View accessible accessibilityLabel={spoken} style={styles.rowText}>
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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={buttonSpoken}
          accessibilityState={{ disabled, busy: state === 'loading', checked: done }}
          disabled={disabled}
          onPress={press}
          onFocus={focus.onFocus}
          onBlur={focus.onBlur}
          hitSlop={CHECK_SLOP}
          style={({ pressed }) => [
            styles.check,
            { borderColor: done ? accent.fill : colors.borderStrong, backgroundColor: done ? accent.fill : 'transparent' },
            state === 'disabled' && styles.checkDisabled,
            pressed && styles.checkPressed,
          ]}>
          {state === 'loading' ? <ActivityIndicator color={glyph} size="small" /> : <Icon name="check" size="sm" tint={glyph} />}
          <FocusRing visible={focus.focused} radius={radiusTokens.pill} />
        </Pressable>
      </View>
    </View>
  );
}

export const WorkoutExerciseRow = memo(WorkoutExerciseRowBase);
