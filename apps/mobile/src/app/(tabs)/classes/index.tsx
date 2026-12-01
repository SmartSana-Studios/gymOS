import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClassesAvailableList } from '@/components/ClassesAvailableList';
import { ClassesBookingsList } from '@/components/ClassesBookingsList';
import { ClassesToast } from '@/components/ClassesToast';
import { classesStyles as styles } from '@/components/classesStyles';
import { Banner } from '@/components/ui/Banner';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset } from '@/constants/theme';
import { spacingTokens } from '@/constants/tokens';
import { useClasses } from '@/hooks/use-classes';

/** MA-16. Story 35.1: the screen only composes. Loading, booking, cancelling, the `tab` route param and the toast timer are in `hooks/use-classes.ts`; the two
 * sub-tab bodies are `components/ClassesAvailableList.tsx` and `components/ClassesBookingsList.tsx`; the row rules are in `lib/classBookings.ts`.
 *
 * Story 35.2: top to bottom, the title in `headline`, the segmented control, the offline banner (the one reason line for the disabled Book and Cancel), then the list of the
 * active sub-tab, which brings its own day strip, divided rows, states and Refresh row. The toast is `components/ClassesToast.tsx`. */
export default function ClassesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const classes = useClasses();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={[styles.padded, styles.header]}>
          <Text variant="headline" accessibilityRole="header">
            {t('classes.title')}
          </Text>
        </View>

        <View style={[styles.padded, styles.segmentedControl]}>
          <SegmentedControl
            options={[
              { value: 'available' as const, label: t('classes.tabAvailable') },
              { value: 'bookings' as const, label: t('classes.tabMyBookings') },
            ]}
            value={classes.activeTab}
            onChange={classes.setActiveTab}
          />
        </View>

        {!classes.isConnected && (
          <View style={[styles.padded, styles.banner]}>
            <Banner tone="warning" message={t('classes.offlineBanner')} />
          </View>
        )}

        {classes.activeTab === 'available' && (
          <ClassesAvailableList
            rows={classes.available}
            loading={classes.availableLoading}
            loadError={classes.availableLoadError}
            refreshing={classes.availableRefreshing}
            expandedSessionId={classes.expandedSessionId}
            bookingBusyId={classes.bookingBusyId}
            isConnected={classes.isConnected}
            onRefresh={() => void classes.handleAvailableRefresh()}
            onRetry={() => void classes.handleAvailableRetry()}
            onToggleExpanded={classes.toggleExpanded}
            onBook={(session) => void classes.handleBook(session)}
          />
        )}

        {classes.activeTab === 'bookings' && (
          <ClassesBookingsList
            rows={classes.bookings}
            loading={classes.bookingsLoading}
            loadError={classes.bookingsLoadError}
            refreshing={classes.bookingsRefreshing}
            cancelBusyId={classes.cancelBusyId}
            isConnected={classes.isConnected}
            onRefresh={() => void classes.handleBookingsRefresh()}
            onRetry={() => void classes.handleBookingsRetry()}
            onCancelPress={classes.handleCancelPress}
            onBrowseAvailable={() => classes.setActiveTab('available')}
          />
        )}

        {classes.toast && <ClassesToast text={classes.toast} bottom={insets.bottom + BottomTabInset + spacingTokens['4']} />}
      </SafeAreaView>
    </ThemedView>
  );
}
