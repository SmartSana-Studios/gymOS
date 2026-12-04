import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text as RNText, View, type AccessibilityActionEvent, type GestureResponderEvent } from 'react-native';

import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { setTextSize, TEXT_SIZE_VALUES, useTextSize } from '@/lib/textSizeStore';

const THUMB = 24;
const LAST = TEXT_SIZE_VALUES.length - 1;

/** PREVIEW (2026-12-04), after the text size screens of XChat and Grok on Mobbin: a stepped slider from a small A to a large A, with a live preview under it. A tap or
 * a drag resizes the whole app at once. A screen reader adjusts it one step at a time. */
export function TextSizeControl() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const accent = useAccent();
  const size = useTextSize();
  const index = TEXT_SIZE_VALUES.indexOf(size);
  const [width, setWidth] = useState(0);

  const choose = (next: number) => {
    const value = TEXT_SIZE_VALUES[Math.min(LAST, Math.max(0, next))];
    if (value) setTextSize(value);
  };
  const pick = (event: GestureResponderEvent) => {
    if (width > THUMB) choose(Math.round(((event.nativeEvent.locationX - THUMB / 2) / (width - THUMB)) * LAST));
  };
  const step = (event: AccessibilityActionEvent) => choose(index + (event.nativeEvent.actionName === 'increment' ? 1 : -1));
  const sizeName = { small: t('profile.textSize.small'), standard: t('profile.textSize.standard'), large: t('profile.textSize.large'), xlarge: t('profile.textSize.xlarge') }[size];
  const at = (i: number) => (i / LAST) * Math.max(0, width - THUMB);

  return (
    <View style={[styles.row, { borderTopColor: colors.border }]}>
      <View style={styles.heading}>
        <Text variant="body-strong">{t('profile.textSize.title')}</Text>
        <Text variant="body-small" themeColor="textSecondary">
          {sizeName}
        </Text>
      </View>
      <View style={styles.slider}>
        <RNText style={[styles.smallA, { color: colors.textSecondary }]} accessible={false}>
          A
        </RNText>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('profile.textSize.title')}
          accessibilityValue={{ text: sizeName }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={step}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={pick}
          onResponderMove={pick}
          style={styles.track}>
          <View pointerEvents="none" style={styles.inner}>
            <View style={[styles.line, { backgroundColor: colors.border }]} />
            <View style={[styles.line, styles.done, { backgroundColor: accent.fill, width: at(index) }]} />
            {TEXT_SIZE_VALUES.map((value, i) => (
              <View key={value} style={[styles.stop, { start: at(i) + THUMB / 2 - 4, backgroundColor: i <= index ? accent.fill : colors.border }]} />
            ))}
            <View style={[styles.thumb, { start: at(index), backgroundColor: colors.textPrimary, borderColor: accent.fill }]} />
          </View>
        </View>
        <RNText style={[styles.largeA, { color: colors.textPrimary }]} accessible={false}>
          A
        </RNText>
      </View>
      <View style={[styles.preview, { backgroundColor: colors.background, borderColor: colors.border }]}>
        <Text variant="body-strong">{t('profile.textSize.sampleTitle')}</Text>
        <Text variant="body-small">{t('profile.textSize.sample')}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacingTokens['1'], paddingTop: spacingTokens['2'], borderTopWidth: 1 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacingTokens['3'] },
  slider: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['3'] },
  // The two A marks show the ends of the scale, so they do not follow the chosen size.
  smallA: { fontSize: 12, fontFamily: 'Barlow_600SemiBold' },
  largeA: { fontSize: 22, fontFamily: 'Barlow_600SemiBold' },
  track: { flex: 1, height: spacingTokens['touch-min-android'] },
  inner: { flex: 1, justifyContent: 'center' },
  line: { position: 'absolute', start: THUMB / 2, end: THUMB / 2, height: 4, borderRadius: 2 },
  done: { end: undefined },
  stop: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
  thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 4 },
  preview: { borderRadius: radiusTokens.md, borderWidth: 1, paddingVertical: spacingTokens['2'], paddingHorizontal: spacingTokens['3'] },
});
