import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NotificationsHeader } from '@/components/notifications/NotificationsHeader';
import { NotificationsList } from '@/components/notifications/NotificationsList';
import { notificationsStyles as styles } from '@/components/notifications/notificationsStyles';
import { ToastHost, useToast } from '@/components/ui/Toast';
import { useTheme } from '@/hooks/use-theme';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { buildNotificationSections, capNoteShown, NOTIFICATION_LIMIT, notificationsErrorBody, notificationsSummary } from '@/lib/notificationsView';
import { screenStateOf } from '@/lib/screenState';
import { supabase } from '@/lib/supabase';
import { getNotificationHistory, markNotificationRead, type NotificationHistoryItem } from '@/services/notificationHistory';
import { getCurrentMember } from '@/services/progress';

// Story 36.12: the type icons, the day groups, the summary and the row label live in lib/notificationsView.ts (pure, tested) and the drawing in components/notifications; this
// file keeps the load flow and the optimistic mark-as-read as the same text, and composes. The one change to what the screen does (UX-DR209): the rows sit inside a scroll
// container, so every row up to the 50-row cap is reachable. A failed mark-as-read still reverts the row and now also shows a toast.

// Review finding: history-only -- the Quiet-gym alerts/Class reminders
// preference toggles were relocated here by Story 6.7, then moved back to
// (tabs)/profile.tsx per user request (they must stay reachable from
// Profile, not exist only here). This screen no longer duplicates them.
function NotificationsContent() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { isConnected } = useOfflineSync();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [history, setHistory] = useState<NotificationHistoryItem[]>([]);
  // Story 36.12: a retry started from the error face keeps the face up with its spinner until the load ends.
  const [retrying, setRetrying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) {
        setLoadError(true);
        return;
      }

      const current = await getCurrentMember(userId);
      if (!current) {
        setLoadError(true);
        return;
      }

      const result = await getNotificationHistory(current.memberId);
      if (result === null) {
        setLoadError(true);
        return;
      }
      setHistory(result);
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const retry = useCallback(async () => {
    setRetrying(true);
    try {
      await load();
    } finally {
      setRetrying(false);
    }
  }, [load]);

  // AC #5: optimistic read-state update -- flips locally first (matching
  // this codebase's established optimistic-update/rollback shape), then
  // persists; rolled back on failure since a silently-stuck-unread row with
  // no visible error is worse than briefly reverting. Story 36.12: the
  // rollback is no longer silent, it shows a toast.
  const handleRowPress = useCallback(
    async (item: NotificationHistoryItem) => {
      if (item.readAt !== null) return;
      const optimisticReadAt = new Date().toISOString();
      setHistory((prev) => prev.map((row) => (row.id === item.id ? { ...row, readAt: optimisticReadAt } : row)));
      const ok = await markNotificationRead(item.id);
      if (!ok) {
        setHistory((prev) => prev.map((row) => (row.id === item.id ? { ...row, readAt: null } : row)));
        toast.show(t('notifications.errorMarkReadFailed'), { kind: 'error' });
      }
    },
    [toast, t],
  );

  // The rows call one function for the screen's life (it changes only with the language): it finds the row in the latest list.
  const historyRef = useRef(history);
  useEffect(() => {
    historyRef.current = history;
  }, [history]);
  const onOpen = useCallback(
    (id: string) => {
      const item = historyRef.current.find((row) => row.id === id);
      if (item) void handleRowPress(item);
    },
    [handleRowPress],
  );
  const onClose = useCallback(() => router.back(), [router]);
  const onRetry = useCallback(() => void retry(), [retry]);

  const face = screenStateOf({
    loading,
    hasLoadedOnce: !loading && !loadError,
    hasData: history.length > 0,
    error: loadError,
    offline: !isConnected,
    retrying,
  });
  const sections = useMemo(() => buildNotificationSections(history, i18n.language, t), [history, i18n.language, t]);
  const summary = face.state === 'content' ? notificationsSummary(history, t) : null;
  const capNote = face.state === 'content' && capNoteShown(history.length) ? t('notifications.capNote', { limit: NOTIFICATION_LIMIT }) : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* The title row and the summary line are never inside the skeleton or the list. */}
      <NotificationsHeader title={t('notifications.title')} summary={summary} onClose={onClose} />
      <NotificationsList
        state={face.state}
        sections={sections}
        errorTitle={t('notifications.errorLoadTitle')}
        errorBody={notificationsErrorBody(isConnected, t)}
        retrying={retrying}
        onRetry={onRetry}
        emptyTitle={t('notifications.emptyTitle')}
        emptyBody={t('notifications.empty')}
        capNote={capNote}
        onOpen={onOpen}
      />
    </SafeAreaView>
  );
}

/** This screen is presented as a native modal, which covers the root toast host, so it hosts its own `ToastHost` (the shared one) to be sure a failed mark-as-read is seen. */
export default function NotificationsScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ToastHost>
        <NotificationsContent />
      </ToastHost>
    </View>
  );
}
