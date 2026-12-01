import { Banner } from '@/components/ui/Banner';
import type { ShieldNoticeView } from '@/lib/shieldView';

/** Story 31.1 / MA-09, rebuilt in Story 35.5 (UX-DR75): one dismissible notice ("Shield saved", "Shield earned") as the shared info `Banner` with the `shield` glyph
 * and its tertiary "Got it" (the banner's own `common.gotIt` and polite announcement). The sentence is the view's. No red: calm, with the Shield glyph. Prop-only. */
export function ShieldNoticeRow({ notice, onDismiss }: { notice: ShieldNoticeView; onDismiss: (id: string) => void }) {
  return <Banner tone="info" icon="shield" message={notice.text} onDismiss={() => onDismiss(notice.id)} />;
}
