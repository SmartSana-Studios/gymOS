import { forwardRef, useCallback, useEffect, useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View, type ViewInstance } from 'react-native';

import { CelebrationMiniMonth } from '@/components/CelebrationMiniMonth';
import { Icon } from '@/components/ui/Icon';
import { useGymBranding } from '@/hooks/use-gym-accent-color';
import { resolveTypography } from '@/lib/typography';
import type { ShareComposition, ShareNode } from '@/lib/shareImage';
import { SHARE_GAP, SHARE_GLYPH_BOX, SHARE_GLYPH_RADIUS, SHARE_LOGO_RADIUS, SHARE_PADDING, shareColors, shareLogoSize, type ShareColors } from '@/lib/shareImageStyle';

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
  const settle = useCallback(() => onLogoSettled(), [onLogoSettled]);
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
      <View style={styles.column}>{composition.nodes.map((node, index) => renderNode(node, index, colors, onLogo))}</View>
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
    justifyContent: 'center',
    alignItems: 'center',
    padding: SHARE_PADDING,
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
