import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AtRiskHint } from '@/components/AtRiskHint';
import { CalendarGrid, CalendarSkeleton } from '@/components/CalendarGrid';
import { MonthBar } from '@/components/MonthBar';
import { Banner } from '@/components/ui/Banner';
import { ErrorFace } from '@/components/ui/ErrorFace';
import { Icon } from '@/components/ui/Icon';
import { ListRow } from '@/components/ui/ListRow';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { radiusTokens, spacingTokens } from '@/constants/tokens';
import { useAccent } from '@/hooks/use-gym-accent-color';
import { useTheme } from '@/hooks/use-theme';
import { calendarCellSize, calendarColumnWidth, calendarShowsList, CALENDAR_INSET, swipeToShift, visitDayList } from '@/lib/calendarLayout';
import type { CalendarView, LegendItem } from '@/lib/calendarView';

export interface CalendarPanelProps {
  view: CalendarView;
  refresh: () => Promise<void>;
  shift: (delta: -1 | 1) => void;
  selectDay: (date: string) => void;
  /** Story 31.4: the Streak tab already shows the at-risk hint in its ring section, so it asks the panel to leave its own copy out (one announcement per
   * screen). The full screen leaves it on. */
  hideAtRiskHint?: boolean;
  /** Story 35.3: the full screen (`app/calendar.tsx`) passes it. It draws the month's visit-day count as the `hero-numeral` above the month bar and insets each block
   * 16 from the screen edge itself. Left off (the Streak tab, whose block Story 35.6 owns) the panel keeps its small summary sentence and takes the inset of whatever
   * holds it. */
  showHero?: boolean;
  /** Story 35.6: the margin on each side of the bar, the grid, the banner and the legend, in points. Default: `CALENDAR_INSET` (16) when `showHero`, else 0 (the caller's own
   * margin, so the full screen is unchanged). The Streak tab passes `screen-margin` (20), which also feeds the cell size. The list rows bring their own 20. */
  inset?: number;
}

/** The month bar's carets are 24 pt glyphs in a 44 pt hit area: the bar sits this much closer to the edge so the glyph lines up with the grid. */
const CARET_SLACK = (44 - 24) / 2;
const HERO_SKELETON = { width: 120, height: 72 } as const;
const SWATCH = 20;

const styles = StyleSheet.create({
  panel: { gap: spacingTokens['4'] },
  hidden: { display: 'none' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacingTokens['3'] },
  legendEntry: { flexDirection: 'row', alignItems: 'center', gap: spacingTokens['2'] },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: radiusTokens.full, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  todaySwatch: { borderWidth: 2 },
  legendText: { flexShrink: 1 },
});

/** Story 31.4 / 35.3: the attendance calendar body (hero, month bar, banner, grid or list, at-risk hint, legend, selected-day row), shared by the full screen
 * (`/calendar`, still reachable from Profile) and the Streak tab. Layout only: the hook (hooks/use-calendar.ts) loads and sequences and the view model
 * (lib/calendarView.ts) decides every state and every word; `lib/calendarLayout.ts` decides the cell size, the list fallback and the swipe. The caller owns the hook,
 * the header, the pull to refresh and the Refresh row.
 *
 * Faces: loading is a `SkeletonGroup` around the 35 cell blocks (the hero block has its own hidden one); the month bar and the banner are never inside a group; an error or an unsaved month is the `ErrorFace` with the
 * existing `refresh`; a cached month adds the warning banner. Above 130% font scale the grid becomes one divided `ListRow` per lit day. */
