import { View } from 'react-native';

import { receiptStyles as styles } from '@/components/receipt/receiptStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const CARD_HEIGHT = 200;
const ROW_HEIGHT = 56;
const ROWS = 4;

/** Story 36.8 (UX-DR140): what the receipt shows on its first load instead of a spinner, shaped like what replaces it: the hero card (logo, amount, chip) and one block for the
 * four detail rows. The placeholders take the page's colours, so there is no card ground under them. One `SkeletonGroup` (one shared native-driver opacity; static under Reduce
 * Motion; "Loading" to a screen reader). It replaces only the content under the title row: the back control is never inside it. */
export function ReceiptSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.summarySkeleton}>
        <Skeleton shape="block" height={CARD_HEIGHT} />
      </View>
      <View style={styles.skeletonRow}>
        <Skeleton shape="block" height={ROW_HEIGHT * ROWS} />
      </View>
    </SkeletonGroup>
  );
}
