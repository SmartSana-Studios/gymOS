import { memo, useMemo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens } from '@/constants/tokens';
import { useFinitePulse } from '@/hooks/use-finite-pulse';
import { useTheme } from '@/hooks/use-theme';
import {
  TIMELINE_GLYPH_SIZE,
  TIMELINE_LINE_WIDTH,
  TIMELINE_NODE_SIZE,
  TIMELINE_PULSE_LOW,
  TIMELINE_STEP_GAP,
  TIMELINE_TEXT_GAP,
  timelineLineColor,
  timelineNodeSpec,
  type TimelineNodeState,
} from '@/lib/ui/timelineSpec';

/**
 * Story 36.11 (UX-DR61; DESIGN.md "timeline"): a vertical list of steps. Each step has a 24-point node at the START edge, a 2-point `border-strong` line down to the next
 * node, a title in `body-strong` and an optional line in `body-small`. A node is colour plus glyph plus the step's own words, never colour alone: pending is an outline,
 * active is the action-required violet with an hourglass and a finite pulse (`useFinitePulse`, three cycles, then still; still from the start under Reduce Motion), success a
 * check, failure an x in danger, and `neutral` (the gate variant of Epic 37's MA-31) a check in the neutral fill that never animates. The unknown and blocked nodes are
 * follow-ups and are not built.
 *
 * Each step is ONE accessible element whose label is `label` (the step title plus a state word, "Request sent, done") joined to its line, because a labelled element hides
 * its children from a screen reader. The text sits beside a fixed-width node column and wraps, so a large font never squeezes it. Presentation only: the caller passes
 * translated text and decides the states (`lib/paymentTimeline.ts` for payments). `runKey` restarts the pulse on a state change (the payment phase).
 */
export interface TimelineStep {
  id: string;
  title: string;
  /** The one line under the title, or null. */
  line: string | null;
  state: TimelineNodeState;
  /** The step's accessible label: its title plus a state word. */
  label: string;
}

export interface TimelineProps {
  steps: readonly TimelineStep[];
  /** A new value restarts the active node's pulse (a new phase). */
  runKey: string | number;
}

const styles = StyleSheet.create({
  step: { flexDirection: 'row', gap: TIMELINE_TEXT_GAP },
  rail: { alignItems: 'center', width: TIMELINE_NODE_SIZE },
  node: { width: TIMELINE_NODE_SIZE, height: TIMELINE_NODE_SIZE, borderRadius: radiusTokens.full, borderWidth: TIMELINE_LINE_WIDTH, alignItems: 'center', justifyContent: 'center' },
  line: { flex: 1, width: TIMELINE_LINE_WIDTH },
  text: { flex: 1 },
  textGap: { paddingBottom: TIMELINE_STEP_GAP },
});

function NodeGlyph({ state }: { state: TimelineNodeState }) {
  const theme = useTheme();
  const spec = timelineNodeSpec(state, theme.colors);
  const style = useMemo(() => [styles.node, { backgroundColor: spec.fill ?? 'transparent', borderColor: spec.border }], [spec]);
  return (
    <View style={style}>
      {spec.glyph !== null && spec.glyphColor !== null ? <Icon name={spec.glyph} size={TIMELINE_GLYPH_SIZE} tint={spec.glyphColor} /> : null}
    </View>
  );
}

/** The active node: the same node in an opacity pulse that runs a few cycles and stops (one native-driver timing, no JavaScript per frame). */
function PulsingNode({ state, runKey }: { state: TimelineNodeState; runKey: string | number }) {
  const { opacity } = useFinitePulse({ low: TIMELINE_PULSE_LOW, runKey });
  return (
    <Animated.View style={{ opacity }}>
      <NodeGlyph state={state} />
    </Animated.View>
  );
}

interface StepRowProps {
  title: string;
  line: string | null;
  state: TimelineNodeState;
  label: string;
  last: boolean;
  runKey: string | number;
}

const StepRow = memo(function StepRow({ title, line, state, label, last, runKey }: StepRowProps) {
  const theme = useTheme();
  const lineStyle = useMemo(() => [styles.line, { backgroundColor: timelineLineColor(theme.colors) }], [theme.colors]);
  const spec = timelineNodeSpec(state, theme.colors);
  return (
    <View style={styles.step} accessible accessibilityLabel={line ? `${label}. ${line}` : label}>
      <View style={styles.rail}>
        {spec.pulses ? <PulsingNode state={state} runKey={runKey} /> : <NodeGlyph state={state} />}
        {last ? null : <View style={lineStyle} />}
      </View>
      <View style={[styles.text, last ? null : styles.textGap]}>
        <Text variant="body-strong">{title}</Text>
        {line ? (
          <Text variant="body-small" themeColor="textSecondary">
            {line}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

function TimelineBase({ steps, runKey }: TimelineProps) {
  return (
    <View>
      {steps.map((step, index) => (
        <StepRow key={step.id} title={step.title} line={step.line} state={step.state} label={step.label} last={index === steps.length - 1} runKey={runKey} />
      ))}
    </View>
  );
}

export const Timeline = memo(TimelineBase);
