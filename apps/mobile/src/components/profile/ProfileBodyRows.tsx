import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { profileStyles as styles } from '@/components/profile/profileStyles';
import { Card } from '@/components/ui/Card';
import { ListItem } from '@/components/ui/ListItem';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  onOpenBodyProfile: () => void;
  onLogEntry: () => void;
};

/** Story 36.1 (MA-12): the card under Training with the Body profile row (`/onboarding/body-profile?from=profile`) and the Log a progress entry row (it opens
 * `LogEntrySheet`, which the screen hosts). Story 10.1's note stays true: Body profile reuses the onboarding screen itself, skippable-safe to revisit, with no
 * dependency on onboarding_completed_at; its own card, separate from the account settings card (Story 15.4 AC #1). Props only. */
export function ProfileBodyRows({ onOpenBodyProfile, onLogEntry }: Props) {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Card variant="flat">
      <ListItem
        icon="scales"
        tint="primary"
        title={t('profile.bodyProfile')}
        meta="→"
        onPress={onOpenBodyProfile}
      />
      <View style={[styles.rowDivider, { borderTopColor: theme.border }]}>
        <ListItem
          icon="plus-circle"
          tint="accent"
          title={t('profile.logProgressEntry')}
          onPress={onLogEntry}
        />
      </View>
    </Card>
  );
}
