import { View } from 'react-native';

import { PHOTOS } from '@/components/ladder/photos';
import { PhotoCard } from '@/components/ladder/PhotoCard';
import { planStyles as styles } from '@/components/plan/planStyles';
import type { StatusRole } from '@/lib/themeResolve';

type Props = {
  name: string;
  /** The status word, drawn as the photo's tag. The role is kept for callers that draw a chip; the tag is words only, so colour was never the only cue. */
  status: { role: StatusRole; label: string };
  /** The one summary line: the price per period. */
  summary: string;
};

/** MA-13, in the Ladder look (2026-12-06): a photo card on the screen margin (the `rack` photo, no people), the status word as its tag, the plan name as its title (a header, in
 * the gym's own capitals made upper case by the card) and the price line under it. The card is one accessible element that reads the name, the status and the price. Props only. */
export function PlanSummary({ name, status, summary }: Props) {
  return (
    <View style={styles.summary} accessible accessibilityRole="header" accessibilityLabel={`${name}, ${status.label}, ${summary}`}>
      <PhotoCard photo={PHOTOS.rack} height={220} tag={status.label} title={name} subtitle={summary} />
    </View>
  );
}
