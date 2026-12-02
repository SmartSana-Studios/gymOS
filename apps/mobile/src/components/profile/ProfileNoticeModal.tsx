import { useTranslation } from 'react-i18next';
import { Modal, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LeaderboardNotice } from '@/components/LeaderboardNotice';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import type { NoticeChoice, NoticeView } from '@/lib/leaderboardView';

type Props = {
  visible: boolean;
  /** Leaving (the back arrow, Android back) closes the modal and marks nothing. */
  onClose: () => void;
  view: NoticeView;
  onChoose: (choice: NoticeChoice) => void;
};

/** Story 36.1 (MA-12): the first-open leaderboard notice in a full-screen modal, the same `LeaderboardNotice` as /leaderboard. Choosing saves; leaving closes it and marks
 * nothing. Props only. */
export function ProfileNoticeModal({ visible, onClose, view, onChoose }: Props) {
  const { t } = useTranslation();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <ThemedView style={styles.noticeModal}>
        <SafeAreaView style={styles.noticeSafeArea}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={onClose} style={styles.noticeBack}>
            <ThemedText type="default">←</ThemedText>
          </Pressable>
          <LeaderboardNotice inset={false} view={view} onChoose={onChoose} />
        </SafeAreaView>
      </ThemedView>
    </Modal>
  );
}
