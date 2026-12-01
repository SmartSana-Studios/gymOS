import { Banner } from '@/components/ui/Banner';

/** Story 34.3 / 34.5: the one notice for refused offline session scans, an info-tone `Banner` (never red) with its visible "Got it". `text` is built by the screen
 * (latest scan time and the plural "+N more"); "Got it" calls `onDismiss`, which clears the denials. */
export function HomeDenialNotice({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return <Banner tone="info" icon="ticket" message={text} onDismiss={onDismiss} />;
}
