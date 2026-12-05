import { memo, useMemo, type ReactNode, type Ref } from 'react';
import type { HostInstance } from 'react-native';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { useTheme } from '@/hooks/use-theme';
import { emptyStateSpec } from '@/lib/ui/feedbackSpec';

/**
 * Story 32.10 (UX-DR79, UX-DR142; DESIGN.md "Empty state"): what an empty list
 * says. Start-aligned, never centred, and never vertically centred either: the
 * block starts `hero-top` (48) under what is above it. A 48-pt `text-secondary`
 * glyph (or `image`, the slot only Classes and Progress photos fill), a
 * `heading`, one `body` `text-secondary` sentence that says what will appear
 * and what to do, and at most one secondary action.
 */
export interface EmptyStateProps {
  title: string;
  body: string;
  /** The list-specific glyph. Ignored when `image` is given. */
  icon?: IconName;
  /** The image slot (Classes and Progress photos only); replaces the glyph. */
  image?: ReactNode;
  /** The one secondary action. */
  action?: { label: string; onPress: () => void };
  /** Story 36.5: the action button's native element, so a screen can return the screen reader's focus to it when a sheet it opened closes. Additive. */
  actionRef?: Ref<HostInstance>;
}

const styles = StyleSheet.create({
  block: { alignItems: 'flex-start' },
  action: { alignSelf: 'flex-start' },
});

function EmptyStateBase({ title, body, icon, image, action, actionRef }: EmptyStateProps) {
  const theme = useTheme();
  const spec = emptyStateSpec(theme.colors);
  const blockStyle = useMemo(() => [styles.block, { paddingTop: spec.topSpace, gap: spec.gap }], [spec]);
  const bodyStyle = useMemo(() => ({ color: spec.bodyColor }), [spec.bodyColor]);
  return (
    <View style={blockStyle}>
      {image ?? (icon ? <Icon name={icon} size={spec.iconSize} tint={spec.iconColor} /> : null)}
      <Text variant={spec.titleType} accessibilityRole="header">
        {title}
      </Text>
      <Text variant={spec.bodyType} style={bodyStyle}>
        {body}
      </Text>
      {action ? (
        <View style={styles.action}>
          <Button ref={actionRef} label={action.label} variant="secondary" onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

export const EmptyState = memo(EmptyStateBase);
