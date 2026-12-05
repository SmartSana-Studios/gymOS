import { View } from 'react-native';

import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';

import { paymentStyles } from './paymentStyles';

const AMOUNT_HEIGHT = 72;
const PHONE_HEIGHT = 56;

/** Story 36.11 (UX-DR140, UX-DR150): what Renew and Pay for session show on load instead of a spinner, shaped like what replaces it: the price numeral, the plan line, the phone
 * label and the phone field. One `SkeletonGroup` (one native-driver opacity; static under Reduce Motion; "Loading" to a screen reader). It replaces only the content under the
 * title row: the close control is never inside it. Props only. */
export function PaymentSkeleton() {
  return (
    <View style={paymentStyles.padded}>
      <SkeletonGroup style={paymentStyles.skeletonGroup}>
        <Skeleton width="60%" height={AMOUNT_HEIGHT} />
        <Skeleton width="40%" />
        <Skeleton width="30%" />
        <Skeleton shape="block" height={PHONE_HEIGHT} />
      </SkeletonGroup>
    </View>
  );
}
