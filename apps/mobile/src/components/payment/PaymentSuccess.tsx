import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ThemedText } from '@/components/themed-text';

import { paymentStyles } from './paymentStyles';

type PaymentSuccessProps = {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
};

/** The card shown once a payment is verified (Story 36.10, old styling). */
export function PaymentSuccess({ title, description, actionLabel, onAction }: PaymentSuccessProps) {
  return (
    <Card style={paymentStyles.card}>
      <ThemedText type="default">{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {description}
      </ThemedText>
      <Button label={actionLabel} onPress={onAction} />
    </Card>
  );
}
