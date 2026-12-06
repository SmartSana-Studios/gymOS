import { memo } from 'react';

import { AppHeader } from '@/components/ladder/AppHeader';

type Props = {
  title: string;
  onClose: () => void;
};

/** MA-25 (UX-DR130): the title row, the title in `headline` at the start (a header for a screen reader) and Close (`x`, the shared back control) at the END edge as this screen is
 * a modal. Since the Ladder look (2026-12-06) the summary sentence is the hero card's line (`NotificationsHero`) at the top of the list. Never inside the skeleton. Props only. */
function NotificationsHeaderBase({ title, onClose }: Props) {
  return <AppHeader title={title} onClose={onClose} />;
}

export const NotificationsHeader = memo(NotificationsHeaderBase);
