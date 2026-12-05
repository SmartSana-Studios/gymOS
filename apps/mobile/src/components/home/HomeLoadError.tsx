import { useTranslation } from 'react-i18next';

import { ErrorFace } from '@/components/ui/ErrorFace';

/** Story 34.3 / 34.6: the blocking error shown when Home could not load (first load, or a failed subscription read at any time): the shared `ErrorFace` (warning tone,
 * never red), the title `home.errorLoadFailed` and one sentence, "Try again" calling the screen's `loadHome`. With nothing ever loaded and the phone offline the
 * sentence is "You're offline. Check-in still works." (the tab bar stays). It never says "check your connection" and never uses billing words, so it is also what a member
 * sees on a suspended gym until the guard moves them. `retrying` shows the button's spinner while the retry runs. */
export function HomeLoadError({ offline, retrying, onRetry }: { offline: boolean; retrying: boolean; onRetry: () => void }) {
  const { t } = useTranslation();
  return <ErrorFace title={t('home.errorLoadFailed')} body={offline ? t('home.errorOffline') : t('home.errorLoadBody')} retrying={retrying} onRetry={onRetry} />;
}
