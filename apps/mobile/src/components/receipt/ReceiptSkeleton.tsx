import { View } from 'react-native';

import { receiptStyles as styles } from '@/components/receipt/receiptStyles';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

const LOGO = 40;
const AMOUNT_HEIGHT = 72;
const CHIP_HEIGHT = 28;
const ROW_HEIGHT = 56;
const ROWS = 4;

/** Story 36.8 (UX-DR140): what the receipt shows on its first load instead of a spinner, shaped like what replaces it: the gym identity row, the amount numeral, the status chip
 * and four detail rows. One `SkeletonGroup` (one shared native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only the content under
 * the title row: the back control is never inside it. */
export function ReceiptSkeleton() {
  return (
    <SkeletonGroup>
      <View style={styles.summary}>
        <View style={styles.identity}>
          <Skeleton shape="block" width={LOGO} height={LOGO} />
          <Skeleton width="40%" />
        </View>
        <View style={styles.amountBlock}>
          <Skeleton width="60%" height={AMOUNT_HEIGHT} />
          <Skeleton width="30%" height={CHIP_HEIGHT} />
        </View>
      </View>
      {Array.from({ length: ROWS }, (_, row) => (
        <View key={row} style={styles.skeletonRow}>
          <Skeleton shape="block" height={ROW_HEIGHT} />
        </View>
      ))}
    </SkeletonGroup>
  );
}
