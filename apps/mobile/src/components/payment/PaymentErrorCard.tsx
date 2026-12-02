import { Pressable } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ThemedText } from '@/components/themed-text';

import { paymentStyles } from './paymentStyles';

type PaymentErrorCardProps = {
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
  backLabel?: string;
  onBack?: () => void;
};

/** The card for a load failure or a screen that is not available: the message, then a retry link and a Back button when given (Story 36.10, old styling). */
export function PaymentErrorCard({ message, retryLabel, onRetry, backLabel, onBack }: PaymentErrorCardProps) {
  return (
    <Card style={paymentStyles.card}>
      <ThemedText type="small" style={paymentStyles.error}>
        {message}
      </ThemedText>
      {retryLabel !== undefined && onRetry !== undefined && (
        <Pressable accessibilityRole="button" onPress={onRetry}>
          <ThemedText type="link">{retryLabel}</ThemedText>
        </Pressable>
      )}
      {backLabel !== undefined && onBack !== undefined && <Button label={backLabel} variant="secondary" onPress={onBack} />}
    </Card>
  );
}
