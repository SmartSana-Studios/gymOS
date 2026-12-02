import { Text } from '@/components/ui/Text';

type PaymentPhaseMessageProps = {
  /** The one calm line under the timeline once 45 s have passed ("Still waiting for confirmation"). */
  message: string;
};

/** The calm line of the still-waiting phase: neutral text, no timer, nothing else changes (UX-DR164). Props only. */
export function PaymentPhaseMessage({ message }: PaymentPhaseMessageProps) {
  return (
    <Text variant="body-small" themeColor="textSecondary">
      {message}
    </Text>
  );
}
