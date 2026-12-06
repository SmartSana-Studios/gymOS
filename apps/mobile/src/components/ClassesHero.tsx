import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { PHOTOS } from '@/components/ladder/photos';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { spacingTokens } from '@/constants/tokens';
import type { ClassesHeroView } from '@/lib/classesHero';

const HERO_HEIGHT = 180;

/** Classes, in the Ladder look (2026-12-06): a photo card on the screen margin (the `back` photo, no faces). With a booking it is "Your next class" as the tag, the class name
 * as the title and the day and time under it; with none, the selected day's header as the title and its class count under it. One accessible element that reads all of it.
 * Props only: `lib/classesHero.ts` decides every word. */
function ClassesHeroBase({ hero }: { hero: ClassesHeroView }) {
  return (
    <View style={styles.block} accessible accessibilityLabel={hero.spoken}>
      <PhotoCard photo={PHOTOS.back} height={HERO_HEIGHT} tag={hero.tag ?? undefined} title={hero.title} subtitle={hero.subtitle} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['2'] },
});

export const ClassesHero = memo(ClassesHeroBase);
