import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View, type ViewInstance } from 'react-native';

import { CelebrationMiniMonth } from '@/components/CelebrationMiniMonth';
import { Icon } from '@/components/ui/Icon';
import { useGymBranding } from '@/hooks/use-gym-accent-color';
import { resolveTypography } from '@/lib/typography';
import type { ShareComposition, ShareNode } from '@/lib/shareImage';
import {
  SHARE_BRAND_ICON_RADIUS,
  SHARE_BRAND_ICON_SIZE,
  SHARE_BRAND_NAME,
  SHARE_FOOTER_GAP,
  SHARE_FOOTER_HEIGHT,
  SHARE_GAP,
  SHARE_GLYPH_BOX,
  SHARE_GLYPH_RADIUS,
  SHARE_LOGO_RADIUS,
  SHARE_PADDING,
  shareColors,
  shareLogoSize,
  type ShareColors,
} from '@/lib/shareImageStyle';

// Fix pass 2026-12-15: the GymOS app icon, bundled with the app. Static, so the capture never waits for it (unlike the gym's logo, which is fetched).
const BRAND_ICON = require('../../assets/images/icon.png') as number;

export interface ShareImageCompositionProps {
  composition: ShareComposition;
  /** Called once when the logo has loaded or failed (or at once when there is none): the capture waits for it. A failed logo is dropped silently. */
  onLogoSettled: () => void;
}

interface LogoState {
  loaded: () => void;
  failed: () => void;
  dropped: boolean;
  size: number;
}

function renderNode(node: ShareNode, index: number, colors: ShareColors, onLogo: LogoState) {
  // Every text of the image ignores the device's font scale: the picture is a fixed 360 by 640 pt composition, and a large text size must not make it overflow.
  // Its type is the scale's own (never Bold Text) and its colours are the dark set's: nothing here depends on the phone or on the active theme.
  switch (node.kind) {
    case 'logo':
      return onLogo.dropped ? null : (
        <View key={index} style={{ width: onLogo.size, height: onLogo.size, borderRadius: SHARE_LOGO_RADIUS, backgroundColor: colors.logoBackground }}>
          <Image source={{ uri: node.uri }} style={styles.logoImage} resizeMode="contain" onLoad={onLogo.loaded} onError={onLogo.failed} />
        </View>
      );
    case 'glyph':
      return (
        <View key={index} style={[styles.glyph, { backgroundColor: colors.lit, borderColor: colors.border }]}>
          <Icon name={node.icon} size="xl" tint={colors.onLit} />
        </View>
      );
    case 'calendar':
      return <CelebrationMiniMonth key={index} rows={node.rows} colors={{ lit: colors.lit, empty: colors.border }} />;
    case 'text':
      switch (node.role) {
        case 'gymName':
          return (
            <Text key={index} allowFontScaling={false} numberOfLines={1} style={[TEXT.subheading, styles.centered, { color: colors.text }]}>
              {node.text}
            </Text>
          );
        case 'numeral':
          return (
            <Text key={index} allowFontScaling={false} numberOfLines={1} style={[TEXT['celebration-numeral'], styles.centered, { color: colors.text }]}>
              {node.text}
            </Text>
          );
        case 'unit':
          return (
            <Text key={index} allowFontScaling={false} style={[TEXT.label, styles.centered, { color: colors.textSecondary }]}>
              {node.text}
            </Text>
          );
        case 'headline':
        case 'badgeName':
          return (
            <Text key={index} allowFontScaling={false} style={[TEXT.title, styles.centered, { color: colors.text }]}>
              {node.text}
            </Text>
          );
        default:
          return (
            <Text key={index} allowFontScaling={false} style={[TEXT['body-small'], styles.centered, { color: colors.textSecondary }]}>
              {node.text}
            </Text>
          );
      }
  }
}

/** Story 31.3 (FR-231), Story 35.11 (UX-DR17, UX-DR73): the share image, drawn from `buildShareComposition` (lib/shareImage.ts), which decides every node. A fixed
 * 360 by 640 pt box on `background-dark`, captured at 3x for the 1080 by 1920 PNG. It is fixed dark in both themes: every colour comes from `shareColors`
 * (lib/shareImageStyle.ts, the token set's dark values and the gym colour adjusted for dark), and this file reads no theme-following hook, so a Light phone captures
 * the same picture even without the host's dark `ThemeScope`. The gym colour is the one context read (`useGymBranding`, not a theme). It is mounted off screen next
 * to the card and never shown to the member; no layout choice depends on the screen it sits in. Layout only. */
