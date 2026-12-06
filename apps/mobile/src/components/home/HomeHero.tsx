import { Pressable, StyleSheet, View } from 'react-native';

import { CountUpNumeral } from '@/components/CountUpNumeral';
import { PHOTOS } from '@/components/ladder/photos';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { PillButton } from '@/components/ladder/PillButton';
import { Button } from '@/components/ui/Button';
import { FocusRing, useFocusRing } from '@/components/ui/FocusRing';
import { Icon } from '@/components/ui/Icon';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import type { HeroActionId, HomeHeroView } from '@/lib/homeHero';

/** 2026-12-04, after the Ladder home on Mobbin: a notice card closed by a bar in the gym colour (status, plan, the first quiet action), then one tall photo card
 * holding the largest element and the primary action. Prop-only: `lib/homeHero.ts` still decides and words everything. */
export function HomeHero({ hero, onAction }: { hero: HomeHeroView; topSpace: number; onAction: (id: HeroActionId) => void }) {
  const accent = useAccent();
  const { colors } = useTheme();
  const barFocus = useFocusRing();
  const { largest } = hero;
  const [first, ...rest] = hero.quiet;
  return (
    <View style={styles.hero}>
      <View style={[styles.notice, { backgroundColor: colors.surface }]}>
        <View style={styles.noticeBody}>
          <StatusChip role={hero.chip.role} icon={hero.chip.icon} label={hero.chip.label} />
          {hero.planName ? <Text variant="subheading">{hero.planName}</Text> : null}
          {hero.sentence ? (
            <Text variant="body-small" themeColor="textSecondary">
              {hero.sentence}
            </Text>
          ) : null}
        </View>
        {first ? (
          <Pressable accessibilityRole="button" onPress={() => onAction(first.id)} onFocus={barFocus.onFocus} onBlur={barFocus.onBlur} style={[styles.bar, { backgroundColor: accent.fill }]}>
            <Text variant="body-strong" style={{ color: accent.onAccent }}>
              {first.label}
            </Text>
            <Icon name="caret-right" size="xs" tint={accent.onAccent} />
            {/* Inside the bar (the card clips outside it), in the colour made to read on the gym colour. */}
            <FocusRing visible={barFocus.focused} radius={NOTICE_RADIUS} color={accent.onAccent} inside />
          </Pressable>
        ) : null}
      </View>

      <PhotoCard photo={PHOTOS.press} height={300} title={largest.kind === 'headline' ? largest.text : undefined} subtitle={largest.kind === 'numeral' ? largest.caption : undefined} lead={largest.kind === 'numeral' ? <CountUpNumeral value={largest.value} label={largest.spoken} /> : null}>
        <PillButton label={hero.primary.label} onPress={() => onAction(hero.primary.id)} />
      </PhotoCard>

      {rest.length > 0 && (
        <View style={styles.quietRow}>
          {rest.map((action) => (
            <Button key={action.id} label={action.label} variant="tertiary" size="compact" onPress={() => onAction(action.id)} />
          ))}
        </View>
      )}
    </View>
  );
}

const NOTICE_RADIUS = 20;

const styles = StyleSheet.create({
  hero: { gap: spacingTokens['4'] },
  notice: { borderRadius: NOTICE_RADIUS, overflow: 'hidden' },
  noticeBody: { padding: spacingTokens['4'], gap: spacingTokens['2'], alignItems: 'flex-start' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacingTokens['4'], minHeight: spacingTokens['touch-min-android'] },
  quietRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacingTokens['6'], rowGap: spacingTokens['2'] },
});
