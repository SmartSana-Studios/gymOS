import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ThemedText } from '@/components/themed-text';

import { paymentStyles } from './paymentStyles';

type PaymentFailureProps = {
  message: string;
  retryLabel: string;
  onRetry: () => void;
  /** Pay for session adds a Back button; Renew has none. */
  backLabel?: string;
  onBack?: () => void;
};

/** The card shown when a payment was not approved (flagged) (Story 36.10, old styling). */
export function PaymentFailure({ message, retryLabel, onRetry, backLabel, onBack }: PaymentFailureProps) {
  return (
    <Card style={paymentStyles.card}>
      <ThemedText type="small" style={paymentStyles.error}>
        {message}
      </ThemedText>
      <Button label={retryLabel} onPress={onRetry} />
      {backLabel !== undefined && onBack !== undefined && <Button label={backLabel} variant="secondary" onPress={onBack} />}
    </Card>
  );
}
