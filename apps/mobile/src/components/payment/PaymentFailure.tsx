import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import type { HostInstance } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/use-theme';
import { focusElement } from '@/lib/a11y';

import { paymentStyles } from './paymentStyles';

type PaymentFailureProps = {
  /** "This payment wasn't approved. You can try again." Never a reason. */
  message: string;
};

/** The text under the timeline when a payment was not approved (flagged): one danger-tone line (a refused payment is one of the few reds, with the failure node and the words),
 * and the screen reader's focus moves to it when it appears (UX-DR158). Try again and Back are pinned by the screen. Props only. */
export function PaymentFailure({ message }: PaymentFailureProps) {
  const { colors } = useTheme();
  const ref = useRef<HostInstance>(null);
  useEffect(() => {
    focusElement(ref);
  }, []);
  return (
    <View style={paymentStyles.messageBlock}>
      <Text ref={ref} variant="body-strong" accessibilityRole="header" style={{ color: colors.status.danger.text }}>
        {message}
      </Text>
    </View>
  );
}
