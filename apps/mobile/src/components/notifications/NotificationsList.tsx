import { useMemo } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotificationsHero } from '@/components/notifications/NotificationsHero';
import { NotificationRow } from '@/components/notifications/NotificationRow';
import { NotificationsSkeleton } from '@/components/notifications/NotificationsSkeleton';
import { notificationsStyles as styles } from '@/components/notifications/notificationsStyles';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { GroupCard } from '@/components/ui/GroupCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { notificationRowStacks } from '@/lib/largeFontLayout';
import type { NotificationSection } from '@/lib/notificationsView';
import type { ScreenState } from '@/lib/screenState';

type Props = {
  /** Which of the four faces to show (`screenStateOf`). */
  state: ScreenState;
  sections: NotificationSection[];
  /** The hero card's values (`notificationsHero`): the unread count and the summary sentence. */
  hero: { count: number; line: string };
  errorTitle: string;
  errorBody: string;
  /** A retry started from the error face is in flight: the face stays up and its button spins. */
  retrying: boolean;
  onRetry: () => void;
  emptyTitle: string;
  emptyBody: string;
  /** The one-line "latest 50" note, or null when fewer than the cap are loaded. */
  capNote: string | null;
  /** Stable for the screen's life: a row calls it with its id. */
  onOpen: (id: string) => void;
};

/** MA-25 (UX-DR130, UX-DR140 to UX-DR145, UX-DR209): the list under the title row. A first load is the skeleton; a failed first load is the error face; an empty history is the
 * hero card and the empty state with a bell; otherwise the hero card, then the day headers and each day's rows in one `GroupCard` (Ladder look, 2026-12-06) inside a `ScrollView`, so every row up to the 50-row cap is reachable (the service caps the list, so
 * nothing needs virtualising), then the cap note. Rows are memoised components and `onOpen` is the one function for the screen's life, so marking one row read re-renders that
 * row only. The bottom safe-area inset is the content's own padding: the screen's `SafeAreaView` adds none. It takes view models and callbacks only: no query, no routing. */
export function NotificationsList({ state, sections, hero, errorTitle, errorBody, retrying, onRetry, emptyTitle, emptyBody, capNote, onOpen }: Props) {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const stacked = notificationRowStacks(fontScale);
  const contentStyle = useMemo(() => ({ paddingBottom: insets.bottom + spacingTokens['4'] }), [insets.bottom]);

  if (state === 'skeleton') return <NotificationsSkeleton />;
  if (state === 'error') {
    return (
      <LiveAlert message={[errorTitle, errorBody]} role="alert" style={styles.state}>
        <ErrorFace title={errorTitle} body={errorBody} onRetry={onRetry} retrying={retrying} />
      </LiveAlert>
    );
  }
  return (
    <ScrollView style={styles.list} contentContainerStyle={contentStyle}>
      <NotificationsHero count={hero.count} line={hero.line} />
      {state === 'empty' ? (
        <View style={styles.state}>
          <EmptyState icon="bell" title={emptyTitle} body={emptyBody} />
        </View>
      ) : null}
      {sections.map((section) => (
        <View key={section.key}>
          {section.title ? <SectionHeader title={section.title} /> : null}
          <GroupCard>
            {section.data.map((item, index) => (
              <NotificationRow
                key={item.id}
                id={item.id}
                title={item.title}
                body={item.body}
                time={item.time}
                unread={item.unread}
                icon={item.icon}
                role={item.role}
                label={item.label}
                stacked={stacked}
                divider={index < section.data.length - 1}
                onOpen={onOpen}
              />
            ))}
          </GroupCard>
        </View>
      ))}
      {capNote ? (
        <View style={styles.capNote}>
          <Text variant="body-small" themeColor="textSecondary">
            {capNote}
          </Text>
        </View>
      ) : null}
    </ScrollView>
  );
}
