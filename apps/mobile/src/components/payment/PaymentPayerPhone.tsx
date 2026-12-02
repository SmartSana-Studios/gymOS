import { View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { LiveAlert } from '@/components/ui/LiveAlert';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';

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

/** The payer phone row: label, the phone input (unchanged), the hint, and the validation error as a danger line with a glyph and words (a field error is one of the few reds,
 * never colour alone), polite to a screen reader. Props only. */
export function PaymentPayerPhone({ label, hint, value, onChange, disabled, error }: PaymentPayerPhoneProps) {
  const { colors } = useTheme();
  return (
    <View style={paymentStyles.phoneBlock}>
      <Text variant="body-small-strong" themeColor="textSecondary">
        {label}
      </Text>
      <PhoneInput
        countries="tara-money"
        value={value}
        onChange={(v) => onChange(v ?? '')}
        disabled={disabled}
        accessibilityLabel={label}
        accessibilityHint={error ? `${error} ${hint}` : hint}
      />
      <Text variant="body-small" themeColor="textSecondary">
        {hint}
      </Text>
      {error ? (
        <LiveAlert message={error} style={paymentStyles.errorLine}>
          <View style={paymentStyles.errorIcon}>
            <Icon name="warning-circle" size="sm" color="status-danger-text" />
          </View>
          <Text variant="body-small" style={[paymentStyles.errorText, { color: colors.status.danger.text }]}>
            {error}
          </Text>
        </LiveAlert>
      ) : null}
    </View>
  );
}
