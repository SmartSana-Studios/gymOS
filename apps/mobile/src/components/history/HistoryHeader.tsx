import { memo } from 'react';

import { AppHeader } from '@/components/ladder/AppHeader';

type Props = {
  title: string;
  onBack: () => void;
};

/** MA-11 (UX-DR125): the title row (Back at the start, the title in `headline`, a header for a screen reader). Since the Ladder look (2026-12-06) the summary sentences and
 * "View Plan" are the hero card's (`HistoryHero`) at the top of the list. Never inside the skeleton. Props only. */
function HistoryHeaderBase({ title, onBack }: Props) {
  return <AppHeader title={title} onBack={onBack} />;
}

export const HistoryHeader = memo(HistoryHeaderBase);
