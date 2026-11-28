import { memo, useMemo } from 'react';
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
  body: string;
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

function NoticeCardBase({ title, body, tone = 'info', icon, action }: NoticeCardProps) {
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
    <View style={cardStyle}>
      <View style={styles.glyph}>
        <Icon name={icon ?? BANNER_ICONS[tone]} size={spec.glyphSize} tint={spec.glyphColor} />
      </View>
      <View style={styles.body}>
        <Text variant={spec.titleType} accessibilityRole="header">
          {title}
        </Text>
        <Text variant={spec.bodyType}>{body}</Text>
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
