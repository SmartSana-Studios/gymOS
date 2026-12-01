import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import { sessionChipSpec, type SessionChipKind } from '@/lib/homeStackSpec';

/**
 * Story 34.6 (UX-DR67; DESIGN.md "session-chip"): a session as a pill, at least 36 high, `body-small-strong`, always a glyph and a word (colour is never the
 * only cue). `paid` is a `ticket` on `status-neutral`; `free` is a `gift` on `status-success`; `dormant` (a free session the current plan cannot use) is a `gift`
 * on `surface` with `text-secondary`. The word is the caller's and wraps at large font sizes. Read as one element (the word); the glyph is decoration.
 */
export interface SessionChipProps {
  kind: SessionChipKind;
  label: string;
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  label: { flexShrink: 1 },
});

function SessionChipBase({ kind, label }: SessionChipProps) {
  const theme = useTheme();
  const spec = sessionChipSpec(kind, theme.colors);
  const chipStyle = useMemo(
    () => [styles.chip, { minHeight: spec.minHeight, backgroundColor: spec.background, borderRadius: spec.radius, paddingHorizontal: spec.paddingHorizontal, gap: spec.gap }],
    [spec],
  );
  const labelStyle = useMemo(() => [styles.label, { color: spec.foreground }], [spec.foreground]);
  return (
    <View style={chipStyle} accessible accessibilityLabel={label}>
      <Icon name={spec.glyph} size="xs" tint={spec.foreground} />
      <Text variant={spec.type} style={labelStyle}>
        {label}
      </Text>
    </View>
  );
}

export const SessionChip = memo(SessionChipBase);
