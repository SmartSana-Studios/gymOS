import { StyleSheet, View } from 'react-native';

import { PillButton } from '@/components/ladder/PillButton';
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

const styles = StyleSheet.create({
  // The face lines its children up at the start; the pill is full width.
  backPill: { alignSelf: 'stretch' },
});

/** The face for a load failure, a missing plan or a screen that is not available: the shared `ErrorFace` (its retry only when there is one) and a Back button. Back is the
 * screen's only action, so a pill, unless a retry is showing, which keeps its shared secondary look and Back stays beside it as before. Props only. */
export function PaymentErrorFace({ title, body, tone, backLabel, onBack, onRetry }: PaymentErrorFaceProps) {
  return (
    <LiveAlert message={[title, body]} style={paymentStyles.face}>
      <ErrorFace title={title} body={body} tone={tone} onRetry={onRetry} />
      {onRetry ? (
        <Button label={backLabel} variant="secondary" onPress={onBack} />
      ) : (
        <View style={styles.backPill}>
          <PillButton flush label={backLabel} onPress={onBack} />
        </View>
      )}
    </LiveAlert>
  );
}