export function CalendarPanel({ view, refresh, shift, selectDay, hideAtRiskHint = false, showHero = false, inset: insetProp }: CalendarPanelProps) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const margin = insetProp ?? (showHero ? CALENDAR_INSET : 0);
  const size = calendarCellSize(width, margin > 0 ? margin : CALENDAR_INSET);
  const columnWidth = calendarColumnWidth(width, margin > 0 ? margin : CALENDAR_INSET);
  const asList = calendarShowsList(fontScale);

  // Swiping the grid moves a month; it is a convenience, so it is switched off while a screen reader is running (the carets are the control).
  const [screenReader, setScreenReader] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => {
        if (!cancelled) setScreenReader(enabled);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) => !screenReader && Math.abs(gesture.dx) > 16 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 2,
        onPanResponderRelease: (_event, gesture) => {
          const by = swipeToShift(gesture.dx);
          if (by !== 0) shift(by);
        },
      }),
    [screenReader, shift],
  );

  const { monthBar, heading, summary } = view;
  const loading = view.face === 'loading';
  // One style object per margin, built when the margin changes (the bar sits 10 closer to the edge: its carets are 24 pt glyphs in a 44 pt hit area).
  const inset = useMemo(() => (margin > 0 ? { paddingHorizontal: margin } : null), [margin]);
  const barInset = useMemo(() => (margin > 0 ? { paddingHorizontal: Math.max(0, margin - CARET_SLACK) } : null), [margin]);
  const days = useMemo(() => (view.face === 'grid' && asList ? visitDayList(view.weeks) : []), [view.face, view.weeks, asList]);

  // Review fix (Epic 35): the hero placeholder is its own hidden group (`label=""`), so the one "Loading" announcement is the grid placeholder's and the month bar
  // below stays outside every group.
  const hero = !showHero ? null : loading ? (
    <SkeletonGroup label="">
      <View style={inset}>
        <Skeleton shape="block" width={HERO_SKELETON.width} height={HERO_SKELETON.height} />
      </View>
    </SkeletonGroup>
  ) : view.face === 'grid' && summary ? (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={inset}>
      {summary.numeral ? (
        <>
          <Text variant="hero-numeral">{summary.numeral}</Text>
          <Text variant="body" themeColor="textSecondary">
            {summary.after.trim()}
          </Text>
        </>
      ) : (
        <Text variant="body">{summary.text}</Text>
      )}
    </View>
  ) : null;

  const sentence =
    showHero || !summary ? null : (
      <Text variant="body-small" themeColor={summary.numeral ? 'textPrimary' : 'textSecondary'} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {summary.before}
        {summary.numeral ? <Text variant="body-small-strong">{summary.numeral}</Text> : null}
        {summary.after}
      </Text>
    );

  const slot = loading ? (
    <SkeletonGroup>
      <View style={inset}>
        <CalendarSkeleton size={size} />
      </View>
    </SkeletonGroup>
  ) : view.face === 'grid' ? (
    <View {...swipe.panHandlers}>
      {asList ? (
        <View>
          {days.map((day, index) => (
            <ListRow key={day.date} title={day.label} divider={index < days.length - 1} />
          ))}
        </View>
      ) : (
        <View style={inset}>
          <CalendarGrid weekdays={view.weekdays} weeks={view.weeks} size={size} columnWidth={columnWidth} onPressDay={selectDay} />
        </View>
      )}
    </View>
  ) : (
    <View style={inset}>
      <ErrorFace
        title={t(view.face === 'error' ? 'engage.calendar.errorTitle' : 'engage.calendar.offline.noneTitle')}
        body={view.message ?? ''}
        onRetry={() => void refresh()}
      />
    </View>
  );

  const onPrev = useCallback(() => shift(-1), [shift]);
  const onNext = useCallback(() => shift(1), [shift]);

  return (
    <View style={styles.panel}>
      {hero}
      {/* Outside every SkeletonGroup and at a fixed position: the carets stay reachable for a screen reader while a month loads, and the bar (with its focus ring)
          is not remounted on an uncached shift. Only the hero, the grid and their placeholders change under it. */}
      <View style={barInset}>
        <MonthBar
          label={monthBar.label}
          headingLabel={heading.accessibilityLabel}
          prevLabel={monthBar.prevLabel}
          nextLabel={monthBar.nextLabel}
          canPrev={monthBar.canPrev}
          canNext={monthBar.canNext}
          onPrev={onPrev}
          onNext={onNext}
        />
      </View>
      {sentence ? <View style={inset}>{sentence}</View> : null}
      {view.banner ? (
        <View style={inset}>
          <Banner tone="warning" message={view.banner} />
        </View>
      ) : null}
      {slot}

      {/* Mounted whenever today is at risk, hidden off the current month: its announcement and pulse run once per screen focus, not on every
          return from another month. */}
      {!hideAtRiskHint && view.atRiskHint && (
        <View style={view.atRiskLine ? inset : styles.hidden}>
          <AtRiskHint hint={view.atRiskHint} />
        </View>
      )}

      <View style={[styles.legend, inset]}>
        {view.legend.map((item) => (
          <LegendEntry key={item.kind} item={item} />
        ))}
      </View>

      {view.detail ? <ListRow title={view.detail} divider={false} /> : null}
    </View>
  );
}

/** A legend sample: the cell's own shape beside its word, never colour alone (a visit is the solid accent circle, a milestone the same circle with the star, today the 2 pt
 * ring, the Shield a `surface` circle with the shield). */
function LegendEntry({ item }: { item: LegendItem }) {
  const accent = useAccent();
  const theme = useTheme();
  const lit = item.kind === 'visit' || item.kind === 'milestone';
  const shield = item.kind === 'shield';
  const swatchStyle = [
    styles.swatch,
    lit
      ? { backgroundColor: accent.fill, borderColor: accent.fill }
      : shield
        ? { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }
        : [styles.todaySwatch, { borderColor: theme.colors.textPrimary }],
  ];
  return (
    <View accessible accessibilityLabel={item.label} style={styles.legendEntry}>
      <View style={swatchStyle}>
        {item.kind === 'milestone' && <Icon name="star" size="xs" tint={accent.onAccent} />}
        {shield && <Icon name="shield" size="xs" tint={theme.colors.textSecondary} />}
      </View>
      <Text variant="body-small" themeColor="textSecondary" style={styles.legendText}>
        {item.label}
      </Text>
    </View>
  );
}
