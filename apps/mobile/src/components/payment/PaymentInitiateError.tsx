import { ThemedText } from '@/components/themed-text';

import { paymentStyles } from './paymentStyles';

type PaymentInitiateErrorProps = {
  message: string;
  /** Pay for session announces the line as an alert; Renew did not. */
  alert?: boolean;
};

/** The red line above the confirm button when a payment request was refused (Story 36.10, old styling). */
export function PaymentInitiateError({ message, alert = false }: PaymentInitiateErrorProps) {
  return (
    <ThemedText type="small" style={paymentStyles.error} accessibilityRole={alert ? 'alert' : undefined}>
      {message}
    </ThemedText>
  );
}
