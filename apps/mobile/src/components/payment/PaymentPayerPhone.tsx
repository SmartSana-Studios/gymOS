import { Card } from '@/components/ui/Card';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { ThemedText } from '@/components/themed-text';

import { paymentStyles } from './paymentStyles';

type PaymentPayerPhoneProps = {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  /** True while the request is being sent, so the number cannot change under it. */
  disabled: boolean;
  error: string | null;
};

/** The payer phone card: label, the phone input, the hint and the validation error (Story 36.10, old styling). */
export function PaymentPayerPhone({ label, hint, value, onChange, disabled, error }: PaymentPayerPhoneProps) {
  return (
    <Card style={paymentStyles.card}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <PhoneInput countries="tara-money" value={value} onChange={(v) => onChange(v ?? '')} disabled={disabled} />
      <ThemedText type="small" themeColor="textSecondary">
        {hint}
      </ThemedText>
      {error && (
        <ThemedText type="small" style={paymentStyles.error}>
          {error}
        </ThemedText>
      )}
    </Card>
  );
}
