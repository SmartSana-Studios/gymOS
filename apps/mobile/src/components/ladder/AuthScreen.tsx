import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useId, type ReactNode } from 'react';
import { KeyboardAvoidingView, Image as MarkImage, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { BackControl } from '@/components/ui/BackControl';
import { Text } from '@/components/ui/Text';
import { colorTokens, radiusTokens, spacingTokens } from '@/constants/tokens';
import { useKeyboardShown } from '@/hooks/use-keyboard-shown';
import { useTheme } from '@/hooks/use-theme';
import { ThemeScope } from '@/lib/theme-context';
import { pinnedBottomPadding } from '@/lib/ui/formFrameSpec';

const BLACK = colorTokens['scanner-ground'];
const PHOTO_SHARE = 0.7;
const APP_NAME = 'GymOS';
/** How far the uppercase headline of the lockout and the sign-up steps follows the system font size. At 200% on a 360-wide screen a long French word in capitals ("D'EXPÉRIENCE")
 * would be broken in two; the headline is already large text. Everything else scales in full. */
export const HEADLINE_MAX_SCALE = 1.4;

/** A photo that fades into the page: darkened at the top for the status bar and the back control, the page colour at its foot. Fills its parent. Shared by the sign-in frame and the
 * photo band of the sign-up steps. */
export function PhotoWash({ photo }: { photo: number }) {
  const { colors } = useTheme();
  // One gradient id per instance: screens stay mounted under each other, and the browser build resolves a repeated id to the first (hidden) one.
  const washId = `photo-wash-${useId().replace(/[^a-z0-9]/gi, '')}`;
  return (
    <>
      <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={washId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={BLACK} stopOpacity="0.6" />
            <Stop offset="0.35" stopColor={BLACK} stopOpacity="0.35" />
            <Stop offset="0.72" stopColor={colors.background} stopOpacity="0.85" />
            <Stop offset="1" stopColor={colors.background} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${washId})`} />
      </Svg>
    </>
  );
}

/** Owner, 2026-12-04, after the Ladder sign-in screens on Mobbin: a photo that fades into the page, with the words and controls stacked at the foot. Always dark, because
 * the words sit on and under a photo. The keyboard lifts the stack; the photo stays. */
export function AuthScreen({ photo, onBack, children }: { photo: number; onBack?: () => void; children: ReactNode }) {
  return (
    <ThemeScope scheme="dark">
      <AuthBody photo={photo} onBack={onBack}>
        {children}
      </AuthBody>
    </ThemeScope>
  );
}

function AuthBody({ photo, onBack, children }: { photo: number; onBack?: () => void; children: ReactNode }) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardShown = useKeyboardShown();
  const isFocused = useIsFocused();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {isFocused ? <StatusBar style="light" /> : null}
      <View style={[styles.photo, { height: Math.round(height * PHOTO_SHARE) }]}>
        <PhotoWash photo={photo} />
      </View>
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <View style={styles.top}>
          {onBack ? (
            <View style={styles.back}>
              <BackControl kind="back" onPress={onBack} />
            </View>
          ) : null}
        </View>
        <KeyboardAvoidingView style={styles.screen} behavior="padding">
          <ScrollView
            style={styles.screen}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[styles.content, { paddingBottom: pinnedBottomPadding(spacingTokens['4'], insets.bottom, keyboardShown) }]}>
            <View style={styles.column}>{children}</View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

/** The app's mark and name, above the first screen's headline. */
export function AuthBrand() {
  return (
    <View style={styles.brand}>
      <MarkImage style={styles.mark} source={require('@/assets/images/icon.png')} accessible={false} />
      <Text variant="subheading" style={styles.brandName}>
        {APP_NAME}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  photo: { position: 'absolute', top: 0, start: 0, end: 0, pointerEvents: 'none' },
  top: { minHeight: spacingTokens['touch-min-android'], paddingHorizontal: spacingTokens['3'], alignItems: 'flex-start', justifyContent: 'center' },
  back: { borderRadius: radiusTokens.full, backgroundColor: colorTokens['scanner-scrim'] },
  content: { flexGrow: 1, justifyContent: 'flex-end', paddingTop: spacingTokens['4'], paddingHorizontal: spacingTokens['screen-margin'] },
  column: { width: '100%', maxWidth: spacingTokens['content-max-width'], alignSelf: 'center', gap: spacingTokens['4'] },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'] },
  mark: { width: 40, height: 40, borderRadius: radiusTokens.control },
  brandName: { textTransform: 'uppercase', letterSpacing: 1 },
});
