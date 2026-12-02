import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { ThemedText } from '@/components/themed-text';

import { paymentStyles } from './paymentStyles';

type PaymentAmountBlockProps = {
  planLabel: string;
  planName: string;
  priceLabel: string;
  /** The price as the screen shows it: the plan price, a space, the plan currency. */
  priceText: string;
  /** Lines under the two rows (Pay for session adds what the payment covers). */
  children?: ReactNode;
};

/** The plan card at the top of Renew and Pay for session: plan name and price (Story 36.10, old styling; 36.11 redraws it as the amount block). */
export function PaymentAmountBlock({ planLabel, planName, priceLabel, priceText, children }: PaymentAmountBlockProps) {
  return (
    <Card style={paymentStyles.card}>
      <View style={paymentStyles.row}>
        <ThemedText type="small" themeColor="textSecondary">
          {planLabel}
        </ThemedText>
        <ThemedText type="default">{planName}</ThemedText>
      </View>
      <View style={paymentStyles.row}>
        <ThemedText type="small" themeColor="textSecondary">
          {priceLabel}
        </ThemedText>
        <ThemedText type="default">{priceText}</ThemedText>
      </View>
      {children}
    </Card>
  );
}
