import { StyleSheet, View } from 'react-native';

import { StampSegments } from '@/components/StampSegments';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import type { ComebackView } from '@/lib/shieldView';

/** Story 31.1 / MA-09 N2, rebuilt in Story 35.5 (UX-DR75; MA-24 comeback card, the only card on the Streak tab): the shared `NoticeCard` holding the comeback phases
 * (from the view): empty stamp segments with no numeral, "1 / 3" with its label, the lapsed restart line (no warning, no red) and the one-time restored message.
 * The figures are the server's; the best streak's numeral is a nested `body-strong`. One accessibility element: the view's sentence. The segments fill with the
 * gym accent's `fill`. No action: the restored card is recorded as seen when it shows. Layout only. */
export function ComebackCard({ view }: { view: ComebackView }) {
  const accent = useAccent();
  const restored = view.restored;
  return (
    <NoticeCard title={restored ? restored.title : view.title} tone="info" accessibilityLabel={view.accessibilityLabel} body={restored ? restored.body : undefined}>
      {restored ? null : (
        <>
          {view.best && (
            <Text variant="body-small" themeColor="textSecondary">
              {view.best.before}
              {view.best.numeral ? <Text variant="body-strong">{view.best.numeral}</Text> : null}
              {view.best.after}
            </Text>
          )}
          {view.goalLine && <Text variant="body">{view.goalLine}</Text>}
          {view.segments && (
            <View style={styles.segmentsRow}>
              {view.numeral && <Text variant="body-small-strong">{view.numeral}</Text>}
              <View style={styles.segments}>
                <StampSegments total={view.segments.total} done={view.segments.done} dashed={view.segments.dashed} color={accent.fill} />
              </View>
            </View>
          )}
          {view.restartLine && <Text variant="body">{view.restartLine}</Text>}
        </>
      )}
    </NoticeCard>
  );
}

const styles = StyleSheet.create({
  segmentsRow: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['2'] },
  segments: { flex: 1 },
});
