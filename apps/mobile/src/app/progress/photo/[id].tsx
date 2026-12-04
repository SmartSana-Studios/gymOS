import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/ladder/AppHeader';
import { ProgressPhotoFrame } from '@/components/progress/ProgressPhotoFrame';
import { progressStyles as styles } from '@/components/progress/progressStyles';
import { Icon } from '@/components/ui/Icon';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { formatShortDate } from '@/lib/localeFormat';
import { getProgressPhotoSignedUrl } from '@/lib/photo-upload';
import { photoBoxHeight, photoViewerState, validLoggedAt } from '@/lib/progressEntriesView';
import { setProgressPhotoSharing } from '@/services/progress';

/** Story 10.3 Task 6: resolves Story 10.2's deferred photo-sharing-toggle
 * UI -- the first caller of `setProgressPhotoSharing()` (zero callers
 * before this screen, per Story 10.2's own documented Scope Boundary).
 * Reached via `router.push({ pathname, params })` from the Progress
 * screen's photo grid (Task 5), which already has the photo's id/path/
 * shared-state in hand from its own `loadProgressScreenData` fetch --
 * params carry that data across so this screen needs no re-fetch of the
 * `progress_photos` row itself, only a signed URL for the image.
 *
 * Story 36.6 (MA-29): drawn as the "Photo viewer" on the shared components; the data flow and the sharing toggle below are the same text. The grid also passes the optional
 * `loggedAt` param (the entry's date) so the photo carries a date label; the three original params keep their shape. */
export default function ProgressPhotoDetailScreen() {
  const { id, photoPath, sharedWithCoach, loggedAt } = useLocalSearchParams<{
    id: string;
    photoPath: string;
    sharedWithCoach: string;
    loggedAt?: string;
  }>();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const mountedRef = useRef(true);
  useEffect(() => {
    // Set on every run: React re-runs effects on a mounted screen (a live code update does), and a flag left false makes every later load return early.
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  // Initialised from photoPath, and re-derived during render if it ever
  // changes, rather than reset inside the effect below -- those were two
  // synchronous setStates in an effect body (react-hooks/set-state-in-effect)
  // and they also meant the screen painted a spinner for one frame before the
  // "no photoPath" guard turned it off. The prev-value comparison keeps this
  // exactly equivalent to the effect it replaces, including the param-change
  // case (which a route param on a detail screen does not actually hit --
  // a different photo pushes a new screen -- but equivalence is cheaper to
  // keep than to reason about).
  const [loadingImage, setLoadingImage] = useState(!!photoPath);
  const [prevPhotoPath, setPrevPhotoPath] = useState(photoPath);
  if (prevPhotoPath !== photoPath) {
    setPrevPhotoPath(photoPath);
    setLoadingImage(!!photoPath);
  }
  const [shared, setShared] = useState(sharedWithCoach === '1');
  const [togglePending, setTogglePending] = useState(false);
  const [toggleError, setToggleError] = useState(false);

  useEffect(() => {
    // Review finding: guards against an undefined route param -- reachable
    // via the Expo Router state-restoration quirk this story's own
    // docs/decisions.md entry already flags, not just normal internal
    // navigation (which always supplies photoPath).
    if (!photoPath) {
      return;
    }
    let cancelled = false;
    getProgressPhotoSignedUrl(photoPath)
      .then((url) => {
        if (cancelled) return;
        setSignedUrl(url);
        setLoadingImage(false);
      })
      .catch(() => {
        if (cancelled) return;
        setSignedUrl(null);
        setLoadingImage(false);
      });
    return () => {
      cancelled = true;
    };
  }, [photoPath]);

  // Same optimistic-flip/rollback-on-failure shape as profile.tsx's
  // `handleToggleQuietGymAlerts` -- flip immediately, revert only if the
  // write fails, no separate Save action.
  async function handleToggleShared() {
    if (togglePending || !id) return;
    const previous = shared;
    setTogglePending(true);
    setToggleError(false);
    setShared(!previous);
    try {
      const { error } = await setProgressPhotoSharing(id, !previous);
      if (error && mountedRef.current) {
        setShared(previous);
        setToggleError(true);
      }
    } finally {
      if (mountedRef.current) setTogglePending(false);
    }
  }

  const photoDate = validLoggedAt(loggedAt);
  const photoLabel = photoDate ? t('progress.photoDetail.photoLabel', { date: formatShortDate(photoDate, i18n.language) }) : t('progress.photoDetail.photoLabelUndated');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* The title row sits above the photo, never over it. */}
        <AppHeader title={t('progress.photoDetail.title')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))} />

        <ScrollView contentContainerStyle={[styles.viewerContent, { paddingBottom: insets.bottom + spacingTokens['7'] }]}>
          <View style={styles.padded}>
            <ProgressPhotoFrame
              state={photoViewerState(loadingImage, signedUrl)}
              uri={signedUrl}
              height={photoBoxHeight(windowHeight)}
              label={photoLabel}
              loadingLabel={t('common.loading')}
              failureText={t('progress.photoDetail.errorLoadFailed')}
              onImageError={() => setSignedUrl(null)}
            />
          </View>

          <View style={styles.padded}>
            <SwitchRow
              label={t('progress.photoDetail.shareLabel')}
              helper={t('progress.photoDetail.shareDescription')}
              value={shared}
              disabled={togglePending}
              onValueChange={() => void handleToggleShared()}
            />
          </View>

          {toggleError ? (
            <LiveAlert message={t('progress.photoDetail.errorToggleFailed')} role="alert" style={styles.viewerError}>
              <View style={styles.viewerErrorIcon}>
                <Icon name="warning-circle" size="sm" color="status-danger-text" />
              </View>
              <Text variant="body-small" style={[styles.viewerErrorText, { color: colors.status.danger.text }]}>
                {t('progress.photoDetail.errorToggleFailed')}
              </Text>
            </LiveAlert>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}
