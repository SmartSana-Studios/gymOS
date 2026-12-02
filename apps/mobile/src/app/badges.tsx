import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BadgeDetailSheet } from '@/components/BadgeDetailSheet';
import { BadgeShelfSkeleton, BadgeTile } from '@/components/BadgeTile';
import { ShareImageHost } from '@/components/ShareImageHost';
import { BackControl } from '@/components/ui/BackControl';
import { Banner } from '@/components/ui/Banner';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { RefreshRow } from '@/components/ui/RefreshRow';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useBadges } from '@/hooks/use-badges';
import { GymAccentColorProvider } from '@/hooks/use-gym-accent-color';
import { useShareContext } from '@/hooks/use-share-context';
import { useShareImage } from '@/hooks/use-share-image';
import { useSession } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import type { BadgeCode } from '@/lib/badgeCodes';
import { shelfColumns, shelfLayout } from '@/lib/badgeShelf';
import { buildSheetView } from '@/lib/badgesView';
import { showMiniCalendar } from '@/lib/celebrationView';
import { useOfflineSync } from '@/lib/offline-sync-context';
import { shareMessageKey, shareRetryKey } from '@/lib/shareFlow';
import type { ShareImageInput } from '@/lib/shareImage';

/** Story 31.3 (MA-21, FR-230, FR-231), redrawn in Story 35.9 (UX-DR44, UX-DR135, UX-DR143, UX-DR144, UX-DR163): the Badge Shelf, pushed from the Streak tab's badges row, the Profile
 * "Badges" row and the celebration's [See your badges]. Layout only: the hook (hooks/use-badges.ts) loads, caches and sequences, the view model (lib/badgesView.ts) decides every tile
 * state and every word, and `lib/badgeShelf.ts` decides which badge is the hero and how the other four fall into rows. Top to bottom: the title row, the offline banner (tiles shown from the
 * device copy), the hero (the latest earned badge, the first visit badge while nothing is earned), the "2 of 5 earned" sentence (only once one is earned), the grid of the other four, the
 * footnote and the Refresh row. Tapping a tile opens the detail sheet on the shared `BottomSheet`; an earned badge there can be shared (the image is built on the device, from local data,
 * and works offline). */
export default function BadgesScreen() {
  return (
    <GymAccentColorProvider>
      <BadgesScreenContent />
    </GymAccentColorProvider>
  );
}

function BadgesScreenContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useTheme();
  const { session, gymId } = useSession();
  const { isConnected } = useOfflineSync();
  const { view, rows, refreshing, refresh } = useBadges(isConnected, session?.user.id ?? null, gymId);
  const { height, fontScale } = useWindowDimensions();
  const columns = shelfColumns(fontScale);
  const layout = useMemo(() => shelfLayout(view.tiles, rows, columns), [view.tiles, rows, columns]);

  // The last opened badge stays in state while the sheet plays its exit; `sheetOpen` is what the sheet and the share flow follow.
  const [openCode, setOpenCode] = useState<BadgeCode | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const lastTile = useMemo(() => view.tiles.find((tile) => tile.code === openCode) ?? null, [view.tiles, openCode]);
  const openTile = sheetOpen ? lastTile : null;

  // The tapped tile's host node, for the screen reader's focus to return to when the sheet closes.
  const tileNodes = useRef<Partial<Record<BadgeCode, HostInstance | null>>>({});
  const returnFocusRef = useRef<HostInstance | null>(null);
  const registerNode = useCallback((code: BadgeCode, node: HostInstance | null) => {
    tileNodes.current[code] = node;
  }, []);
  const open = useCallback((code: BadgeCode) => {
    returnFocusRef.current = tileNodes.current[code] ?? null;
    setOpenCode(code);
    setSheetOpen(true);
  }, []);
  const close = useCallback(() => setSheetOpen(false), []);

  // What the share image of the open badge needs besides the badge itself: the gym's name and logo, and (where there is room) this month's lit days.
  const roomForCalendar = showMiniCalendar(height, fontScale);
  const { branding, calendar } = useShareContext(openTile?.earned === true, gymId, roomForCalendar);

  const shareInput = useMemo<ShareImageInput | null>(
    () =>
      openTile?.earned
        ? {
            subject: { kind: 'badge', code: openTile.code, name: openTile.name, glyph: openTile.glyph, earnedOnText: openTile.dateText },
            gymName: branding?.name ?? null,
            logoUrl: branding?.logoUrl ?? null,
            calendar,
            t,
          }
        : null,
    [openTile, branding, calendar, t],
  );
  const { buttonRef: shareButtonRef, captureViewRef: shareCaptureRef, ...share } = useShareImage(shareInput);
  const sheetView = useMemo(() => (lastTile ? buildSheetView(lastTile, t, share.canShare) : null), [lastTile, t, share.canShare]);
  const messageKey = shareMessageKey(share.status);
  const retryKey = shareRetryKey(share.status);
  const onRefresh = useCallback(() => void refresh(), [refresh]);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <BackControl kind="back" onPress={() => router.back()} />
          <View style={styles.headerText}>
            <Text variant="title" accessibilityRole="header">
              {view.title}
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}>
          <View style={styles.column}>
            {view.face === 'tiles' && !isConnected ? <Banner tone="warning" message={t('engage.badges.offline.banner')} /> : null}

            {view.face === 'loading' ? <BadgeShelfSkeleton columns={columns} /> : null}

            {view.face === 'error' ? (
              <View accessibilityRole="alert" accessibilityLiveRegion="polite">
                <ErrorFace title={t('engage.badges.errorTitle')} body={t('engage.badges.errorBody')} onRetry={onRefresh} retrying={refreshing} />
              </View>
            ) : null}

            {view.face === 'tiles' && layout ? (
              <>
                <BadgeTile tile={layout.hero} hero onPress={open} onRef={registerNode} />

                {layout.showSummary && view.summary ? (
                  <Text variant="subheading" accessibilityRole="header">
                    {view.summary}
                  </Text>
                ) : null}

                <View style={styles.grid}>
                  {layout.gridRows.map((row) => (
                    <View key={row[0].code} style={styles.gridRow}>
                      {row.map((tile) => (
                        <View key={tile.code} style={styles.cell}>
                          <BadgeTile tile={tile} onPress={open} onRef={registerNode} />
                        </View>
                      ))}
                      {row.length < columns ? <View style={styles.cell} /> : null}
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            <Text variant="body-small" themeColor="textSecondary">
              {view.footnote}
            </Text>

            {view.face === 'tiles' ? <RefreshRow onRefresh={onRefresh} refreshing={refreshing} /> : null}
          </View>
        </ScrollView>
      </SafeAreaView>

      <BadgeDetailSheet
        visible={sheetOpen}
        view={sheetView}
        message={messageKey ? t(messageKey) : null}
        retryLabel={retryKey ? t(retryKey) : null}
        sharing={share.status === 'sharing'}
        onShare={() => void share.share()}
        onClose={close}
        shareButtonRef={shareButtonRef}
        returnFocusRef={returnFocusRef}
      />
      <ShareImageHost composition={share.composition} captureRef={shareCaptureRef} onLogoSettled={share.onLogoSettled} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['2'],
    paddingHorizontal: spacingTokens['screen-margin'],
    minHeight: spacingTokens['touch-min'],
  },
  headerText: {
    flex: 1,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacingTokens['screen-margin'],
    paddingTop: spacingTokens['section-gap'],
    paddingBottom: spacingTokens['section-gap'],
  },
  column: {
    width: '100%',
    maxWidth: spacingTokens['content-max-width'],
    gap: spacingTokens['5'],
  },
  grid: {
    gap: spacingTokens['3'],
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacingTokens['3'],
  },
  cell: {
    flex: 1,
  },
});
