import { Modal, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LeaderboardNotice } from '@/components/LeaderboardNotice';
import { profileStyles as styles } from '@/components/profile/profileStyles';
import { BackControl } from '@/components/ui/BackControl';
import { useTheme } from '@/hooks/use-theme';
import type { NoticeChoice, NoticeView } from '@/lib/leaderboardView';

type Props = {
  visible: boolean;
  /** Leaving (the back control, Android back) closes the modal and marks nothing. */
  onClose: () => void;
  view: NoticeView;
  onChoose: (choice: NoticeChoice) => void;
};

/** Story 36.2 (MA-12): the first-open leaderboard notice in a full-screen modal, the same `LeaderboardNotice` as /leaderboard. Choosing saves; leaving closes it and marks
 * nothing. The back arrow is the shared `BackControl`, and the host pads `screen-margin` (20) so the notice, which is told not to inset itself, sits where it does on
 * /leaderboard. Props only. */
export function ProfileNoticeModal({ visible, onClose, view, onChoose }: Props) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <SafeAreaView style={styles.noticeSafeArea}>
          <View style={styles.noticeBack}>
            <BackControl kind="back" onPress={onClose} />
          </View>
          <LeaderboardNotice inset={false} view={view} onChoose={onChoose} />
        </SafeAreaView>
      </View>
    </Modal>
  );
}