export const ShareImageComposition = forwardRef<ViewInstance, ShareImageCompositionProps>(function ShareImageComposition({ composition, onLogoSettled }, ref) {
  const hasLogo = composition.nodes.some((node) => node.kind === 'logo');
  // A logo that failed is dropped for THAT URL only: another logo URL is tried again.
  const logoUri = composition.nodes.find((node) => node.kind === 'logo');
  const currentLogo = logoUri && logoUri.kind === 'logo' ? logoUri.uri : null;
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const dropped = currentLogo !== null && failedUri === currentLogo;
  // The capture waits for two things: the gym logo (or its absence) and, since the fix pass of 2026-12-15, the bundled GymOS icon, so a capture never has a blank footer icon.
  // `onLogoSettled` is called when both are done, once per settle.
  const logoDone = useRef(false);
  const iconDone = useRef(false);
  const settle = useCallback(() => {
    logoDone.current = true;
    if (iconDone.current) onLogoSettled();
  }, [onLogoSettled]);
  const iconSettled = useCallback(() => {
    iconDone.current = true;
    if (logoDone.current) onLogoSettled();
  }, [onLogoSettled]);
  // With no logo there is nothing to wait for.
  useEffect(() => {
    if (!hasLogo) settle();
  }, [hasLogo, settle]);
  const colors = shareColors(useGymBranding().hex);
  const logoSize = useMemo(() => shareLogoSize(composition), [composition]);
  const onLogo: LogoState = {
    dropped,
    size: logoSize,
    loaded: settle,
    failed: () => {
      setFailedUri(currentLogo);
      settle();
    },
  };
  return (
    <View
      ref={ref}
      collapsable={false}
      style={[styles.canvas, { width: composition.width, height: composition.height, backgroundColor: composition.background }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={styles.content}>
        <View style={styles.column}>{composition.nodes.map((node, index) => renderNode(node, index, colors, onLogo))}</View>
      </View>
      {/* The GymOS mark (fix pass 2026-12-15): once, at the foot of every share image, in the dark set; its room is taken off the logo's budget (shareImageStyle.ts). */}
      <View style={styles.footer}>
        <Image source={BRAND_ICON} style={styles.brandIcon} resizeMode="contain" onLoad={iconSettled} onError={iconSettled} />
        <Text allowFontScaling={false} numberOfLines={1} style={[TEXT.label, { color: colors.text }]}>
          {SHARE_BRAND_NAME}
        </Text>
      </View>
    </View>
  );
});

// The type scale's frozen styles, looked up once at module load; never the device's Bold Text setting.
const TEXT = {
  subheading: resolveTypography('subheading'),
  'celebration-numeral': resolveTypography('celebration-numeral'),
  label: resolveTypography('label'),
  title: resolveTypography('title'),
  'body-small': resolveTypography('body-small'),
} as const;

const styles = StyleSheet.create({
  canvas: {
    padding: SHARE_PADDING,
  },
  // The content sits centred in what the footer leaves; the footer is a row of its own under it.
  content: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    height: SHARE_FOOTER_HEIGHT,
    marginTop: SHARE_FOOTER_GAP,
    flexDirection: 'row',
    // The icon stays before the word in every layout direction: the picture is the same whoever shares it.
    direction: 'ltr',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SHARE_GAP,
  },
  brandIcon: {
    width: SHARE_BRAND_ICON_SIZE,
    height: SHARE_BRAND_ICON_SIZE,
    borderRadius: SHARE_BRAND_ICON_RADIUS,
  },
  column: {
    width: '100%',
    alignItems: 'center',
    gap: SHARE_GAP,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  glyph: {
    width: SHARE_GLYPH_BOX,
    height: SHARE_GLYPH_BOX,
    borderRadius: SHARE_GLYPH_RADIUS,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centered: {
    textAlign: 'center',
  },
});
