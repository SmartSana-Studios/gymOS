import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { ThemedText } from '@/components/themed-text';
import { Brand } from '@/constants/brand';
import { INFO_STATUS } from '@/constants/info-status';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCheckInTime, type CheckInOverlayKind, type CheckInOverlayTone } from '@/lib/checkinView';

const TONE_BACKGROUND: Record<Exclude<CheckInOverlayTone, 'info'>, string> = {
  success: '#4ADE80',
  warning: '#B8860B',
  denied: '#B3261E',
};

/** Story 34.7: the full-screen result overlay of Check In, one component for every result. `kind` (from `resolveCheckInOverlay`, never `none`) picks the icon,
 * title, body and buttons; `tone` picks the colour: success green, warning amber, denied red, or the platform info status from the theme. Props only: the
 * dismiss, pay and close actions come in as callbacks, so the expired overlay can keep not calling `onDismiss`. `checkedInAt` and `offline` feed the success
 * line, `price` the session-required body, `canPayInApp` whether Pay now is offered. */
export function CheckInOverlay({
  kind,
  tone,
  checkedInAt,
  offline,
  price,
  canPayInApp,
  onDismiss,
  onPayNow,
  onClose,
}: {
  kind: Exclude<CheckInOverlayKind, 'none'>;
  tone: CheckInOverlayTone;
  checkedInAt: string | null;
  offline: boolean;
  price: string;
  canPayInApp: boolean;
  onDismiss: () => void;
  onPayNow: () => void;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  // Epic 32 review: the label on the solid info fill is the role's own on-fill colour (black on the dark fill, 5.7:1; white on the light one), not a fixed white (3.68:1 in dark).
  const { fill: infoFill, onFill: infoOnFill } = useTheme().colors.status[INFO_STATUS];
  const background = tone === 'info' ? infoFill : TONE_BACKGROUND[tone];

  if (kind === 'success') {
    return (
      <View style={[styles.overlay, { backgroundColor: background }]}>
        <ThemedText style={styles.overlayIcon}>✓</ThemedText>
        <ThemedText type="subtitle" style={styles.centeredText}>
          {t('checkin.checkedIn')}
        </ThemedText>
        {checkedInAt && (
          <ThemedText type="default" style={styles.centeredText}>
            {offline
              ? t('checkin.checkedInSyncing', { time: formatCheckInTime(checkedInAt, i18n.language) })
              : formatCheckInTime(checkedInAt, i18n.language)}
          </ThemedText>
        )}
      </View>
    );
  }

  if (kind === 'already-checked-in') {
    return (
      <View style={[styles.overlay, { backgroundColor: background }]}>
        <ThemedText style={styles.overlayIcon}>⚠</ThemedText>
        <ThemedText type="subtitle" style={styles.centeredText}>
          {t('checkin.alreadyCheckedInTitle')}
        </ThemedText>
        <ThemedText type="default" style={styles.centeredText}>
          {t('checkin.alreadyCheckedInBody')}
        </ThemedText>
        <OverlayButton label={t('common.ok')} onPress={onDismiss} />
      </View>
    );
  }

  if (kind === 'session-required') {
    return (
      <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={[styles.overlay, { backgroundColor: background }]}>
        <Icon name="ticket" size="xl" tint={infoOnFill} />
        <ThemedText type="subtitle" style={[styles.centeredText, { color: infoOnFill }]}>
          {t('checkin.sessionRequiredTitle')}
        </ThemedText>
        <ThemedText type="default" style={[styles.centeredText, { color: infoOnFill }]}>
          {t('checkin.sessionRequiredBody', { price })}
        </ThemedText>
        {canPayInApp && <OverlayButton label={t('checkin.payNow')} onPress={onPayNow} />}
        <Pressable accessibilityRole="button" onPress={onClose} style={canPayInApp ? styles.overlayLinkButton : styles.overlayButton}>
          <ThemedText style={canPayInApp ? { color: infoOnFill } : styles.overlayButtonLabel}>{t('checkin.sessionSeeFrontDesk')}</ThemedText>
        </Pressable>
      </View>
    );
  }

  if (kind === 'offline-verify') {
    return (
      <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.overlay, { backgroundColor: background }]}>
        <Icon name="hourglass" size="xl" tint={infoOnFill} />
        <ThemedText type="subtitle" style={[styles.centeredText, { color: infoOnFill }]}>
          {t('checkin.offlineVerifyTitle')}
        </ThemedText>
        <ThemedText type="default" style={[styles.centeredText, { color: infoOnFill }]}>
          {t('checkin.offlineVerifyBody')}
        </ThemedText>
        <OverlayButton label={t('common.ok')} onPress={onDismiss} />
      </View>
    );
  }

  if (kind === 'denied-expired') {
    return (
      <View style={[styles.overlay, { backgroundColor: background }]}>
        <ThemedText style={styles.overlayIcon}>✕</ThemedText>
        <ThemedText type="subtitle" style={styles.centeredText}>
          {t('checkin.deniedExpiredTitle')}
        </ThemedText>
        <ThemedText type="default" style={styles.centeredText}>
          {t('checkin.deniedExpiredBody')}
        </ThemedText>
        <OverlayButton label={t('checkin.seeFrontDesk')} onPress={onClose} />
      </View>
    );
  }

  // wrong-qr, network-error, gym-suspended: one warning frame, the text differs.
  return (
    <View style={[styles.overlay, { backgroundColor: background }]}>
      <ThemedText style={styles.overlayIcon}>⚠</ThemedText>
      {kind === 'wrong-qr' ? (
        <>
          <ThemedText type="subtitle" style={styles.centeredText}>
            {t('checkin.wrongQrTitle')}
          </ThemedText>
          <ThemedText type="default" style={styles.centeredText}>
            {t('checkin.wrongQrBody')}
          </ThemedText>
        </>
      ) : (
        <ThemedText type="default" style={styles.centeredText}>
          {kind === 'gym-suspended' ? t('common.gymSuspended') : t('checkin.errorNetwork')}
        </ThemedText>
      )}
      <OverlayButton label={t('common.tryAgain')} onPress={onDismiss} />
    </View>
  );
}

function OverlayButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.overlayButton}>
      <ThemedText style={styles.overlayButtonLabel}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centeredText: {
    textAlign: 'center',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.five,
  },
  overlayIcon: {
    fontSize: 48,
  },
  overlayButton: {
    marginTop: Spacing.three,
    backgroundColor: '#ffffff',
    borderRadius: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.five,
    alignItems: 'center',
  },
  overlayLinkButton: {
    marginTop: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    alignItems: 'center',
  },
  overlayButtonLabel: {
    color: Brand.primary,
    fontWeight: '600',
  },
});
