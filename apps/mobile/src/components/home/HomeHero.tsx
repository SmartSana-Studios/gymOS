import { StyleSheet, View } from 'react-native';

import { CountUpNumeral } from '@/components/CountUpNumeral';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import type { HeroActionId, HomeHeroView } from '@/lib/homeHero';

/**
 * Story 34.4 (MA-09, UX-DR39): the one hero module on Home. `surface-raised`, `xl` radius with the `hero-notch` end-bottom corner, padding 24, and in order:
 * the status chip, the plan name (`body-strong`), one sentence (`body`), the largest element (the numeral in `hero-numeral` with its `body-small`
 * `text-secondary` caption, or a status headline in `headline` carrying the header role), the one primary button and the quiet text actions. It never holds
 * a list. Prop-only: `lib/homeHero.ts` decides and words everything, the screen maps an action id to its route. The gym accent is the primary button and the
 * streak flame, nothing else (UX-DR180).
 */
export function HomeHero({ hero, topSpace, onAction }: { hero: HomeHeroView; topSpace: number; onAction: (id: HeroActionId) => void }) {
  const accent = useAccent();
  const { largest } = hero;
  return (
    <Card variant="raised" style={[styles.hero, { marginTop: topSpace }]}>
      <StatusChip role={hero.chip.role} icon={hero.chip.icon} label={hero.chip.label} />
      {hero.planName ? <Text variant="body-strong">{hero.planName}</Text> : null}
      {hero.sentence ? <Text variant="body">{hero.sentence}</Text> : null}
      {largest.kind === 'numeral' ? (
        <View style={styles.numeralGroup}>
          <CountUpNumeral value={largest.value} label={largest.spoken} />
          <View style={styles.captionRow}>
            {largest.unit === 'weeks' && <Icon name="flame" size="xs" weight="fill" tint={accent.fill} />}
            <Text variant="body-small" themeColor="textSecondary" style={styles.caption}>
              {largest.caption}
            </Text>
          </View>
        </View>
      ) : (
        <Text variant="headline" accessibilityRole="header">
          {largest.text}
        </Text>
      )}
      <Button label={hero.primary.label} onPress={() => onAction(hero.primary.id)} />
      {hero.quiet.length > 0 && (
        <View style={styles.quietRow}>
          {hero.quiet.map((action) => (
            <Button key={action.id} label={action.label} variant="tertiary" size="compact" onPress={() => onAction(action.id)} />
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: {
    padding: spacingTokens['6'],
    borderRadius: radiusTokens.xl,
    borderBottomEndRadius: radiusTokens['hero-notch'],
    gap: spacingTokens['3'],
  },
  numeralGroup: {
    gap: spacingTokens['1'],
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacingTokens['1'],
  },
  caption: {
    flexShrink: 1,
  },
  quietRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacingTokens['2'],
  },
});
