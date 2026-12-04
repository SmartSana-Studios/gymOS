import { useTranslation } from 'react-i18next';

import { ProfileSwitchBlock } from '@/components/profile/ProfileSwitchBlock';
import { ProfileMenu, ProfileMenuRow } from '@/components/profile/ProfileMenu';
import { SwitchRow } from '@/components/ui/SwitchRow';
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
  /** The one line under the switch while it is disabled for lack of a connection; undefined when connected. */
  anonymousOfflineReason: string | undefined;
  onToggleAnonymous: (nextHidden: boolean) => void;
  onOpenGoal: () => void;
  onOpenCalendar: () => void;
  onOpenBadges: () => void;
  onOpenLeaderboard: () => void;
  onOpenProgress: () => void;
  onOpenBodyProfile: () => void;
  onLogEntry: () => void;
};

/** Story 36.2 (MA-12): the Training group: the section header and plain divided rows with no icon: the weekly goal (not gated; its value, which may wrap, is the meta
 * line), My visits, Badges and the Anonymous row (each behind the engagement flag), then the always-shown Progress, Body profile (`/onboarding/body-profile?from=profile`)
 * and Log progress entry (it opens `LogEntrySheet`, which the screen hosts). The rows that read as one phrase carry the hook's full label, since a pressable row with a
 * label hides its children from a screen reader. Props only: every destination is a callback, the router is the screen's. */
export function ProfileTrainingRows({
  goalRowLabel,
  goalRowValue,
  engagementEnabled,
  badgesRowLabel,
  badgesRowValue,
  anonymousRow,
  anonymousOfflineReason,
  onToggleAnonymous,
  onOpenGoal,
  onOpenCalendar,
  onOpenBadges,
  onOpenLeaderboard,
  onOpenProgress,
  onOpenBodyProfile,
  onLogEntry,
}: Props) {
  const { t } = useTranslation();

  function renderAnonymousRow() {
    if (!anonymousRow) return null;
    const row = anonymousRow;
    return (
      <>
        <ProfileSwitchBlock>
          <SwitchRow
            label={row.label}
            helper={row.helper}
            value={row.checked}
            disabled={row.disabled}
            disabledReason={anonymousOfflineReason}
            onValueChange={(next) => onToggleAnonymous(next)}
          />
        </ProfileSwitchBlock>
        <ProfileMenuRow icon="ranking" title={row.linkLabel} accessibilityRole="link" onPress={onOpenLeaderboard} />
      </>
    );
  }

  return (
    <ProfileMenu title={t('engage.profile.section')}>
      <ProfileMenuRow
        icon="flag"
        title={t('engage.profile.goal.row')}
        meta={goalRowValue ?? undefined}
        accessibilityLabel={goalRowLabel ?? t('engage.profile.goal.row')}
        onPress={onOpenGoal}
      />
      {/* Story 30.5 (FR-224): the calendar of visit days, pushed full screen. */}
      {engagementEnabled && <ProfileMenuRow icon="calendar-blank" title={t('engage.calendar.title')} accessibilityLabel={t('engage.calendar.title')} onPress={onOpenCalendar} />}
      {/* Story 31.3 (MA-12, FR-230): the Badges row, "2 of 5", opens the shelf. */}
      {engagementEnabled && <ProfileMenuRow icon="medal" title={t('engage.profile.badges.row')} meta={badgesRowValue ?? undefined} accessibilityLabel={badgesRowLabel} onPress={onOpenBadges} />}
      {/* Story 30.6 (MA-12, FR-227): the Anonymous toggle (on = hidden), its helper line and the link to the board. */}
      {engagementEnabled && renderAnonymousRow()}
      {/* Story 31.4: Progress left the tab bar for good and is reached from here, in every gate state: this row sits outside the engagementEnabled blocks. It pushes the
          root stack route /progress. */}
      <ProfileMenuRow icon="chart-line" title={t('engage.profile.progress.row')} accessibilityLabel={t('engage.profile.progress.row')} onPress={onOpenProgress} />
      {/* Story 10.1 and 15.4: Body profile reuses the onboarding screen itself, skippable-safe to revisit. */}
      <ProfileMenuRow icon="scales" title={t('profile.bodyProfile')} onPress={onOpenBodyProfile} />
      <ProfileMenuRow icon="plus-circle" title={t('profile.logProgressEntry')} onPress={onLogEntry} divider={false} />
    </ProfileMenu>
  );
}
