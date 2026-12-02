import { memo } from 'react';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { radiusTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { backControlSpec, type BackControlKind } from '@/lib/ui/structureSpec';

/**
 * Story 32.11 (UX-DR81; DESIGN.md "back-control"): the one back and close
 * control. `kind="back"` is `arrow-left` labelled "Back" and sits at the start
 * of a pushed screen's title row; `kind="close"` is `x` labelled "Close" and sits
 * at the end of a modal's or a sheet's title row: one pattern per presentation.
 * The hit area is 44 by 44 (48 on Android), the glyph 24 points in
 * `text-primary`, drawn as it is. Pressed it shows a `surface` disc, so there
 * is no animated value. The caller places it at its end of the title row (back at the start,
 * close at the end: `backControlSpec(kind).end`) and centres it on the row.
 *
 * It replaces nothing yet: the text arrows and the bare close glyph in the
 * screens are swapped by each screen story.
 */
export interface BackControlProps {
  kind: BackControlKind;
  onPress: () => void;
  /** Overrides "Back" or "Close" (a screen that says "Close the log"). */
  accessibilityLabel?: string;
  /** Inert while something is saving. Story 36.3 (Epic 32 closure item): it also looks it, the glyph drops to `text-tertiary` (as a disabled button's label does). */
  disabled?: boolean;
  testID?: string;
}

const styles = StyleSheet.create({
  control: { alignItems: 'center', justifyContent: 'center', borderRadius: radiusTokens.full },
});

function BackControlBase({ kind, onPress, accessibilityLabel, disabled, testID }: BackControlProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const spec = backControlSpec(kind, Platform.OS);
  const focus = useFocusRing({ disabled });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? t(spec.labelKey)}
      accessibilityState={disabled ? { disabled: true } : undefined}
      disabled={disabled}
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      testID={testID}
      style={({ pressed }) => [styles.control, { width: spec.hit, height: spec.hit }, pressed ? { backgroundColor: theme.colors.surface } : null]}>
      <Icon name={spec.icon} size={spec.iconSize} color={disabled ? 'text-tertiary' : 'text-primary'} />
      <FocusRing visible={focus.focused} radius={radiusTokens.full} />
    </Pressable>
  );
}

export const BackControl = memo(BackControlBase);
