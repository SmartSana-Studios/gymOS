import { memo, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, View, type GestureResponderHandlers, type HostInstance, type NativeSyntheticEvent } from 'react-native';
import { useTranslation } from 'react-i18next';

import { BackControl } from '@/components/ui/BackControl';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { hitSlopFor } from '@/lib/a11y';
import { canDismiss, SHEET_GRABBER } from '@/lib/ui/sheetSpec';

/**
 * Story 32.11 (UX-DR90, UX-DR157; DESIGN.md "bottom-sheet"): the top of a
 * sheet: the grabber, the title in `heading` and a visible Close (`x`) at the end
 * of the title row. `BottomSheet` uses it, and Story 35.8 reuses it inside the
 * goal sheet, so it holds no horizontal padding of its own (the host insets by
 * `screen-margin`).
 *
 * The grabber is `border-strong` and a decoration with the accessibility label
 * "Drag handle" that carries a dismiss action (the actions menu on both
 * platforms, and a double tap), so a screen reader user is never left with only
 * a gesture. The title is one accessibility element with role `header`; focus
 * moves to it when the sheet opens (`titleRef`).
 *
 * `onClose` is called by the Close control and by the grabber's action. Pass
 * `grabber={false}` where the host already draws a native one, and
 * `closeDisabled` while something is saving (Close is then inert).
 */
export interface SheetHeaderProps {
  title: string;
  onClose: () => void;
  /** Attached to the title's accessibility element, so the host can move focus there. */
  titleRef?: Ref<HostInstance>;
  grabber?: boolean;
  /** Story 35.8: what a screen reader says for the grabber; defaults to `sheet.dragHandle` ("Drag handle"). The goal sheet passes "Close, drag handle". */
  grabberLabel?: string;
  closeDisabled?: boolean;
  /** Responders for a swipe-down drag, spread over the header. */
  panHandlers?: GestureResponderHandlers;
}

const styles = StyleSheet.create({
  grabberHit: { alignItems: 'center', justifyContent: 'center', height: SHEET_GRABBER.hitHeight, alignSelf: 'stretch' },
  grabber: { width: SHEET_GRABBER.width, height: SHEET_GRABBER.height, borderRadius: SHEET_GRABBER.radius },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'] },
  title: { flex: 1, paddingVertical: spacingTokens['2'] },
});

function SheetHeaderBase({ title, onClose, titleRef, grabber = true, grabberLabel, closeDisabled, panHandlers }: SheetHeaderProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const closeLabel = t('common.close');
  return (
    <View {...panHandlers}>
      {grabber ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={grabberLabel ?? t('sheet.dragHandle')}
          accessibilityActions={[{ name: 'dismiss', label: closeLabel }]}
          onAccessibilityAction={(event: NativeSyntheticEvent<{ actionName: string }>) => {
            // A screen reader's dismiss action obeys closeDisabled too (a standalone header has no BottomSheet guard around it).
            if (event.nativeEvent.actionName === 'dismiss' && canDismiss(closeDisabled)) onClose();
          }}
          onPress={onClose}
          disabled={closeDisabled}
          // Epic 32 review: the grabber is a control, so its hit area reaches 44 (iOS) or 48 (Android) like every other.
          hitSlop={hitSlopFor(SHEET_GRABBER.width, SHEET_GRABBER.hitHeight, Platform.OS)}
          style={styles.grabberHit}>
          <View style={[styles.grabber, { backgroundColor: theme.colors.borderStrong }]} />
        </Pressable>
      ) : null}
      <View style={styles.row}>
        <View ref={titleRef} accessible accessibilityRole="header" style={styles.title}>
          <Text variant="heading">{title}</Text>
        </View>
        <BackControl kind="close" onPress={onClose} disabled={closeDisabled} />
      </View>
    </View>
  );
}

export const SheetHeader = memo(SheetHeaderBase);
