import { View } from 'react-native';

import { receiptStyles as styles } from '@/components/receipt/receiptStyles';
import { Card } from '@/components/ui/Card';
import { AmountText } from '@/components/ui/AmountText';
import { GymLogo } from '@/components/ui/GymLogo';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import type { AmountParts } from '@/lib/paymentReceiptView';
import type { StatusRole } from '@/lib/themeResolve';

type Props = {
  gymName: string;
  /** The gym's logo address; a gym with no logo (or one that fails to load) shows its name alone. */
  gymLogoUrl: string | null;
  /** The amount split from `formatFcfa`; null draws no amount block. */
  amount: AmountParts | null;
  /** The whole amount as a sentence ("25,000 francs CFA"): the numeral is read as this one element, not as digit groups. */
  amountSpoken: string;
  status: { role: StatusRole; label: string };
};

/** MA-14 (UX-DR126, UX-DR184), in the Ladder look (2026-12-06): one plain `surface` card on the screen margin, no photo (money stays sober): the gym's logo (unclipped,
 * `surface-raised`, `sm` radius, never recoloured) and name above the amount block: the amount in `display-numeral` with its unit in `heading` on one line (the 32.3 fit rule, the numeral capped at 130% font scale), and the status chip UNDER
 * it. The amount is one accessible element read as a sentence (the label `AmountText` carries since Story 36.11), the chip its own element after it. Props only. */
export function ReceiptSummary({ gymName, gymLogoUrl, amount, amountSpoken, status }: Props) {
  return (
    <Card style={styles.summary}>
      <View style={styles.identity}>
        <GymLogo uri={gymLogoUrl} size={40} />
        <Text variant="body-strong" style={styles.identityName}>
          {gymName}
        </Text>
      </View>
      <View style={styles.amountBlock}>
        {amount ? (
          <AmountText value={amount.value} unit={amount.unit} label={amountSpoken} />
        ) : null}
        <StatusChip role={status.role} label={status.label} />
      </View>
    </Card>
  );
}
