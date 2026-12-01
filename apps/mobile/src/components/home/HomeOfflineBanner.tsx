import { Banner } from '@/components/ui/Banner';

/** Story 34.3 / 34.5: the "check-ins waiting to sync" notice, a warning-tone `Banner` under the title row (never red). `text` is built by the screen (the session wording for a charged member). It
 * stays while the screen renders it, so it has no dismiss. */
export function HomeOfflineBanner({ text }: { text: string }) {
  return <Banner tone="warning" message={text} />;
}
