import { memo, useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { useTheme } from '@/hooks/use-theme';
import { BANNER_ICONS, noticeCardSpec, type BannerTone } from '@/lib/ui/feedbackSpec';

/**
 * Story 32.10 (UX-DR75; DESIGN.md "Notice card and comeback card"): a card for a
 * notice the member can act on once. `surface` with a `border`, radius `lg`,
 * padding 16, a `subheading` title, a `body` text and one tertiary action. The
 * tone sits only in the leading 20-pt glyph (`status-info-text` for the
 * post-sync denial notice), never in the fill. Never raised: no shadow and no
 * elevation, in either theme.
 */
export interface NoticeCardProps {
  title: string;
  /** The `body` line. Optional since Story 35.5: a card whose content is `children` leaves it out. */
  body?: string;
  /** Story 35.5: drawn inside the body column, after the text (the comeback card's segments). */
  children?: ReactNode;
  /** Story 35.5: when set the card is one accessible element read as this sentence, and everything inside it is hidden from assistive technology. */
  accessibilityLabel?: string;
  /** The tone of the leading glyph. Defaults to info. */
  tone?: BannerTone;
  /** A glyph other than the tone's default. */
  icon?: IconName;
  /** The one tertiary action (for example "Got it"). */
  action?: { label: string; onPress: () => void };
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'flex-start' },
  glyph: { paddingTop: 2 },
  body: { flex: 1, gap: 4 },
  action: { alignSelf: 'flex-start' },
});

const HIDDEN = Object.freeze({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

function NoticeCardBase({ title, body, children, accessibilityLabel, tone = 'info', icon, action }: NoticeCardProps) {
  const theme = useTheme();
  const spec = noticeCardSpec(tone, theme.colors);
  const cardStyle = useMemo(
    () => [
      styles.card,
      { backgroundColor: spec.background, borderColor: spec.border, borderWidth: spec.borderWidth, borderRadius: spec.radius, padding: spec.padding, gap: spec.gap },
    ],
    [spec],
  );
  return (
    <View style={cardStyle} {...(accessibilityLabel ? { accessible: true, accessibilityLabel } : null)}>
      <View style={styles.glyph}>
        <Icon name={icon ?? BANNER_ICONS[tone]} size={spec.glyphSize} tint={spec.glyphColor} />
      </View>
      <View style={styles.body} {...(accessibilityLabel ? HIDDEN : null)}>
        <Text variant={spec.titleType} accessibilityRole={accessibilityLabel ? undefined : 'header'}>
          {title}
        </Text>
        {body ? <Text variant={spec.bodyType}>{body}</Text> : null}
        {children}
        {action ? (
          <View style={styles.action}>
            <Button label={action.label} variant="tertiary" size="compact" onPress={action.onPress} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

export const NoticeCard = memo(NoticeCardBase);
