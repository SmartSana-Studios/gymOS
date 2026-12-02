import { Button } from '@/components/ui/Button';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { LiveAlert } from '@/components/ui/LiveAlert';

import { paymentStyles } from './paymentStyles';

type PaymentErrorFaceProps = {
  title: string;
  body: string;
  /** `warning` for a failure to load or no plan, `info` for "See the front desk". Never red. */
  tone: 'warning' | 'info';
  backLabel: string;
  onBack: () => void;
  /** The retry the face shows (a load failure); leave out where there is nothing to retry. */
  onRetry?: () => void;
};

/** The face for a load failure, a missing plan or a screen that is not available: the shared `ErrorFace` (its retry only when there is one) and a Back button. Props only. */
export function PaymentErrorFace({ title, body, tone, backLabel, onBack, onRetry }: PaymentErrorFaceProps) {
  return (
    <LiveAlert message={[title, body]} style={paymentStyles.face}>
      <ErrorFace title={title} body={body} tone={tone} onRetry={onRetry} />
      <Button label={backLabel} variant="secondary" onPress={onBack} />
    </LiveAlert>
  );
}
