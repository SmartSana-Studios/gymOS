import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { IconChip, type IconChipTint } from '@/components/ui/IconChip';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { INFO_STATUS } from '@/constants/info-status';
import type { IconName } from '@/constants/icons';
import { badgeColors } from '@/constants/status-roles';
import { STATUS_COLORS, statusLabelKey, type BadgeStatus } from '@/constants/subscription-status';
import { useTheme } from '@/hooks/use-theme';
import type { HomeSessionsText, HomeStatusNote } from '@/lib/homeView';

// Epic 15 (Story 15.3): only grace_period's `warning` icon is inherited from
// the pre-existing inline glyph -- the other four are new choices (see the
// story's own Dev Notes table for rationale). no_plan uses IconChip's
// `neutral` tint (added during Story 15.2's code review, 2026-09-02),
// matching STATUS_COLORS.no_plan's own muted/no-active-signal treatment.
const STATUS_ICON_CHIP: Record<BadgeStatus, { icon: IconName; tint: IconChipTint }> = {
  active: { icon: 'check-circle', tint: 'success' },
  expiring_soon: { icon: 'clock', tint: 'warning' },
  grace_period: { icon: 'warning', tint: 'warning' },
  expired: { icon: 'warning-circle', tint: 'danger' },
  no_plan: { icon: 'info', tint: 'neutral' },
};

/** Story 34.3: the status card (chip, status word, plan name, the expiry note and the sessions line). Everything but the colour lookup arrives built:
 * `note` and `sessions` come from lib/homeView.ts, which owns the status and date rules. A tap opens the plan. */
export function HomeStatusCard({
  badgeStatus,
  planName,
  note,
  sessions,
  onPress,
}: {
  badgeStatus: BadgeStatus;
  planName: string | null;
  note: HomeStatusNote | null;
  sessions: HomeSessionsText | null;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const statusColors = badgeColors(STATUS_COLORS[badgeStatus], theme.colors);
  const info = theme.colors.status[INFO_STATUS];
  const sessionsColor = sessions
    ? sessions.tone === 'success'
      ? theme.colors.status.success.text
      : sessions.tone === 'neutral'
        ? theme.textSecondary
        : info.text
    : null;

  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <Card variant="raised" style={styles.statusCard}>
        {/* Review finding: decorative, redundant with the status
            label text right below it -- ListItem.tsx hides its own
            leading IconChip from screen readers the same way. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <IconChip icon={STATUS_ICON_CHIP[badgeStatus].icon} tint={STATUS_ICON_CHIP[badgeStatus].tint} />
        </View>
        <View style={styles.statusTextGroup}>
          <ThemedText type="smallBold" style={{ color: statusColors.text }}>
            {t(statusLabelKey[badgeStatus])}
          </ThemedText>
          {planName && <ThemedText type="default">{planName}</ThemedText>}
          {note && (
            <ThemedText type="small" style={{ color: statusColors.text }}>
              {note.kind === 'days' ? (
                <>
                  {note.prefix}
                  <ThemedText type="statNumeral" style={{ color: statusColors.text }}>
                    {note.count}
                  </ThemedText>
                  {note.suffix}
                </>
              ) : (
                note.text
              )}
            </ThemedText>
          )}
          {sessions && (
            <View style={styles.sessionsLine}>
              <Icon name="ticket" size="xs" tint={sessionsColor ?? undefined} />
              <ThemedText type="small" style={{ color: sessionsColor ?? undefined, flexShrink: 1 }}>
                {sessions.text}
              </ThemedText>
            </View>
          )}
          {sessions?.lapseCaption && (
            <ThemedText type="small" themeColor="textSecondary">
              {sessions.lapseCaption}
            </ThemedText>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sessionsLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  statusTextGroup: {
    flex: 1,
    gap: Spacing.half,
  },
});
