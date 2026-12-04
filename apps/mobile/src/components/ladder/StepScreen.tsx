import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode, Ref } from 'react';
import { StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { HEADLINE_MAX_SCALE, PhotoWash } from '@/components/ladder/AuthScreen';
import { BackControl } from '@/components/ui/BackControl';
import { FormFrame } from '@/components/ui/FormFrame';
import { Text } from '@/components/ui/Text';
import { colorTokens, radiusTokens, spacingTokens } from '@/constants/tokens';
import { useKeyboardShown } from '@/hooks/use-keyboard-shown';
import { useHighContrast, ThemeScope } from '@/lib/theme-context';
import { resolveTheme, type Theme } from '@/lib/themeResolve';
import { useTheme } from '@/hooks/use-theme';

const BAND_SHARE = 0.2;
const BAND_MIN = 112;
const BAND_MAX = 184;
/** French writes a space before "?" and the like: drawn as a no-break space, so a large headline never leaves the mark alone on a line. */
const SPACE_BEFORE_PUNCTUATION = / (?=[?!:;])/g;

export interface StepScreenProps {
  photo: number;
  /** Absent on a step with no back control. */
  onBack?: () => void;
  /** The step indicator, above the headline. */
  progress?: ReactNode;
  title: string;
  /** For a step that moves the screen reader focus to its title. */
  titleRef?: Ref<HostInstance>;
  subtitle?: string;
  /** The pinned action area: the pill and anything that explains it. */
  action: ReactNode;
  children: ReactNode;
}

/** The one layout of the sign-up steps (owner, 2026-12-04, after the approved sign-in screens): a photo band that fades into the page with the back control on it, the step
 * indicator, an uppercase headline, the step's content, and the pill pinned above the keyboard (the shared form frame). Always dark, like sign-in. The band is above the scroll
 * view, so content never runs over the photo, and it is not drawn while the keyboard is up, which gives its height to the form. */
export function StepScreen(props: StepScreenProps) {
  return (
    <ThemeScope scheme="dark">
      <StepBody {...props} />
    </ThemeScope>
  );
}

/** The colours a step screen reads for itself: the screen sits outside the frame's dark scope, so it asks for the dark ones. */
export function useSignUpTheme(): Theme {
  return resolveTheme('dark', useHighContrast());
}

function StepBody({ photo, onBack, progress, title, titleRef, subtitle, action, children }: StepScreenProps) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboardShown = useKeyboardShown();
  const isFocused = useIsFocused();
  const bandHeight = insets.top + Math.round(Math.min(BAND_MAX, Math.max(BAND_MIN, height * BAND_SHARE)));
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {isFocused ? <StatusBar style="light" /> : null}
      {/* The band takes the top inset and the form frame the bottom one, so each is applied once. */}
      <SafeAreaView style={styles.screen} edges={['left', 'right']}>
        <View style={{ paddingTop: insets.top, height: keyboardShown ? undefined : bandHeight }}>
          {keyboardShown ? null : (
            <View style={styles.photo}>
              <PhotoWash photo={photo} />
            </View>
          )}
          {onBack ? (
            <View style={styles.top}>
              <View style={styles.back}>
                <BackControl kind="back" onPress={onBack} />
              </View>
            </View>
          ) : null}
        </View>
        <FormFrame action={action}>
          <View style={styles.body}>
            {progress}
            <View style={styles.heading}>
              <Text ref={titleRef} variant="headline" accessibilityRole="header" maxFontSizeMultiplier={HEADLINE_MAX_SCALE} style={styles.upper}>
                {title.replace(SPACE_BEFORE_PUNCTUATION, '\u00a0')}
              </Text>
              {subtitle ? (
                <Text variant="body" themeColor="textSecondary">
                  {subtitle}
                </Text>
              ) : null}
            </View>
            {children}
          </View>
        </FormFrame>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  photo: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
  top: { minHeight: spacingTokens['touch-min-android'], paddingHorizontal: spacingTokens['3'], alignItems: 'flex-start', justifyContent: 'center' },
  back: { borderRadius: radiusTokens.full, backgroundColor: colorTokens['scanner-scrim'] },
  body: { gap: spacingTokens['5'] },
  heading: { gap: spacingTokens['2'] },
  upper: { textTransform: 'uppercase' },
});
