import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import { SectionHeader } from '@/components/ui/SectionHeader';
import { dayHeaderTitle } from '@/lib/classesHero';

/** Story 35.2 (UX-DR41): the header above one day's rows, the shared `SectionHeader` (role `header`). Today and tomorrow are named in words before the short date
 * ("Today, 28 Nov", "Tomorrow, 29 Nov"); any other day is the weekday and short date ("Mon 30 Nov"). The words and patterns come from the catalogue and
 * `lib/localeFormat.ts`; which day is which comes from `lib/classDayStrip.ts`; the title is built by `dayHeaderTitle` (`lib/classesHero.ts`), which the hero card shares. */
function ClassesDayHeaderBase({ dayKey, todayKey }: { dayKey: string; todayKey: string }) {
  const { t, i18n } = useTranslation();
  return <SectionHeader title={dayHeaderTitle(dayKey, todayKey, i18n.language, t)} />;
}

export const ClassesDayHeader = memo(ClassesDayHeaderBase);
