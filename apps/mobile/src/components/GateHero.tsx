import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { GateIdentity } from '@/components/GateIdentity';
import { PHOTOS } from '@/components/ladder/photos';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { spacingTokens } from '@/constants/tokens';

const HERO_HEIGHT = 200;

/** Ladder look (2026-12-06): the top of a gate screen (Awaiting registration, Suspended): a photo card on the screen margin (the `rack` photo, equipment only) that carries the gym's
 * identity (37.9) on its scrim, in the white words every photo card uses. The identity slot keeps its reserved height and draws nothing when no name or logo was read. The photo
 * is the platform's, never recoloured by the gym's accent: a gate shows platform colours only. Props only; the card is decorative, so it is not one accessible element (the
 * gym's name is read once, as the text it is). */
function GateHeroBase({ name, logoUri }: { name: string | null; logoUri: string | null }) {
  return (
    <View style={styles.hero}>
      <PhotoCard photo={PHOTOS.rack} height={HERO_HEIGHT}>
        <GateIdentity name={name} logoUri={logoUri} onPhoto />
      </PhotoCard>
    </View>
  );
}

export const GateHero = memo(GateHeroBase);

const styles = StyleSheet.create({
  hero: { paddingTop: spacingTokens['2'] },
});
