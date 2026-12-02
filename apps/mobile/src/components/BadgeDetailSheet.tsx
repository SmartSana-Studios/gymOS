import { StyleSheet, View, type HostInstance, type ViewInstance } from 'react-native';
import type { RefObject } from 'react';

import { BadgeGlyph } from '@/components/BadgeTile';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import type { BadgeSheetView } from '@/lib/badgesView';

export interface BadgeDetailSheetProps {
  visible: boolean;
  view: BadgeSheetView | null;
  /** The inline share message above the buttons (`engage.share.error` or `.unavailable`), or null. */
  message: string | null;
  retryLabel: string | null;
  sharing: boolean;
  onShare: () => void;
  onClose: () => void;
  /** The Share button's ref, so the iPad share sheet anchors to it. */
  shareButtonRef: RefObject<ViewInstance | null>;
  /** The tapped tile's ref: the screen reader's focus goes back to it when the sheet closes. */
  returnFocusRef?: RefObject<HostInstance | null>;
}

const styles = StyleSheet.create({
  glyph: { alignItems: 'flex-start' },
  message: { gap: spacingTokens['2'] },
});

/** Story 31.3 (MA-21), rebuilt in Story 35.9 (UX-DR45): the badge detail on the shared `BottomSheet` (its title is the badge name, so focus lands on it; the scrim, the swipe,
 * Android back and the header Close come from the shared sheet; `returnFocusRef` is the tapped tile). The body: the 72 pt glyph box, the line in `body` `text-secondary`, the
 * share message (alert) with its Retry, Share only when `view.showShare` inside the `collapsable={false}` view that carries `shareButtonRef` (the iPad anchor), and one secondary
 * Close. Layout only: `view` (lib/badgesView.ts) holds every word. */
export function BadgeDetailSheet({ visible, view, message, retryLabel, sharing, onShare, onClose, shareButtonRef, returnFocusRef }: BadgeDetailSheetProps) {
  if (!view) return null;
  return (
    <BottomSheet visible={visible} onClose={onClose} title={view.name} returnFocusRef={returnFocusRef}>
      <View style={styles.glyph}>
        <BadgeGlyph glyph={view.glyph} earned={view.earned} large />
      </View>
      {view.line !== '' ? (
        <Text variant="body" themeColor="textSecondary">
          {view.line}
        </Text>
      ) : null}
      {message ? (
        <View style={styles.message}>
          <Text variant="body-small" themeColor="textSecondary" accessibilityRole="alert">
            {message}
          </Text>
          {retryLabel ? <Button label={retryLabel} variant="secondary" onPress={onShare} disabled={sharing} /> : null}
        </View>
      ) : null}
      {view.showShare ? (
        <View ref={shareButtonRef} collapsable={false}>
          <Button label={view.shareLabel} onPress={onShare} loading={sharing} />
        </View>
      ) : null}
      <Button label={view.closeLabel} variant="secondary" onPress={onClose} />
    </BottomSheet>
  );
}
