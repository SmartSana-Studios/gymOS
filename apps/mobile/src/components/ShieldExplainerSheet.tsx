import type { RefObject } from 'react';
import type { HostInstance } from 'react-native';

import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { ShieldExplainerView } from '@/lib/shieldView';

/** Story 31.1 / MA-09, rebuilt in Story 35.5 (UX-DR45, UX-DR85; MA-24 `sheet-shield`): the Shield explainer on the shared `BottomSheet` (its title is the sheet's `header`,
 * with the Close `x`, the "Drag handle" grabber, scrim, swipe, Android back and focus-to-title all from the shared component). In the body: the `shield` glyph at 32,
 * "You hold 1 of 2." in `body-strong`, the rule in `body`, the next-Shield or maximum line in `text-secondary` when there is one, and one primary "Got it". `returnFocusRef`
 * is the chip's ref: the screen reader's focus goes back to it on close. Layout only: `view` (lib/shieldView.ts) holds every word and every figure. */
export function ShieldExplainerSheet({
  visible,
  view,
  onClose,
  returnFocusRef,
}: {
  visible: boolean;
  view: ShieldExplainerView;
  onClose: () => void;
  returnFocusRef?: RefObject<HostInstance | null>;
}) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={view.title} returnFocusRef={returnFocusRef}>
      <Icon name="shield" size="lg" color="text-secondary" />
      <Text variant="body-strong">{view.holding}</Text>
      <Text variant="body">{view.body}</Text>
      {view.nextLine ? (
        <Text variant="body" themeColor="textSecondary">
          {view.nextLine}
        </Text>
      ) : null}
      <Button label={view.gotIt} onPress={onClose} />
    </BottomSheet>
  );
}
