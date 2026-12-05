import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/use-theme';
import { spacingTokens } from '@/constants/tokens';
import { frameKeyboardOffset, pinnedBottomPadding, scrollAdjustsKeyboardInsets, scrollContentBottomInset } from '@/lib/ui/formFrameSpec';

/**
 * Story 32.9 (UX-DR15, UX-DR165; EXPERIENCE.md "Keyboard"): the frame a form
 * sits in so its primary action stays reachable. Today none of MA-02, MA-05,
 * MA-27, MA-30 and MA-17 keeps the primary action above the keyboard.
 *
 * - A scroll view with `keyboardShouldPersistTaps="handled"` (a tap on the
 *   button works while the keyboard is up).
 * - Keyboard avoidance with no new native module: `KeyboardAvoidingView`
 *   with padding on both platforms (Android is edge to edge, so the window does
 *   not resize by itself), and on iOS the scroll view's own
 *   `automaticallyAdjustKeyboardInsets` brings a focused field into view.
 * - A pinned `action` area under the scroll view, so the primary button is
 *   above the keyboard whatever the font scale; the scroll view takes what is
 *   left.
 * - One column, capped at 480 and centred on wide screens, inset by the screen
 *   margin.
 *
 * No screen adopts it in Story 32.9 (Epics 34 to 37 do). `children` is the form;
 * `action` is the pinned primary button (and its helper line).
 */
export interface FormFrameProps {
  children: ReactNode;
  /** The pinned action area: the primary button and anything that explains it. */
  action?: ReactNode;
  /**
   * Story 37.5 (Epic 32 closure item): the distance from the top of the window to this frame, for a screen under a navigation header. Absent, the frame is as it was (offset 0 and
   * the scroll view adjusts its own insets on iOS); given, it goes to the avoiding view and the scroll view's own adjustment is off, so the keyboard is made room for once.
   */
  keyboardVerticalOffset?: number;
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  scroll: { flex: 1 },
  column: { width: '100%', maxWidth: spacingTokens['content-max-width'], alignSelf: 'center', paddingHorizontal: spacingTokens['screen-margin'] },
  content: { flexGrow: 1, paddingVertical: spacingTokens['4'], gap: spacingTokens['4'] },
  pinned: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: spacingTokens['3'] },
  pinnedColumn: { width: '100%', maxWidth: spacingTokens['content-max-width'], alignSelf: 'center', paddingHorizontal: spacingTokens['screen-margin'], gap: spacingTokens['2'] },
});

/** Whether the keyboard is up, so the pinned area gives back the bottom safe-area padding while the keyboard covers that edge. */
function useKeyboardShown(): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

export function FormFrame({ children, action, keyboardVerticalOffset }: FormFrameProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const keyboardShown = useKeyboardShown();
  return (
    <KeyboardAvoidingView style={styles.frame} behavior="padding" keyboardVerticalOffset={frameKeyboardOffset(keyboardVerticalOffset)}>
      <ScrollView
        style={styles.scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={scrollAdjustsKeyboardInsets(Platform.OS, keyboardVerticalOffset)}
        contentContainerStyle={[styles.content, { paddingBottom: spacingTokens['4'] + scrollContentBottomInset(Boolean(action), insets.bottom, keyboardShown) }]}>
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {action ? (
        <View style={[styles.pinned, { borderTopColor: theme.colors.border, backgroundColor: theme.colors.background, paddingBottom: pinnedBottomPadding(spacingTokens['3'], insets.bottom, keyboardShown) }]}>
          <View style={styles.pinnedColumn}>{action}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
