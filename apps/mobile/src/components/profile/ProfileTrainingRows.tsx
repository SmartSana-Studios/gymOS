import { useTranslation } from 'react-i18next';
import { Pressable, Switch, View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { IconChip } from '@/components/ui/IconChip';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import type { AnonymousRowView } from '@/lib/leaderboardView';

type Props = {
  goalRowLabel: string | null;
  goalRowValue: string | null;
  /** The engagement area is on for this member: My visits, Badges and the Anonymous row show only then. */
  engagementEnabled: boolean;
  badgesRowLabel: string;
  badgesRowValue: string | null;
  /** The Anonymous row's words and state, or null while the leaderboard settings are unread (the row is then left out). */
  anonymousRow: AnonymousRowView | null;
  onToggleAnonymous: (nextHidden: boolean) => void;
  onOpenGoal: () => void;
  onOpenCalendar: () => void;
  onOpenBadges: () => void;
  onOpenLeaderboard: () => void;
  onOpenProgress: () => void;
};

/** Story 36.1 (MA-12): the Training section, as the screen drew it before the split (old styling): the heading and one card with the weekly goal row (not gated), My
 * visits, Badges and the Anonymous row (each behind the engagement flag) and the always-shown Progress row. Props only: every destination is a callback, the router is
 * the screen's. */
export function ProfileTrainingRows({
  goalRowLabel,
  goalRowValue,
  engagementEnabled,
  badgesRowLabel,
  badgesRowValue,
  anonymousRow,
  onToggleAnonymous,
  onOpenGoal,
  onOpenCalendar,
  onOpenBadges,
  onOpenLeaderboard,
  onOpenProgress,
}: Props) {
  const { t } = useTranslation();
  const theme = useTheme();

  function renderAnonymousRow() {
    if (!anonymousRow) return null;
    const row = anonymousRow;
    return (
      <View style={[styles.goalRow, styles.rowDivider, { borderTopColor: theme.border }]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <IconChip icon="eye-slash" tint="primary" />
        </View>
        <View style={styles.goalRowText}>
          <ThemedText type="smallBold">{row.label}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {row.helper}
          </ThemedText>
          <Pressable accessibilityRole="link" onPress={onOpenLeaderboard} hitSlop={Spacing.one}>
            <ThemedText type="link">{row.linkLabel}</ThemedText>
          </Pressable>
        </View>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel={row.accessibilityLabel}
          accessibilityState={{ checked: row.checked, disabled: row.disabled }}
          disabled={row.disabled}
          value={row.checked}
          onValueChange={(next) => onToggleAnonymous(next)}
        />
      </View>
    );
  }

  return (
    <>
      {/* Story 30.1 (MA-12, FR-219): the Training card, between the account card and the rest. One row for now: the weekly goal, which
          opens the MA-23 sheet. The Badges and Anonymous rows come with later stories. */}
      <ThemedText type="default">{t('engage.profile.section')}</ThemedText>
      <Card variant="flat">
        {/* Not a ListItem: its title is a single line and its meta a short label, and this row's value ("3 days, then 4 from Mon 24 Nov") and
            French title must wrap rather than clip at 360pt and large text sizes. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={goalRowLabel ?? t('engage.profile.goal.row')}
          onPress={onOpenGoal}
          style={styles.goalRow}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <IconChip icon="flag" tint="primary" />
          </View>
          <View style={styles.goalRowText}>
            <ThemedText type="smallBold">{t('engage.profile.goal.row')}</ThemedText>
            {goalRowValue && (
              <ThemedText type="small" themeColor="textSecondary">
                {goalRowValue}
              </ThemedText>
            )}
          </View>
          <Icon name="caret-right" size="sm" color="text-secondary" />
        </Pressable>
        {/* Story 30.5 (FR-224): the calendar of visit days, pushed full screen. */}
        {engagementEnabled && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('engage.calendar.title')}
            onPress={onOpenCalendar}
            style={[styles.goalRow, styles.rowDivider, { borderTopColor: theme.border }]}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <IconChip icon="calendar-blank" tint="primary" />
            </View>
            <View style={styles.goalRowText}>
              <ThemedText type="smallBold">{t('engage.calendar.title')}</ThemedText>
            </View>
            <Icon name="caret-right" size="sm" color="text-secondary" />
          </Pressable>
        )}
        {/* Story 31.3 (MA-12, FR-230): the Badges row, "2 of 5", opens the shelf. */}
        {engagementEnabled && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={badgesRowLabel}
            onPress={onOpenBadges}
            style={[styles.goalRow, styles.rowDivider, { borderTopColor: theme.border }]}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <IconChip icon="medal" tint="primary" />
            </View>
            <View style={styles.goalRowText}>
              <ThemedText type="smallBold">{t('engage.profile.badges.row')}</ThemedText>
              {badgesRowValue && (
                <ThemedText type="small" themeColor="textSecondary">
                  {badgesRowValue}
                </ThemedText>
              )}
            </View>
            <Icon name="caret-right" size="sm" color="text-secondary" />
          </Pressable>
        )}
        {/* Story 30.6 (MA-12, FR-227): the Anonymous toggle (on = hidden), its helper line and the link to the board. */}
        {engagementEnabled && renderAnonymousRow()}
        {/* Story 31.4: Progress (body measurements and photos, screens unchanged) left the tab bar for good and is reached from here, in every
            gate state: this row sits outside the engagementEnabled blocks, so the Training card renders for a dark gym with the Weekly goal row and
            this one. It pushes the root stack route /progress (a Back header, no tab bar). */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('engage.profile.progress.row')}
          onPress={onOpenProgress}
          style={[styles.goalRow, styles.rowDivider, { borderTopColor: theme.border }]}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <IconChip icon="chart-line" tint="primary" />
          </View>
          <View style={styles.goalRowText}>
            <ThemedText type="smallBold">{t('engage.profile.progress.row')}</ThemedText>
          </View>
          <Icon name="caret-right" size="sm" color="text-secondary" />
        </Pressable>
      </Card>
    </>
  );
}
