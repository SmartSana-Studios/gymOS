import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { useTheme } from '@/hooks/use-theme';
import type { StatusRole } from '@/lib/themeResolve';
import { STATUS_CHIP_ICONS, statusChipSpec } from '@/lib/ui/feedbackSpec';

/**
 * Story 32.10 (UX-DR56; DESIGN.md "Status chip"): a pill with the role's `tint`
 * background, the role's `text` colour for the word and a 20-pt glyph, `label`
 * type in sentence case, no border. Always glyph plus word, so colour is never
 * the only cue. It carries no gym accent. The occupancy word is not a chip.
 * Read as one element (the word); the glyph is decoration.
 */
export interface StatusChipProps {
  role: StatusRole;
  label: string;
  /** A glyph other than the role's default. */
  icon?: IconName;
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  label: { flexShrink: 1 },
});

function StatusChipBase({ role, label, icon }: StatusChipProps) {
  const theme = useTheme();
  const spec = statusChipSpec(role, theme.colors);
  const chipStyle = useMemo(
    () => [
      styles.chip,
      { backgroundColor: spec.background, borderRadius: spec.radius, paddingVertical: spec.paddingVertical, paddingHorizontal: spec.paddingHorizontal, gap: spec.gap },
    ],
    [spec],
  );
  const labelStyle = useMemo(() => [styles.label, { color: spec.foreground }], [spec.foreground]);
  return (
    <View style={chipStyle} accessible accessibilityLabel={label}>
      <Icon name={icon ?? STATUS_CHIP_ICONS[role]} size={spec.iconSize} tint={spec.foreground} />
      <Text variant={spec.type} style={labelStyle}>
        {label}
      </Text>
    </View>
  );
}

export const StatusChip = memo(StatusChipBase);
