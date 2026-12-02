import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

import { paymentStyles } from './paymentStyles';

type PaymentSuccessProps = {
  title: string;
  description: string;
};

/** The text under the completed timeline once a payment is verified ("Renewal complete", "Paid session confirmed"). The Done or Scan now button is pinned by the screen. Props only. */
export function PaymentSuccess({ title, description }: PaymentSuccessProps) {
  return (
    <View style={paymentStyles.messageBlock}>
      <Text variant="heading">{title}</Text>
      <Text variant="body" themeColor="textSecondary">
        {description}
      </Text>
    </View>
  );
}
