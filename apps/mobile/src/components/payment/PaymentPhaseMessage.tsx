import { Card } from '@/components/ui/Card';
import { ThemedText } from '@/components/themed-text';

import { paymentStyles } from './paymentStyles';

type PaymentPhaseMessageProps = {
  title: string;
  description: string;
  /** The extra line of the still-waiting phase; null in the pending phase. */
  stillWaiting: string | null;
};

/** The card shown while a payment request is out (pending and still waiting) (Story 36.10, old styling). */
export function PaymentPhaseMessage({ title, description, stillWaiting }: PaymentPhaseMessageProps) {
  return (
    <Card style={paymentStyles.card}>
      <ThemedText type="default">{title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {description}
      </ThemedText>
      {stillWaiting !== null && (
        <ThemedText type="small" themeColor="textSecondary">
          {stillWaiting}
        </ThemedText>
      )}
    </Card>
  );
}
