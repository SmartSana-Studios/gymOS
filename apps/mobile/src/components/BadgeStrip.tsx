import { memo } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import type { BadgeStripGlyph } from '@/lib/badgesView';
import { STRIP_CARD_INSET, STRIP_MARGIN, stripContentWidth, stripMedalSize } from '@/lib/badgesView';

/** The Streak tab's badges (owner, 2026-12-15: "it is down there, just odd, meanwhile it's something important"): one card in place of the plain list row. The title
 * ("5 of 5 badges") and a caret on the first line, and under it the five badges as round medals in shelf order: an earned one a solid `accent-fill` circle with its glyph
 * in `on-accent`, one still to earn a 1 pt `border` circle with the glyph in `text-secondary` (never a padlock). The medals are decoration and hidden from assistive
 * technology: the card is one button with `accessibilityLabel` (the count), and the shape tells earned from locked as well as the colour. With `glyphs` empty
 * (the rows are not known yet) only the title shows. Layout only: `title` and `glyphs` come from lib/badgesView.ts. */
export interface BadgeStripProps {
  title: string;
  glyphs: readonly BadgeStripGlyph[];
  accessibilityLabel: string;
  onPress: () => void;
}

const CARD_BORDER = 1;
const CARD_INSET = STRIP_CARD_INSET;
const MARGIN = STRIP_MARGIN;

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: MARGIN },
  card: { borderRadius: radiusTokens.lg, borderWidth: CARD_BORDER, padding: CARD_INSET - CARD_BORDER, gap: spacingTokens['3'] },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['2'] },
  title: { flex: 1 },
  medals: { flexDirection: 'row', justifyContent: 'space-between' },
  medal: { alignItems: 'center', justifyContent: 'center' },
});

function BadgeStripBase({ title, glyphs, accessibilityLabel, onPress }: BadgeStripProps) {
  const theme = useTheme();
  const accent = useAccent();
  const focus = useFocusRing();
  const { width } = useWindowDimensions();
  const size = stripMedalSize(stripContentWidth(width));
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        onFocus={focus.onFocus}
        onBlur={focus.onBlur}
        style={({ pressed }) => [styles.card, { backgroundColor: pressed ? theme.colors.surfaceRaised : theme.colors.surface, borderColor: theme.colors.border }]}>
        <View style={styles.head}>
          <Text variant="body-strong" style={styles.title}>
            {title}
          </Text>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Icon name="caret-right" size="sm" color="text-secondary" />
          </View>
        </View>
        {glyphs.length > 0 ? (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.medals}>
            {glyphs.map((medal) => (
              <View
                key={medal.code}
                style={[
                  styles.medal,
                  { width: size, height: size, borderRadius: radiusTokens.full },
                  medal.earned ? { backgroundColor: accent.fill } : { borderWidth: 1, borderColor: theme.colors.border },
                ]}>
                {medal.earned ? <Icon name={medal.glyph} size="md" tint={accent.onAccent} /> : <Icon name={medal.glyph} size="md" color="text-secondary" />}
              </View>
            ))}
          </View>
        ) : null}
        <FocusRing visible={focus.focused} radius={radiusTokens.lg} />
      </Pressable>
    </View>
  );
}

export const BadgeStrip = memo(BadgeStripBase);
