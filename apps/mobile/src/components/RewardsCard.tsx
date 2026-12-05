import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { LoyaltyProgress } from '@/components/home/LoyaltyProgress';
import { SessionChip } from '@/components/home/SessionChip';
import { ListRow } from '@/components/ui/ListRow';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { spacingTokens } from '@/constants/tokens';
import { useGymAccentColor } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { formatWithLocale } from '@/lib/localeFormat';
import { buildRewardsView, type RewardsData, type RewardsHeadline } from '@/lib/rewards';
import { readSeenGrants, recordSeenGrants } from '@/services/loyaltySeen';

// Date-only string ("YYYY-MM-DD") built at local midnight, same as Home.
function formatDateOnly(value: string, locale: string, style: 'medium' | 'long'): string {
  const [year, month, day] = value.split('-').map(Number);
  return formatWithLocale(new Date(year, month - 1, day), locale, { dateStyle: style });
}

function formatInstant(value: string, locale: string, style: 'medium' | 'long'): string {
  return formatWithLocale(value, locale, { dateStyle: style });
}

export interface RewardsCardProps {
  data: RewardsData | null;
  planType: string | null;
}

/** Story 20.6 / MA-09: the Rewards block on Home. Absent (not empty) unless
 * the program is on or an unexpired free session is held. Read-only. Story 34.6: plain rows and whitespace under a section header, never a card (the effects
 * above the return are Story 20.6's and are not touched): `LoyaltyProgress` for the counter, `ListRow` for the free and paid session rows with a `SessionChip`. */
export function RewardsCard({ data, planType }: RewardsCardProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const accent = useGymAccentColor();
  const locale = i18n.language;

  // Seen grant ids for this user + gym. null = unread or unreadable, which
  // suppresses the headline (storage failure must not repeat it).
  const scope = data?.scope ?? null;
  const [seenState, setSeenState] = useState<{ scope: string; ids: Set<string> } | null>(null);
  const seen = seenState && seenState.scope === scope ? seenState.ids : null;
  useEffect(() => {
    if (!scope) return;
    let cancelled = false;
    void readSeenGrants(scope).then((ids) => {
      if (!cancelled) setSeenState(ids ? { scope, ids } : null);
    });
    return () => {
      cancelled = true;
    };
  }, [scope]);

  const view = useMemo(() => buildRewardsView(data, planType, seen), [data, planType, seen]);

  // The headline is recorded first and shown only if the record succeeded,
  // then latched for this `data` so it stays for the render that earned it
  // and is gone on the next refetch.
  const [shown, setShown] = useState<{ data: RewardsData; headline: RewardsHeadline } | null>(null);
  const pending = view?.headline ?? null;
  useEffect(() => {
    if (!data || !pending || !scope || shown?.data === data) return;
    let cancelled = false;
    void recordSeenGrants(scope, pending.grantIds).then((ok) => {
      if (cancelled || !ok) return;
      setShown({ data, headline: pending });
      setSeenState((prev) => (prev && prev.scope === scope ? { scope, ids: new Set([...prev.ids, ...pending.grantIds]) } : prev));
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, pending, scope]);

  if (!view || !data) return null;
  const headline = shown?.data === data ? shown.headline : null;
  const { progress } = view;
  // Absent, not a bare title (e.g. enabled with no thresholds yet).
  if (!progress && view.rows.length === 0 && !view.freeDays && !headline) return null;

  let progressLabel = '';
  let progressCaption = '';
  if (progress) {
    const params = { current: progress.current, total: progress.total, count: progress.rewardDays ?? 0 };
    if (progress.counter === 'guest') {
      progressLabel = t('home.rewards.guestLabel', params);
      progressCaption = t('home.rewards.guestCaption');
    } else {
      progressLabel = t('home.rewards.subscriberLabel', params);
      progressCaption = t('home.rewards.subscriberCaption', params);
    }
  }

  let footnote: string | null = null;
  if (view.footnote?.kind === 'guest' && view.footnote.windowDays !== null) {
    footnote = t('home.rewards.footnoteGuest', { count: view.footnote.windowDays });
  } else if (view.footnote?.kind === 'subscriber') {
    footnote = t('home.rewards.footnoteSubscriber');
  }

  return (
    <View>
      <SectionHeader title={t('home.rewards.title')} />

      {(headline || view.freeDays || progress) && (
        <View style={styles.body}>
          {headline && (
            <Text variant="body-strong" accessibilityLiveRegion="polite" style={{ color: theme.colors.status.success.text }}>
              {t('home.rewards.headline', { count: headline.validityDays })}
            </Text>
          )}

          {view.freeDays && (
            <Text variant="body">
              {t('home.rewards.freeDays', {
                count: view.freeDays.days,
                date: formatDateOnly(view.freeDays.expiryDate, locale, 'medium'),
              })}
            </Text>
          )}

          {progress && (
            <LoyaltyProgress
              current={progress.current}
              total={progress.total}
              counter={t('home.rewards.counter', { current: progress.current, total: progress.total })}
              label={progressLabel}
              caption={progressCaption}
              accent={accent}
            />
          )}
        </View>
      )}

      {view.rows.map((row, index) => {
        const free = row.kind === 'free';
        const label = t(free ? 'home.rewards.freeRowLabel' : 'home.rewards.paidRowLabel', {
          date: formatInstant(row.usableUntil, locale, 'long'),
        });
        const text = t(free ? 'home.rewards.freeRow' : 'home.rewards.paidRow', {
          date: formatInstant(row.usableUntil, locale, 'medium'),
        });
        const dormantNote = free && row.dormant ? t('home.rewards.dormantNote') : null;
        return (
          <View key={`${row.kind}-${row.id}`} accessible accessibilityLabel={dormantNote ? `${label}. ${dormantNote}` : label}>
            <ListRow
              icon={free ? 'gift' : 'ticket'}
              title={text}
              meta={dormantNote ?? undefined}
              divider={index < view.rows.length - 1}
              trailing={free ? <SessionChip kind={row.dormant ? 'dormant' : 'free'} label={t('home.sessions.free')} /> : undefined}
            />
          </View>
        );
      })}

      {footnote && (
        <Text variant="body-small" themeColor="textSecondary" style={styles.footnote}>
          {footnote}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacingTokens['3'], paddingHorizontal: spacingTokens['screen-margin'], paddingBottom: spacingTokens['3'] },
  footnote: { paddingHorizontal: spacingTokens['screen-margin'], paddingTop: spacingTokens['3'] },
});
