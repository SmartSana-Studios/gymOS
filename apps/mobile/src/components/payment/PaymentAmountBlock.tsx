import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AmountText } from '@/components/ui/AmountText';
import { Text } from '@/components/ui/Text';
import type { AmountParts } from '@/lib/paymentReceiptView';

import { paymentStyles } from './paymentStyles';

type PaymentAmountBlockProps = {
  /** The price split from `formatFcfa`; null draws no numeral. */
  amount: AmountParts | null;
  /** The whole price as a sentence ("25,000 francs CFA"): the numeral is read as this one element. */
  amountSpoken: string;
  planName: string;
  /** Lines under the plan line (Pay for session adds what the payment covers). */
  children?: ReactNode;
};

/** MA-30 and MA-17 (UX-DR128, UX-DR129): the type-only amount block on `background` (not the hero module): the price in `display-numeral` with its unit in `heading` on one line
 * (the 32.3 fit rule), and the plan line under it. Props only. */
export function PaymentAmountBlock({ amount, amountSpoken, planName, children }: PaymentAmountBlockProps) {
  return (
    <View style={paymentStyles.amountBlock}>
      {amount ? <AmountText value={amount.value} unit={amount.unit} label={amountSpoken} /> : null}
      <Text variant="body" themeColor="textSecondary">
        {planName}
      </Text>
      {children}
    </View>
  );
}
