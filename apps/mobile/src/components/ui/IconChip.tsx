import { StyleSheet, View } from 'react-native';

import { chipColors, type ChipTint } from '@/constants/status-roles';
import { Icon } from '@/components/ui/Icon';
import type { IconName, IconSize } from '@/constants/icons';
import { useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { getContrastTextColor } from '@/lib/color-contrast';

export type IconChipTint = 'accent' | ChipTint;

/** `default` is the 36 pt chip used across the app. Story 31.3 adds `tile` (48 pt, the badge tile) and `large` (72 pt, the badge detail sheet and the
 * share image). */
export type IconChipSize = 'default' | 'tile' | 'large';

// The glyph snaps to the icon size grid (UX-DR29): 20 -> sm, 26 -> md, 40 -> xl.
const SIZES: Record<IconChipSize, { box: number; radius: number; icon: IconSize }> = {
  default: { box: 36, radius: 8, icon: 'sm' },
  tile: { box: 48, radius: 10, icon: 'md' },
  large: { box: 72, radius: 16, icon: 'xl' },
};

export interface IconChipProps {
  icon: IconName;
  tint: IconChipTint;
  size?: IconChipSize;
}

// Story 32.4: the status tints come from the status roles (tint background,
// `text` glyph) and `primary` is `surface-raised` with a `text-primary` glyph
// and a `border` hairline (constants/status-roles.ts `chipColors`). No hex here.

export function IconChip({ icon, tint, size = 'default' }: IconChipProps) {
  const dimension = SIZES[size] ?? SIZES.default;
  const theme = useTheme();
  const gymAccent = useGymAccentColor();

  let backgroundColor: string;
  let borderColor: string;
  let iconColor: string;

  if (tint === 'accent') {
    backgroundColor = gymAccent;
    borderColor = theme.border;
    iconColor = getContrastTextColor(gymAccent);
  } else {
    // Falls back to `neutral` if `tint` ever reaches here outside the
    // declared union (a TS-bypassing cast, or a future data-driven tint) --
    // avoids a hard crash on an otherwise-decorative element.
    const statusTint = chipColors(tint, theme.colors);
    backgroundColor = statusTint.bg;
    borderColor = statusTint.border;
    iconColor = statusTint.icon;
  }

  return (
    <View style={[styles.chip, { width: dimension.box, height: dimension.box, borderRadius: dimension.radius, backgroundColor, borderColor }]}>
      <Icon name={icon} size={dimension.icon} tint={iconColor} />
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
