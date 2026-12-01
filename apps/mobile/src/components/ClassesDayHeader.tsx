import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import { SectionHeader } from '@/components/ui/SectionHeader';
import { dayHeaderParts } from '@/lib/classDayStrip';
import { formatShortDate, formatWeekdayShortDate } from '@/lib/localeFormat';

/** Story 35.2 (UX-DR41): the header above one day's rows, the shared `SectionHeader` (role `header`). Today and tomorrow are named in words before the short date
 * ("Today, 28 Nov", "Tomorrow, 29 Nov"); any other day is the weekday and short date ("Mon 30 Nov"). The words and patterns come from the catalogue and
 * `lib/localeFormat.ts`; which day is which comes from `lib/classDayStrip.ts`. */
function ClassesDayHeaderBase({ dayKey, todayKey }: { dayKey: string; todayKey: string }) {
  const { t, i18n } = useTranslation();
  const { relative } = dayHeaderParts(dayKey, todayKey);
  const title =
    relative === null
      ? formatWeekdayShortDate(dayKey, i18n.language)
      : t('classes.dayHeader', {
          day: relative === 'today' ? t('common.dateToday') : t('common.dateTomorrow'),
          date: formatShortDate(dayKey, i18n.language),
        });
  return <SectionHeader title={title} />;
}

export const ClassesDayHeader = memo(ClassesDayHeaderBase);
