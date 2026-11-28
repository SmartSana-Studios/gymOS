import { memo, useEffect, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useTheme } from '@/hooks/use-theme';
import { announce, hitSlopFor, liveRegionProps, TOUCH_MIN } from '@/lib/a11y';
import { bannerSpec, type BannerTone } from '@/lib/ui/feedbackSpec';

/**
 * Story 32.10 (UX-DR74, UX-DR144, UX-DR145, UX-DR146; DESIGN.md "Banner"): an
 * inline notice under the title row, never over content and never a toast. Its
 * tone is `warning` (offline, pending, a failed save), `info` (notices the
 * member acknowledges) or `neutral` (the suspended wording); there is no
 * danger tone. The tint is the background, the tone's text colour is the text
 * and the glyph, so it is never colour alone. It stays until the condition
 * ends (the screen stops rendering it) or the member taps "Got it" (pass
 * `onDismiss`).
 *
 * `message` is any string: the "temporarily unavailable" wording and the ban on
 * billing words and on "check your connection" stay each screen's copy.
 *
 * Announced politely: a polite live region on Android, `announce()` on iOS
 * (which has none), once when it appears or its message changes; never both.
 *
 * The "Got it" action is the tertiary look (a text action) but its label takes
 * the tone's text colour, not the gym accent: the adjusted accent text is only
 * proven against background, surface and surface-raised and drops to 4.26:1 on
 * the light info and neutral tints.
 */
export interface BannerProps {
  tone: BannerTone;
  message: string;
  /** A glyph other than the tone's default. */
  icon?: IconName;
  /** Shows the "Got it" action; called when it is tapped. */
  onDismiss?: () => void;
  /** Set false when the screen announces the same thing itself. */
  announceOnShow?: boolean;
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-start', gap: spacingTokens['3'] },
  glyph: { paddingTop: 2 },
  body: { flex: 1 },
  action: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: TOUCH_MIN.ios, borderRadius: radiusTokens.control },
  underline: { textDecorationLine: 'underline' },
});

const ACTION_SLOP = hitSlopFor(TOUCH_MIN.android, TOUCH_MIN.ios, Platform.OS);

function BannerBase({ tone, message, icon, onDismiss, announceOnShow = true }: BannerProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const spec = bannerSpec(tone, theme.colors);

  // iOS has no live regions, so the one polite announcement is an event; Android reads the live region below instead.
  useEffect(() => {
    if (announceOnShow && Platform.OS !== 'android') announce(message);
  }, [message, announceOnShow]);

  const containerStyle = useMemo(
    () => [
      styles.container,
      { backgroundColor: spec.background, borderRadius: spec.radius, paddingVertical: spec.paddingVertical, paddingHorizontal: spec.paddingHorizontal },
    ],
    [spec],
  );
  const textStyle = useMemo(() => ({ color: spec.foreground }), [spec.foreground]);

  return (
    <View style={containerStyle} {...(announceOnShow ? liveRegionProps('polite', Platform.OS) : null)}>
      <View style={styles.glyph}>
        <Icon name={icon ?? spec.icon} size={spec.iconSize} tint={spec.foreground} />
      </View>
      <View style={styles.body}>
        <Text variant={spec.type} style={textStyle}>
          {message}
        </Text>
        {onDismiss ? <DismissAction label={t('common.gotIt')} color={spec.foreground} onPress={onDismiss} /> : null}
      </View>
    </View>
  );
}

function DismissAction({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  const focus = useFocusRing();
  const labelStyle = useMemo(() => [styles.underline, { color }], [color]);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onFocus={focus.onFocus}
      onBlur={focus.onBlur}
      hitSlop={ACTION_SLOP}
      style={styles.action}>
      <Text variant="button" style={labelStyle}>
        {label}
      </Text>
      <FocusRing visible={focus.focused} radius={radiusTokens.control} />
    </Pressable>
  );
}

export const Banner = memo(BannerBase);
