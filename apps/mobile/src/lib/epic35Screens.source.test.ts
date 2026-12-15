import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 35.2 (NFR-030, NFR-031, DoD-S1 and DoD-S3): the mobile Vitest has no renderer, so the rules every Epic 35 screen file follows are pinned on the source: no
// literal sentence (every word comes from the catalogue), no physical left or right (start and end only), no `MaterialIcons` import and no hex literal (colours are
// tokens). Each later story of the epic adds its files to EPIC_35_FILES, so the list stays exact; a file that is renamed or removed fails the first test.

function path(rel: string): string {
  return fileURLToPath(new URL(`../${rel}`, import.meta.url));
}

function source(rel: string): string {
  return readFileSync(path(rel), 'utf8');
}

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

/** Quoted strings and JSX text with two or more words, i.e. a sentence in either language. Import paths, style values and identifiers have none. */
export function literalSentences(code: string): string[] {
  const body = stripComments(code);
  const quoted = [...body.matchAll(/(['"`])((?:(?!\1)[^\n\\])*)\1/g)].map((m) => m[2]).filter((text) => /[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]{2,}/.test(text) && !text.includes('${'));
  const jsxText = [...body.matchAll(/>\s*([^<>{}\n]*[A-Za-zÀ-ÿ]{2,}\s+[A-Za-zÀ-ÿ]{2,}[^<>{}\n]*)\s*</g)].map((m) => m[1]);
  return [...quoted, ...jsxText];
}

/** A physical side: a `marginLeft` or `paddingRight` style, a `left:` or `right:` offset, a `'left'` or `'right'` value (a `textAlign`). The one exception is the safe-area
 * `edges` list of a screen (`edges={['top', 'left', 'right']}`): those are the names of the device's inset edges, a notch is a physical thing, and the library has no logical names. */
export function physicalSides(code: string): string[] {
  const body = stripComments(code).replace(/\bedges=\{\[[^\]]*\]\}/g, '');
  return [
    ...body.matchAll(/\b(?:margin|padding|border)(?:Left|Right)\w*\b/g),
    ...body.matchAll(/\b(?:left|right)\s*:/g),
    ...body.matchAll(/['"`](?:left|right)['"`]/g),
  ].map((m) => m[0]);
}

export function hexLiterals(code: string): string[] {
  return [...stripComments(code).matchAll(/#[0-9A-Fa-f]{3,8}\b|\brgba?\(/g)].map((m) => m[0]);
}

export function materialIconsImports(code: string): string[] {
  return [...stripComments(code).matchAll(/MaterialIcons/g)].map((m) => m[0]);
}

/** The Epic 35 screen files, by story. */
const EPIC_35_FILES = [
  // Story 35.2: Classes.
  'app/(tabs)/classes/index.tsx',
  'components/ClassesAvailableList.tsx',
  'components/ClassesBookingsList.tsx',
  'components/ClassesDayHeader.tsx',
  'components/ClassesSkeleton.tsx',
  'components/ClassesToast.tsx',
  'components/DayStrip.tsx',
  'components/classesEmptyImage.ts',
  'components/classesStyles.ts',
  'lib/classDayStrip.ts',
  // Story 35.3: Calendar (the panel is shared with the Streak tab, and AtRiskHint with Home's ring card).
  'app/calendar.tsx',
  'components/AtRiskHint.tsx',
  'components/CalendarDayCell.tsx',
  'components/CalendarGrid.tsx',
  'components/CalendarPanel.tsx',
  'components/MonthBar.tsx',
  'lib/calendarLayout.ts',
  // Story 35.4: Streak (the section keeps its file name, WeeklyRingCard.tsx; the hero body, the chip and the toast are new).
  'app/(tabs)/streak/index.tsx',
  'components/ladder/PhotoCard.tsx',
  'components/StreakChip.tsx',
  'components/StreakHero.tsx',
  'components/StreakToast.tsx',
  'components/WeeklyRingCard.tsx',
  'lib/streakHero.ts',
  // Story 35.5: the Shield row, its sheet, the notice banner, the comeback card and the stamp segments (shared with Home's loyalty progress).
  'components/ComebackCard.tsx',
  'components/ShieldChip.tsx',
  'components/ShieldExplainerSheet.tsx',
  'components/ShieldNoticeRow.tsx',
  'components/StampSegments.tsx',
  // Story 35.6: the standing row (the Streak tab's own file for it keeps its old name) and the shared ListRow gains nothing that is scanned here.
  'components/LeaderboardHomeCard.tsx',
  // Story 35.7: the leaderboard screen, its row, its first-open notice (shared with Profile's modal) and the own-rank block.
  'app/leaderboard.tsx',
  'components/LeaderboardNotice.tsx',
  'components/LeaderboardRow.tsx',
  'components/OwnRankBlock.tsx',
  // Story 35.8: the goal sheet, its pill and the pure rule that wraps the pills at a large font.
  'app/goal.tsx',
  'components/GoalOption.tsx',
  'lib/goalSheetLayout.ts',
  // Story 35.9: the badge shelf, its tile, its detail sheet, the generic tile and the pure hero rule.
  'app/badges.tsx',
  'components/BadgeDetailSheet.tsx',
  'components/BadgeTile.tsx',
  'components/Tile.tsx',
  'lib/badgeShelf.ts',
  // Story 35.10: the milestone celebration, its mini month, its backdrop slot (empty, no image file) and the pure layout rules.
  'app/celebration/[milestoneId].tsx',
  'components/CelebrationBackdrop.tsx',
  'components/CelebrationMiniMonth.tsx',
  'components/celebrationBackdropImage.ts',
  'lib/celebrationLayout.ts',
  // Story 35.11: the share image's composition (fixed dark) and its pure dark colour set and logo rule.
  'components/ShareImageComposition.tsx',
  'lib/shareImageStyle.ts',
  // Epic 35 code review fixes: the pure font-scale rules for the Classes rows, the leaderboard row and the ring centre.
  'lib/largeFontLayout.ts',
] as const;

describe('the Epic 35 screen files', () => {
  it.each(EPIC_35_FILES)('%s exists', (file) => {
    expect(existsSync(path(file))).toBe(true);
  });

  it.each(EPIC_35_FILES)('%s has no literal sentence', (file) => {
    expect(literalSentences(source(file))).toEqual([]);
  });

  it.each(EPIC_35_FILES)('%s uses start and end, never a physical left or right', (file) => {
    expect(physicalSides(source(file))).toEqual([]);
  });

  it.each(EPIC_35_FILES)('%s imports no MaterialIcons', (file) => {
    expect(materialIconsImports(source(file))).toEqual([]);
  });

  it.each(EPIC_35_FILES)('%s has no hex literal', (file) => {
    expect(hexLiterals(source(file))).toEqual([]);
  });
});

describe('the scanners can see what they look for (positive controls)', () => {
  it('a sentence', () => {
    expect(literalSentences(`const a = 'Book this class';`)).toHaveLength(1);
    expect(literalSentences(`<Text>Class full</Text>`)).toHaveLength(1);
    expect(literalSentences(`import { x } from '@/components/ui/Text'; const c = "two-lines"; // a comment here`)).toEqual([]);
  });

  it('a physical side', () => {
    expect(physicalSides(`const s = { marginLeft: 8 };`)).toHaveLength(1);
    expect(physicalSides(`const s = { paddingRight: 8, right: 0 };`)).toHaveLength(2);
    expect(physicalSides(`const s = { textAlign: 'right' };`)).toHaveLength(1);
    expect(physicalSides(`const s = { marginStart: 8, end: 0, paddingEnd: 4 }; // left right`)).toEqual([]);
    expect(physicalSides(`<SafeAreaView edges={['top', 'left', 'right']}>`)).toEqual([]);
  });

  it('a hex literal and an rgba colour', () => {
    expect(hexLiterals(`const c = '#F87171';`)).toHaveLength(1);
    expect(hexLiterals(`const c = 'rgba(0,0,0,0.5)';`)).toHaveLength(1);
    expect(hexLiterals(`const c = 'transparent'; // #FFF`)).toEqual([]);
  });

  it('a MaterialIcons import', () => {
    expect(materialIconsImports(`import { MaterialIcons } from '@expo/vector-icons';`)).toHaveLength(1);
    expect(materialIconsImports(`import { Icon } from '@/components/ui/Icon';`)).toEqual([]);
  });
});

describe('the Classes screen keeps its structure (Story 35.2)', () => {
  const screen = stripComments(source('app/(tabs)/classes/index.tsx'));

  it('is at most 200 lines and imports the toast through ClassesToast, never ui/Toast', () => {
    expect(source('app/(tabs)/classes/index.tsx').split('\n').length).toBeLessThanOrEqual(200);
    expect(screen).toContain("from '@/components/ClassesToast'");
    expect(screen).not.toContain('@/components/ui/Toast');
  });

  it('the title is the shared header bar\'s, which gives it the header role', () => {
    expect(screen).toContain("<AppHeader title={t('classes.title')} />");
    const bar = stripComments(source('components/ladder/AppHeader.tsx'));
    expect(bar).toMatch(/<Text ref=\{titleRef\} variant="heading" accessibilityRole="header">\s*\{title\}/);
    expect(bar).toContain('{onBack ? <BackControl kind="back" onPress={onBack} /> : start}');
    expect(bar).toContain('{onClose ? <BackControl kind="close" onPress={onClose} /> : end}');
    expect(screen.indexOf('<AppHeader')).toBeLessThan(screen.indexOf('<ClassesAvailableList'));
  });
});

describe('the day strip and the lists (Story 35.2)', () => {
  const strip = stripComments(source('components/DayStrip.tsx'));
  const available = stripComments(source('components/ClassesAvailableList.tsx'));
  const bookings = stripComments(source('components/ClassesBookingsList.tsx'));

  it('the strip caps its two texts at 130% and a cell is a button with its date, selected and today state', () => {
    expect(strip.match(/maxFontSizeMultiplier=\{MAX_FONT_SCALE\}/g)).toHaveLength(2);
    expect(strip).toContain('const MAX_FONT_SCALE = 1.3;');
    expect(strip).toContain('accessibilityRole="button"');
    expect(strip).toContain('accessibilityState={{ selected: cell.isSelected }}');
    expect(strip).toContain('formatLongDate(cell.dayKey, i18n.language)');
    expect(strip).toContain('const PILL_SIZE = 36;');
    expect(strip).toContain('const RING_WIDTH = 2;');
  });

  it('the strip is the only place the gym accent is read on the screen, and only for the selected pill', () => {
    expect(strip).toContain('useAccent()');
    expect(strip).toContain('cell.isSelected ? { backgroundColor: accent.fill }');
    expect(strip).toContain('accent.onAccent');
    for (const code of [available, bookings]) expect(code).not.toMatch(/useAccent|useGymAccentColor|accent\./);
  });

  it('Book is the compact accent pill and Cancel the compact destructive (outlined) pill, both 48 to touch (Ladder cards, 2026-12-06)', () => {
    expect(available).toMatch(/<PillButton\s+label=\{t\('classes\.available\.book'\)\}\s+size="compact"/);
    expect(available).not.toContain('variant="primary"');
    expect(available).not.toContain("from '@/components/ui/Button'");
    expect(bookings).toMatch(/<PillButton\s+label=\{t\('classes\.bookings\.cancel'\)\}\s+size="compact"\s+destructive/);
    expect(bookings).not.toContain("from '@/components/ui/Button'");
  });

  it('both lists use screenStateOf, the shared faces and the Refresh row, and Book and Cancel carry the offline reason as a hint', () => {
    for (const code of [available, bookings]) {
      expect(code).toContain("from '@/lib/screenState'");
      expect(code).toContain('<ErrorFace');
      expect(code).toContain('<EmptyState');
      expect(code).toContain('<ClassesSkeleton');
      expect(code).toContain('<RefreshRow');
      expect(code).toContain("accessibilityHint={");
      expect(code).toContain("t('classes.offlineBanner')");
      expect(code).not.toMatch(/ActivityIndicator/);
    }
  });

  it('the day strip is not shown on My bookings, and the strip, the scroll sync and the jump live in Available', () => {
    expect(bookings).not.toContain('<DayStrip');
    expect(available).toContain('<DayStrip');
    expect(available).toContain('jumpTarget(');
    expect(available).toContain('sectionAtTop(');
    expect(available).toContain('onViewableItemsChanged={onViewableItemsChanged}');
    expect(available).toContain('onScrollToIndexFailed={onScrollToIndexFailed}');
    expect(available).toContain('stickySectionHeadersEnabled={false}');
    expect(available).toContain('itemIndex: 0');
  });

  it('the Available empty state has the image slot fed by classesEmptyImage, which ships empty', () => {
    expect(available).toContain('image={classesEmptyImage}');
    expect(stripComments(source('components/classesEmptyImage.ts'))).toContain('export const classesEmptyImage: ReactNode = null;');
  });

  it('a failed refresh adds no red: neither list names a danger or error colour', () => {
    for (const code of [available, bookings]) expect(code).not.toMatch(/danger|textDanger|statusDanger/i);
  });
});

describe('the Calendar screen keeps its structure (Story 35.3)', () => {
  const screen = stripComments(source('app/calendar.tsx'));
  const panel = stripComments(source('components/CalendarPanel.tsx'));
  const grid = stripComments(source('components/CalendarGrid.tsx'));
  const cell = stripComments(source('components/CalendarDayCell.tsx'));
  const bar = stripComments(source('components/MonthBar.tsx'));
  const hint = stripComments(source('components/AtRiskHint.tsx'));
  const CALENDAR_FILES = [screen, panel, grid, cell, bar, hint];

  it('no calendar file uses ThemedText or the Card', () => {
    for (const code of CALENDAR_FILES) expect(code).not.toMatch(/ThemedText|components\/ui\/Card/);
  });

  it('the screen: the shared back control, the title, the panel with the hero, the pull to refresh and the Refresh row with no time', () => {
    expect(screen).toContain('<AppHeader title={view.title} onBack={() => router.back()} />');
    expect(screen).toContain("<CalendarPanel view={view} refresh={refresh} shift={shift} selectDay={selectDay} showHero inset={spacingTokens['screen-margin']} />");
    expect(screen).toContain('<RefreshControl');
    expect(screen).toContain('<RefreshRow onRefresh={() => void refresh()} refreshing={refreshing} />');
    expect(screen).not.toContain('updatedAt');
    expect(screen).toContain('<GymAccentColorProvider>');
    expect(screen).not.toContain('←');
  });

  it('the panel keeps its props, gains showHero off by default, and only the screen passes it', () => {
    expect(panel).toContain('showHero?: boolean;');
    expect(panel).toContain('hideAtRiskHint = false, showHero = false, inset: insetProp');
    expect(panel).toContain('inset?: number;');
    expect(stripComments(source('app/(tabs)/streak/index.tsx'))).not.toContain('showHero');
  });

  it('the panel draws, in order: hero, month bar, banner, grid or list, at-risk hint, legend, day row', () => {
    const order = ['{hero}', '<MonthBar', '<Banner tone="warning" message={view.banner}', '{slot}', '<AtRiskHint hint={view.atRiskHint}', 'styles.legend', '<ListRow title={view.detail} divider={false} />'];
    const at = order.map((piece) => panel.indexOf(piece, panel.indexOf('const top = (')));
    expect(at.every((index) => index > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('the hero is the hero-numeral with the label trimmed, hidden from assistive tech, and an empty month shows its sentence and no numeral', () => {
    expect(panel).toContain('<Text variant="hero-numeral">{summary.numeral}</Text>');
    expect(panel).toContain('{summary.after.trim()}');
    expect(panel).toContain('<Text variant="body">{summary.text}</Text>');
    expect(panel).toMatch(/accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style=\{inset\}/);
  });

  it('the faces: a SkeletonGroup holds the hero block and another the cell blocks (the month bar is in neither, Epic 35 review), the error and unsaved faces are the ErrorFace with the existing refresh', () => {
    expect(panel.match(/<SkeletonGroup/g)).toHaveLength(2);
    expect(panel).toContain('<Skeleton shape="block"');
    expect(panel).toContain('<CalendarSkeleton size={size} />');
    expect(panel).toContain("'engage.calendar.errorTitle'");
    expect(panel).toContain("'engage.calendar.offline.noneTitle'");
    expect(panel).toContain('onRetry={() => void refresh()}');
    expect(panel).toContain('<Banner tone="warning"');
    expect(panel).not.toMatch(/danger|textDanger|statusDanger/i);
    expect(grid).not.toMatch(/SkeletonGroup/);
  });

  it('above 130% the grid is the list of visit days, from the same weeks, and the swipe goes through swipeToShift', () => {
    expect(panel).toContain('calendarShowsList(fontScale)');
    expect(panel).toContain('visitDayList(view.weeks)');
    expect(panel).toContain('swipeToShift(gesture.dx)');
    expect(panel).toContain('useWindowDimensions()');
    expect(panel).toContain('calendarCellSize(width, margin > 0 ? margin : CALENDAR_INSET)'); // Story 35.6: the second argument is the inset
    expect(panel).not.toMatch(/SWIPE_DISTANCE/);
  });

  it('the legend is body-small in text-secondary, wraps, and shows the cell shapes', () => {
    expect(panel).toContain('<Text variant="body-small" themeColor="textSecondary" style={styles.legendText}>');
    expect(panel).toContain("flexWrap: 'wrap'");
    expect(panel).toContain('name="shield"');
  });

  it('the grid is plain: seven flex columns shared with the header, rows ROW_GAP apart, a hit slop from hitSlopFor, a run position per cell, no card', () => {
    expect(grid).toContain('hitSlopFor(size, size, Platform.OS)');
    expect(grid).toContain('gap: ROW_GAP');
    expect(grid).toContain('const runs = runPositions(week.cells);');
    expect(grid).toContain('run={runs[index]}');
    expect(grid).toContain('columnWidth={columnWidth}');
    expect(grid).toMatch(/column: \{\s*flex: 1/);
    expect(grid).toContain('maxFontSizeMultiplier={MAX_FONT_SCALE}');
    expect(grid).toContain('const MAX_FONT_SCALE = 1.3;');
    expect(grid).not.toMatch(/Card|CELL_SIZE/);
  });

  it('the cell (redrawn 2026-12-15): a fixed circle with no border of its own, states by shape, the numeral in body-small-strong capped at 130%, no opacity dim and no legacy colour', () => {
    expect(cell).toContain('{ width: size, height: size }');
    expect(cell).toContain('borderRadius: radiusTokens.full');
    // an ordinary day draws nothing round it: the cell style has no border width, only the ring, the inner ring and (not here) a fill when selected
    expect(cell).toMatch(/cell: \{ borderRadius: radiusTokens\.full, alignItems: 'center', justifyContent: 'center' \}/);
    expect(cell).not.toMatch(/cell: \{[^}]*borderWidth/);
    expect(cell).toContain('bandBox(run, size, columnWidth)');
    expect(cell).toContain('backgroundColor: theme.colors.border');
    expect(cell).toContain('borderColor: accent.onAccent');
    expect(cell).toContain('<Text variant="body-small-strong" maxFontSizeMultiplier={MAX_FONT_SCALE}');
    expect(cell).toContain('const MAX_FONT_SCALE = 1.3;');
    expect(cell).toContain('hitSlop={hitSlop}');
    expect(cell).toContain('useAtRiskPulse()');
    expect(cell).toContain('theme.colors.status.warning.fill');
    expect(cell).toContain("borderStyle: 'dashed'");
    expect(cell).toContain('theme.colors.borderStrong');
    expect(cell).toContain('theme.colors.textTertiary');
    expect(cell).toContain('const INNER_RING_GAP = 3;');
    expect(cell).toContain('const RING = 2;');
    expect(cell).not.toMatch(/opacity: 0\.|faded &&|CELL_SIZE|useGymAccentColor|getContrastTextColor|text-secondary|themeColor="text"|CornerGlyph|cornerMark/);
  });

  it('the one mark under the numeral is gated on marksVisible, comes in the order hours, star, shield, and the at-risk hours are the caption', () => {
    const flat = cell.replace(/\s+/g, ' ');
    expect(flat).toContain('const mark = markKind(cell, marksVisible(size, fontScale));');
    expect(flat).toContain('const look = selectedLook(cell);');
    expect(flat).toContain("look === 'fill' ? { backgroundColor: theme.colors.border } : null");
    expect(flat).toContain("look === 'ring' && <View");
    expect(flat).toContain('start: band.startInset');
    expect(flat).toContain('end: band.endInset');
    expect(flat).toContain('borderTopStartRadius');
    expect(flat).toContain('borderBottomEndRadius');
    expect(flat).toContain('const markView = mark === \'hours\' ? ( <Text variant="caption"');
    expect(flat).toMatch(/mark === 'star' \? \( <Mark name="star"/);
    expect(flat).toMatch(/mark === 'shield' \? \( <Mark name="shield"/);
    expect((flat.match(/<Mark /g) ?? []).length).toBe(2);
    expect((flat.match(/\{markView\}/g) ?? []).length).toBe(1);
  });

  it('the month bar: two carets with a 44 (48 Android) hit, a disabled caret in text-tertiary with no opacity, the month in subheading with the heading label', () => {
    expect(bar).toContain('name="caret-left"');
    expect(bar).toContain('name="caret-right"');
    expect(bar).toContain("Platform.OS === 'android' ? TOUCH_MIN.android : TOUCH_MIN.ios");
    expect(bar).toContain("color={enabled ? 'text-primary' : 'text-tertiary'}");
    expect(bar).toContain('accessibilityState={{ disabled: !enabled }}');
    expect(bar).toContain('<Text variant="subheading" accessibilityRole="header" accessibilityLabel={headingLabel}');
    expect(bar).not.toMatch(/opacity/);
    expect(bar).not.toMatch(/services\/|expo-router|useTranslation/);
  });

  it('the at-risk hint is body-small text, and its logic (the live region, the once-per-focus announcement) is untouched', () => {
    expect(hint).toContain('<Text variant="body-small">{announcement}</Text>');
    expect(hint).toContain('accessibilityLiveRegion="polite"');
    expect(hint).toContain('useFocusEffect(');
    expect(hint).not.toContain('alert');
  });

  it('the pure layout module imports no react, no react-native and no service', () => {
    const layout = stripComments(source('lib/calendarLayout.ts'));
    expect(layout).not.toMatch(/from 'react|from 'expo|@\/services|@\/hooks|new Date|Date\./);
  });
});

describe('the Streak tab keeps its structure (Story 35.4)', () => {
  const screen = stripComments(source('app/(tabs)/streak/index.tsx'));
  const section = stripComments(source('components/WeeklyRingCard.tsx'));
  const hero = stripComments(source('components/StreakHero.tsx'));
  const chip = stripComments(source('components/StreakChip.tsx'));
  const toast = stripComments(source('components/StreakToast.tsx'));
  const lib = stripComments(source('lib/streakHero.ts'));
  const numeral = stripComments(source('components/CountUpNumeral.tsx'));
  const hint = stripComments(source('components/AtRiskHint.tsx'));
  const NEW_FILES = [hero, chip, toast, lib];

  it('the screen: the title is in the shared header bar, the gate-off line is body-small, the hero comes from buildStreakHero and the retry is loadRing', () => {
    expect(screen).toContain("<AppHeader title={t('engage.streak.title')} />");
    expect(screen).toContain('<Text variant="body-small" themeColor="textSecondary">');
    expect(screen).toContain('hero={buildStreakHero(engagementView, engagement, t)}');
    expect(screen).toContain('onRetry={loadRing}');
    expect(screen).toMatch(/const \{ view: engagementView, engagement, loadForHome: loadEngagement/);
    expect(screen).not.toMatch(/ThemedText type="subtitle"|#[0-9A-Fa-f]{3,8}\b/);
  });

  it('the toast is the shared Toast through StreakToast: the screen imports no ui/Toast and draws no colour of its own', () => {
    expect(screen).toContain("from '@/components/StreakToast'");
    expect(screen).toContain('<StreakToast text={toast}');
    expect(screen).not.toContain('@/components/ui/Toast');
    expect(toast).toContain('<Toast message={text} />');
    expect(toast).toContain('accessibilityLiveRegion="polite"');
  });

  it('the screen adds no request, route or state: the loaders, the guard and the one settle are as they were', () => {
    expect(screen.match(/useState\(/g)).toHaveLength(2);
    expect(screen).toContain('const seq = ++loadSeq.current;');
    expect(screen).not.toMatch(/@\/services\/|getMyEngagement|openEngagement/);
  });

  it('the numeral is the one from buildStreakHero, counted up by the CountUpNumeral of Story 34.4 and no second count-up', () => {
    expect(hero).toContain('<CountUpNumeral value={hero.numeral} label={hero.spoken} variant="display-numeral" />');
    expect(hero).not.toMatch(/useCountUp|AnimatedCountInput|withTiming|Animated\./);
    expect(lib).toContain("from '@/lib/homeStreakLine'");
    expect(lib).toContain('homeStreakNumeral(view, engagement)');
    expect(lib).not.toMatch(/streakWeeks/);
    expect(numeral).toContain("variant?: 'hero-numeral' | 'display-numeral' | 'celebration-numeral';");
    expect(numeral).toContain("variant = 'hero-numeral'");
    expect(numeral).toContain('typographyBehaviour(variant)');
    expect(numeral).toContain('resolveTypography(variant, bold, size)');
  });

  it('the presentation files import no service and no router, and the hero draws no "days in a row" key', () => {
    for (const code of [hero, chip, toast, section]) expect(code).not.toMatch(/@\/services\/|from 'expo-router'|@\/lib\/supabase/);
    for (const code of NEW_FILES) expect(code).not.toMatch(/streak\.daily|days in a row|daysInARow/);
    expect(hero).not.toMatch(/ui\/Card'|<Card\b|variant="raised"|variant="flat"/);
  });

  it('the block is one button with the ring sentence, one bar per visit of the goal through weekBarLook, and the accent is the flame and the bars only', () => {
    // The ring went with the Ladder look: what it said as a progressbar is in the one label of the button around the block, and the caption under the count says the goal is met.
    expect(section).toMatch(/<Pressable accessibilityRole="button" accessibilityLabel=\{view\.cardLabel\} accessibilityHint=\{view\.cardHint\} onPress=\{onPressCard\}>\s*<StreakHero view=\{view\} hero=\{hero\} \/>/);
    expect(hero).toMatch(/view\.ring\.segments\.map\(\(segment, index\) => \(\s*<View key=\{index\} style=\{\[styles\.bar, weekBarLook\(segment, theme\.colors, accent\)\]\} \/>/);
    expect(hero).toContain('<Text variant="heading">{view.ring.centre}</Text>');
    expect(hero).toContain('<Text variant="body">{view.caption}</Text>');
    expect(hero).not.toContain('accessibilityRole="progressbar"');
    expect(hero.match(/useAccent\(\)/g)).toHaveLength(1);
    expect(hero.match(/accent\.fill/g)).toHaveLength(1);
    expect(chip.match(/accent\.fill/g)).toHaveLength(1);
    expect(section).not.toMatch(/useAccent|useGymAccentColor/);
  });

  it('the section: no heading row, the goal row is one 44 (48 Android) button with the existing label, and the card button, the Shield area and the order are kept', () => {
    expect(section).not.toMatch(/headingRow|view\.title|accessibilityRole="header"/);
    expect(section).toContain('const TARGET = Platform.OS === \'android\' ? TOUCH_MIN.android : TOUCH_MIN.ios;');
    expect(section).toContain('{view.goalButton.label}');
    expect(section).toContain('name="pencil-simple" size="xs"');
    expect(section.match(/minHeight: TARGET/g)).toHaveLength(2);
    const order = ['onPress={onGoalPress}', 'onPress={onGoalHintPress}', '<StreakHero view={view} hero={hero} />', '<StreakHeroSkeleton />', '<ErrorFace', '<ShieldArea view={view}'];
    const at = order.map((piece) => section.indexOf(piece, section.indexOf('export function WeeklyRingSection')));
    expect(at.every((index) => index > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it('the faces: one SkeletonGroup, the ErrorFace with the screen retry for this block only, and the gate-off line unchanged', () => {
    expect(hero).toContain('<SkeletonGroup>');
    expect(hero.match(/<SkeletonGroup/g)).toHaveLength(1);
    expect(section).toContain("<ErrorFace title={t('engage.streak.errorTitle')} body={view.message} onRetry={onRetry} />");
    expect(section).not.toMatch(/danger|textDanger|statusDanger/i);
  });

  it('the chip is a 36 pt pill on surface with a border and the flame; the hint is a plain line with no box, still a polite live region and never an alert', () => {
    expect(chip).toContain("minHeight: spacingTokens['chip-height']");
    expect(chip).toContain('theme.colors.surface');
    expect(chip).toContain('borderColor: theme.colors.border');
    expect(chip).toContain('name="flame"');
    expect(hint).not.toMatch(/borderWidth|borderRadius|borderColor/);
    expect(hint).toContain('accessibilityLiveRegion="polite"');
    expect(hint).toContain('useAtRiskPulse()');
    expect(hint).not.toContain('alert');
    expect(hint).toContain('color: warning.text');
  });

  it('showHero stays absent from the Streak call of the calendar panel', () => {
    expect(screen).not.toContain('showHero');
  });

  it('the shared pieces the story names are reused, none rebuilt: the hint, the numeral, the faces and the toast', () => {
    expect(hero).toContain("from '@/components/AtRiskHint'");
    expect(hero).toContain("from '@/components/CountUpNumeral'");
    expect(hero).toContain("from '@/components/ui/Skeleton'");
    expect(section).toContain("from '@/components/ui/ErrorFace'");
    expect(toast).toContain("from '@/components/ui/Toast'");
  });
});

describe('the Streak tab Shield row, sheet, notice and comeback card (Story 35.5)', () => {
  const FILES = ['components/ShieldChip.tsx', 'components/ShieldExplainerSheet.tsx', 'components/ShieldNoticeRow.tsx', 'components/ComebackCard.tsx', 'components/StampSegments.tsx'] as const;
  const section = stripComments(source('components/WeeklyRingCard.tsx'));
  const chip = stripComments(source('components/ShieldChip.tsx'));
  const sheet = stripComments(source('components/ShieldExplainerSheet.tsx'));
  const notice = stripComments(source('components/ShieldNoticeRow.tsx'));
  const comeback = stripComments(source('components/ComebackCard.tsx'));
  const segments = stripComments(source('components/StampSegments.tsx'));

  it('no ThemedText, IconChip, MaterialIcons or legacy Card in the five files or in the section file', () => {
    for (const code of [...FILES.map((file) => stripComments(source(file))), section]) {
      expect(code).not.toMatch(/ThemedText|themed-text|IconChip|ThemedView/);
    }
    for (const code of [comeback, notice, sheet, chip]) expect(code).not.toMatch(/components\/ui\/Card'|useGymAccentColor|\bModal\b|rgba/);
  });

  it('the sheet is the shared BottomSheet and returns focus to the chip; the chip takes the ref', () => {
    expect(sheet).toContain('<BottomSheet');
    expect(sheet).toContain('returnFocusRef={returnFocusRef}');
    expect(sheet).toContain('<Icon name="shield" size="lg" color="text-secondary" />');
    expect(sheet).toContain('view.holding');
    expect(sheet).toContain('view.nextLine');
    expect(chip).toContain('ref?: Ref<HostInstance>');
    expect(section).toContain('ref={chipRef}');
    expect(section).toContain('returnFocusRef={chipRef}');
  });

  it('the sheet opens only for a held Shield and the section draws nothing but on a card', () => {
    expect(section).toContain('{chip && <ShieldExplainerSheet');
    expect(section).toContain("{view.kind === 'card' && <ShieldArea");
  });

  it('the notice is the shared info Banner with its own Got it, dismissed by id', () => {
    expect(notice).toContain('<Banner tone="info" icon="shield" message={notice.text} onDismiss={() => onDismiss(notice.id)} />');
  });

  it('the comeback card is the shared NoticeCard, one spoken sentence, segments in the accent fill, no "0 / 3" numeral', () => {
    expect(comeback).toContain('<NoticeCard');
    expect(comeback).toContain('accessibilityLabel={view.accessibilityLabel}');
    expect(comeback).toContain('useAccent()');
    expect(comeback).toContain('color={accent.fill}');
    expect(comeback).toContain('{view.numeral && ');
    expect(comeback).not.toMatch(/action=/);
  });

  it('the segments sit on the border track and keep their props', () => {
    expect(segments).toContain('theme.colors.border');
    expect(segments).not.toContain('backgroundSelected');
    for (const prop of ['total: number;', 'done: number;', 'dashed?: number;', 'color: string;', 'height?: number;']) expect(segments).toContain(prop);
  });

  it('the Shield row stays chip first, the line beside it as body-small text-secondary, and no red or loss wording', () => {
    expect(section).toMatch(/<Text variant="body-small" themeColor="textSecondary" style=\{styles\.shieldLine\}>/);
    for (const code of [chip, sheet, notice, comeback, segments]) expect(code).not.toMatch(/danger|textDanger|statusDanger/i);
  });
});

describe('the Streak tab standing, calendar block, badges row and section order (Story 35.6)', () => {
  const screen = stripComments(source('app/(tabs)/streak/index.tsx'));
  const standing = stripComments(source('components/LeaderboardHomeCard.tsx'));
  const panel = stripComments(source('components/CalendarPanel.tsx'));
  const row = stripComments(source('components/ui/ListRow.tsx'));

  it('the badge strip is one card button with round medals: accent fill when earned, a 1 pt border when not, decoration hidden from assistive technology', () => {
    const strip = stripComments(source('components/BadgeStrip.tsx'));
    expect(strip).toContain("accessibilityRole=\"button\"");
    expect(strip).toContain('accessibilityLabel={accessibilityLabel}');
    expect(strip).toContain('borderRadius: radiusTokens.full');
    expect(strip).toContain('medal.earned ? { backgroundColor: accent.fill } : { borderWidth: 1, borderColor: theme.colors.border }');
    expect(strip).toContain('tint={accent.onAccent}');
    expect((strip.match(/importantForAccessibility="no-hide-descendants"/g) ?? []).length).toBe(2);
    expect(strip).toContain('stripMedalSize(stripContentWidth(width))');
    expect(strip).not.toMatch(/\b(marginLeft|marginRight|paddingLeft|paddingRight|left|right):/);
  });

  it('the sections come in order: hero block, badge strip, calendar block, standing row, Refresh row', () => {
    const order = ['<WeeklyRingSection', '<BadgeStrip', '<CalendarPanel', '<LeaderboardHomeCard', '<RefreshRow'];
    const at = order.map((piece) => screen.indexOf(piece));
    expect(at.every((index) => index > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    // Each section sits behind the gate (the Refresh row inside a wrapper).
    for (const piece of [order[2], order[3]]) expect(screen).toContain(`{gate === 'on' && ${piece}`);
    expect(screen).toMatch(/\{gate === 'on' && \(\s*<BadgeStrip /);
    expect(screen).toMatch(/\{gate === 'on' && \(\s*<View style=\{styles\.margin\}>\s*<RefreshRow/);
  });

  it('no Card, ThemedText, IconChip, Pressable or SectionHeader on the screen or in the standing file, so the comeback card is the only card', () => {
    for (const code of [screen, standing]) expect(code).not.toMatch(/\bCard\b|ThemedText|themed-text|IconChip|Pressable|SectionHeader/);
    expect(screen).not.toContain('Spacing.four');
  });

  it('the Refresh row carries no updatedAt and runs the one handleRefresh the pull runs; the control and the row share one refreshing state', () => {
    expect(screen).toContain('<RefreshRow onRefresh={() => void handleRefresh()} refreshing={refreshing} />');
    expect(screen).not.toMatch(/<RefreshRow[^>]*updatedAt/);
    expect(screen).toContain('<RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />');
    expect(screen).toContain('await Promise.all([loadRing(), calendar.refresh()]);');
  });

  it('the calendar block passes the screen margin as its inset and never showHero', () => {
    expect(screen).toContain("inset={spacingTokens['screen-margin']}");
    expect(screen).not.toContain('showHero');
    expect(screen).toContain('hideAtRiskHint={ringShowsHint}');
  });

  it('the margins: no side padding on the scroll content, a 20 wrapper for the title, ring section and Refresh row, 32 between sections', () => {
    expect(screen).toMatch(/scrollContent: \{\s*gap: spacingTokens\['section-gap'\],\s*\}/);
    expect(screen.match(/paddingHorizontal: spacingTokens\['screen-margin'\]/g)).toHaveLength(2);
    expect(screen).toContain('gap: Spacing.three');
  });

  it('the badge strip opens /badges and keeps today\'s "Badges, 2 of 5" label', () => {
    expect(screen).toContain('accessibilityLabel={badgesLabel} onPress={() => router.push(\'/badges\')}');
    expect(screen).toContain("`${t('engage.profile.badges.row')}, ${badgesValue}`");
  });

  it('the standing row is one ListRow: the numeral, the headline, the behind line, the updated time, one label, the skeleton and the error face', () => {
    expect(standing).toContain('leadingNumeral={view.rankNumeral ?? undefined}');
    expect(standing).toContain('title={view.headline}');
    expect(standing).toContain('meta={view.line ?? undefined}');
    expect(standing).toContain('detail={view.updated ?? undefined}');
    expect(standing).toContain('accessibilityLabel={view.accessibilityLabel}');
    expect(standing).toContain('onPress={onPress}');
    expect(standing).toContain('<SkeletonGroup');
    expect(standing).toContain('<ErrorFace title={view.title} body={view.text} onRetry={onRetry} />');
    expect(standing).toContain("if (view.kind === 'hidden') return null;");
    expect(standing).not.toMatch(/@\/services\/|expo-router|@\/lib\/supabase/);
  });

  it('ListRow gains leadingNumeral in stat-numeral, additive, before leading; the panel gains inset with the Calendar screen unchanged', () => {
    expect(row).toContain('leadingNumeral?: string;');
    expect(row).toContain('<Text variant="stat-numeral" style={styles.leading}>');
    expect(row.indexOf('{leadingNumeral ? (')).toBeLessThan(row.indexOf('{leading ? ('));
    expect(panel).toContain('const margin = insetProp ?? (showHero ? CALENDAR_INSET : 0);');
    expect(panel).toContain('calendarCellSize(width, margin > 0 ? margin : CALENDAR_INSET)');
    expect(stripComments(source('app/calendar.tsx'))).toContain("<CalendarPanel view={view} refresh={refresh} shift={shift} selectDay={selectDay} showHero inset={spacingTokens['screen-margin']} />");
  });
});

describe('the leaderboard keeps its structure (Story 35.7)', () => {
  const screen = stripComments(source('app/leaderboard.tsx'));
  const rowFile = stripComments(source('components/LeaderboardRow.tsx'));
  const notice = stripComments(source('components/LeaderboardNotice.tsx'));
  const block = stripComments(source('components/OwnRankBlock.tsx'));
  const ownRank = stripComments(source('lib/leaderboardOwnRank.ts'));
  const switchRow = stripComments(source('components/ui/SwitchRow.tsx'));
  const FILES = [screen, rowFile, notice, block];

  it('none of the five leaderboard files uses a legacy part', () => {
    for (const code of [...FILES, ownRank]) {
      // Ladder look (2026-12-06): the own-rank card is the plain surface `Card` and the board is a `GroupCard`; nothing else is a legacy part.
      expect(code).not.toMatch(/ThemedText|ThemedView|IconChip|\bPressable\b|\bSwitch\b|MaterialIcons|\bAvatar\b/);
    }
  });

  it('the list is built only from the list face and the notice only from the notice face', () => {
    expect(screen).toContain("view.face === 'list' && (");
    expect(screen.match(/view\.items\.map\(/g)).toHaveLength(1);
    expect(screen.indexOf('view.items.map(')).toBeGreaterThan(screen.indexOf("view.face === 'list' && ("));
    expect(screen).toContain("view.face === 'notice' && view.notice ? (");
    expect(screen.match(/<LeaderboardNotice/g)).toHaveLength(1);
    expect(screen.indexOf('<LeaderboardNotice')).toBeGreaterThan(screen.indexOf("view.face === 'notice' && view.notice ? ("));
    expect(screen.indexOf('<LeaderboardNotice')).toBeLessThan(screen.indexOf('<ScrollView'));
    expect(screen).toContain("view.face === 'notEnough' && view.notEnough && (");
    expect(screen).toContain("view.face === 'error' && view.errorText && (");
  });

  it('the notice body has no ScrollView and no pull to refresh around it; the board body has both', () => {
    const noticeBody = screen.slice(screen.indexOf('<LeaderboardNotice'), screen.indexOf('<ScrollView'));
    expect(noticeBody).not.toMatch(/ScrollView|RefreshControl/);
    expect(screen.match(/<ScrollView/g)).toHaveLength(1);
    expect(screen.match(/<RefreshControl/g)).toHaveLength(1);
    expect(screen).toContain('refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}');
  });

  it('the notice: the two Buttons sit outside its ScrollView, pinned below it, and the root is a bounded flex column', () => {
    const scrollEnd = notice.indexOf('</ScrollView>');
    expect(scrollEnd).toBeGreaterThan(0);
    expect(notice.match(/<ScrollView/g)).toHaveLength(1);
    expect(notice.slice(0, scrollEnd)).not.toContain("<Button");
    expect(notice.slice(scrollEnd).match(/<Button /g)).toHaveLength(2);
    expect(notice).toMatch(/root: \{\s*flex: 1,/);
    expect(notice).toMatch(/scroll: \{\s*flex: 1,/);
    expect(notice).toContain('<Icon name="eye-slash" size="xl" color="text-secondary" />');
    expect(notice).toContain('<Text variant="headline" accessibilityRole="header">');
    expect(notice).toContain('<Banner tone="warning" message={view.error} />');
    expect(notice).toContain("onPress={() => onChoose('show')}");
    expect(notice).toContain("onPress={() => onChoose('hide')}");
    expect(notice.indexOf('variant="primary"')).toBeLessThan(notice.indexOf('variant="secondary"'));
    expect(notice).not.toMatch(/@\/services\/|expo-router|markLeaderboardNoticeSeen/);
  });

  it('the board body order: own-rank card, tabs, banner, face bodies, footnote, switch row, Refresh row', () => {
    const order = ['<OwnRankBlock', '<SegmentedControl', '<Banner tone="warning"', "view.face === 'list' && (", '<EmptyState', '<ErrorFace', 'view.footnote ?', '<SwitchRow', '<RefreshRow'];
    const at = order.map((piece) => screen.indexOf(piece, screen.indexOf('<ScrollView')));
    expect(at.every((index) => index > 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
  });

  it('the screen: back control, header title, the two banner lines, no joined string, Refresh row with no time, shown on list and not-enough only', () => {
    expect(screen).toContain('<AppHeader title={view.title} subtitle={view.subtitle} onBack={() => router.back()} />');
    expect(screen).toContain('<GymAccentColorProvider>');
    expect(screen).toContain('<Banner tone="warning" message={view.banner.text} />');
    expect(screen).toContain('{view.banner.updated}');
    expect(screen).toContain('{view.banner.applies}');
    expect(screen).toContain('<RefreshRow onRefresh={() => void refresh()} refreshing={refreshing} />');
    expect(screen).not.toContain('updatedAt');
    expect(screen).toContain("const canRefresh = view.face === 'list' || view.face === 'notEnough';");
    expect(screen).toContain('const ownRank = ownRankOf(view);');
    expect(screen).toContain("{ownRank ? <OwnRankBlock view={ownRank} /> : view.face === 'loading' ? <RankSkeleton /> : null}");
    expect(screen).not.toContain('←');
  });

  it('loading is the numeral block and six 56 rows around the tabs, which stay drawn (Epic 35 review: the tapped tab keeps focus)', () => {
    expect(screen.match(/<SkeletonGroup/g)).toHaveLength(2);
    expect(screen).toContain('<Skeleton shape="block" height={RANK_SKELETON_HEIGHT} />');
    expect(screen).not.toContain('<Skeleton shape="block" height={48} />');
    expect(screen).toContain('<Skeleton shape="block" height={56} />');
    expect(screen).toContain('const SKELETON_ROWS = [0, 1, 2, 3, 4, 5];');
    expect(screen).toContain('<SegmentedControl options={view.tabs} value={tab} onChange={selectTab} />');
    expect(screen).toContain('<View style={styles.padded}>\n              <SegmentedControl');
    // The control is not in a conditional: no face check sits between the own-rank line and it.
    const between = screen.slice(screen.indexOf('<RankSkeleton />'), screen.indexOf('<SegmentedControl'));
    expect(between).not.toMatch(/view\.face === 'loading' \? \(/);
    expect(screen.indexOf('<RowsSkeleton />')).toBeGreaterThan(screen.indexOf('<SegmentedControl'));
  });

  it('the error face is the shared ErrorFace inside the alert wrapper, with the existing refresh and a warning tone', () => {
    expect(screen).toMatch(/<View accessibilityRole="alert" accessibilityLiveRegion="polite" style=\{styles\.padded\}>\s*<ErrorFace title=\{t\('engage\.leaderboard\.error\.title'\)\} body=\{view\.errorText\} onRetry=\{\(\) => void refresh\(\)\} retrying=\{refreshing\} \/>\s*<\/View>/);
    expect(screen).not.toMatch(/danger|statusDanger/i);
  });

  it('not enough members is an EmptyState with the users-three glyph and the support sentence as one body line, no action', () => {
    expect(screen).toContain('<EmptyState icon="users-three" title={view.notEnough.title} body={view.notEnough.body} />');
    expect(screen).toContain('<Text variant="body">{view.notEnough.support}</Text>');
  });

  it('the visibility row is the SwitchRow: the setting name, the helper, the hook handler, the offline reason only while offline', () => {
    expect(screen).toContain("label={t('engage.leaderboard.toggle.name')}");
    expect(screen).toContain('helper={view.visibility.helper}');
    expect(screen).toContain('value={view.visibility.checked}');
    expect(screen).toContain('onValueChange={toggleVisibility}');
    expect(screen).toContain('disabled={view.visibility.disabled}');
    expect(screen).toContain("disabledReason={isConnected ? undefined : t('engage.leaderboard.offline.notice')}");
    expect(screen).not.toContain('view.visibility.accessibilityLabel');
    expect(switchRow).toContain('helper?: string;');
    expect(switchRow).toContain('const hint = [helper, reason]');
  });

  it('the own-rank card (Ladder look): the hero numeral, one body sentence, one accessible element, a plain surface card, no photo and no accent text', () => {
    expect(block).toContain('<Text variant="hero-numeral">{view.numeral}</Text>');
    expect(block).toContain('<Text variant="body">{view.sentence}</Text>');
    expect(block).toContain('accessible accessibilityLabel={view.accessibilityLabel}');
    expect(block).toContain('<Card style={styles.card}>');
    expect(block).not.toMatch(/accent|PhotoCard|PHOTOS|backgroundColor/i);
    expect(block).not.toMatch(/@\/services\/|expo-router|@\/lib\/supabase/);
  });

  it('the pure rule imports no react, no react-native and no service, and finds the own row with find()', () => {
    expect(ownRank).not.toMatch(/from 'react|from 'expo|@\/services|@\/hooks|new Date|Date\./);
    expect(ownRank).toContain('view.items.find(isOwnRow)');
    expect(ownRank).toContain("if (view.face !== 'list') return null;");
    expect(ownRank).toContain('own.below ?? own.visitsText');
    expect(ownRank).toContain('numeral: own.rankText');
    expect(ownRank).not.toMatch(/\.(sort|toSorted|reduce|filter|indexOf|map)\(|\.length|\[\d\]|Math\./);
  });

  it('the row (in the board card): 56 high, a 40 wide rank column capped at 130%, a 36 round chip on status-neutral-tint, the card\'s 16 at both ends, a hairline from the content edge', () => {
    expect(rowFile).toContain("minHeight: spacingTokens['row-min-height']");
    expect(rowFile).toContain("width: spacingTokens['8']");
    expect(rowFile).toContain('maxFontSizeMultiplier={MAX_FONT_SCALE}');
    expect(rowFile).toContain('const MAX_FONT_SCALE = 1.3;');
    expect(rowFile).toContain('const CHIP_SIZE = 36;');
    expect(rowFile).toContain('theme.colors.status.neutral.tint');
    expect(rowFile).toContain('<Icon name={row.icon} size="sm" color="text-secondary" />');
    expect(rowFile).toContain("outer: { paddingStart: spacingTokens['4'] }");
    expect(rowFile).toContain("paddingEnd: spacingTokens['4'],");
    expect(rowFile).toContain('divided: { borderBottomWidth: StyleSheet.hairlineWidth }');
    expect(rowFile).toContain('borderBottomColor: theme.colors.border');
    expect(rowFile).not.toMatch(/marginHorizontal|BORDER_WIDTH|ROW_INSET/);
    expect(rowFile).toContain('accessibilityLabel={row.accessibilityLabel}');
    expect(rowFile).not.toMatch(/numberOfLines|<Avatar|Photo/);
    expect(rowFile).not.toContain('row.below');
  });

  it('the row: the own row has the accent wash across the card and keeps text-primary; its name slot says You once (no second You pill); Tied is a pill', () => {
    expect(rowFile).toContain('own ? { backgroundColor: accent.muted } : null');
    expect(rowFile).not.toContain('selfTag');
    expect(rowFile).not.toMatch(/accent\.(text|onAccent)|accentText|themeColor="accent/);
  });

  it('the gap line is the glyph and the visible sentence, one element', () => {
    expect(rowFile).toContain('<Icon name="dots-three" size="xs" color="text-secondary" />');
    expect(rowFile).toMatch(/<View accessible accessibilityLabel=\{gap\.accessibilityLabel\} style=\{styles\.outer\}>/);
    expect(rowFile).toContain('{gap.accessibilityLabel}');
  });

  it('no style in the row file is keyed by rank: nothing branches on the rank, the position or a tie, and only isSelf picks a look (FR-228)', () => {
    expect(rowFile).not.toMatch(/rankText\s*(===|!==|==|<|>|\?)|\.rankText\s*&&|rank\s*(===|!==|<|>)|position|isTied|row\.tied\s*\?\s*\{/);
    expect(rowFile).not.toMatch(/\[(row\.)?rankText\]|styles\[/);
    expect(rowFile).not.toMatch(/crown|medal|trophy|gold|silver|bronze/i);
    expect(rowFile.match(/own \?/g)).toHaveLength(1);
  });

  it('the screen imports the hook and types only: no new view-model function, no hook, no service', () => {
    expect(screen).toContain("from '@/hooks/use-leaderboard'");
    expect(screen).not.toMatch(/leaderboardView|use-leaderboard-notice|use-home-leaderboard|@\/services\//);
    expect(rowFile).toMatch(/import type \{ GapView, RowView \} from '@\/lib\/leaderboardView'/);
    expect(notice).toMatch(/import type \{ NoticeChoice, NoticeView \} from '@\/lib\/leaderboardView'/);
  });
});

describe('the goal sheet keeps its structure (Story 35.8)', () => {
  const screen = stripComments(source('app/goal.tsx'));
  const option = stripComments(source('components/GoalOption.tsx'));
  const layout = stripComments(source('lib/goalSheetLayout.ts'));
  const header = stripComments(source('components/ui/SheetHeader.tsx'));
  const rootLayout = stripComments(source('app/_layout.tsx'));

  it('goal.tsx and GoalOption.tsx use no legacy part', () => {
    for (const code of [screen, option]) {
      expect(code).not.toMatch(/ThemedText|ThemedView|ActivityIndicator|MaterialIcons|BottomSheet|getContrastTextColor/);
    }
  });

  it('the logic the screen keeps: provider, load, view model inputs, markGoalHintSeen, the one haptic, the save order, the offline read', () => {
    expect(screen).toContain('<GymAccentColorProvider>');
    expect(screen).toContain('getMyWeeklyGoal()');
    expect(screen).toContain('buildSheetViewModel({ goal, choice, isConnected, saving, saveFailed, screenWidth: width, t, language })');
    expect(screen).toMatch(/markGoalHintSeen\(userId\)/);
    expect(screen).toContain('const { isConnected } = useOfflineSync();');
    expect(screen.match(/Haptics\.impactAsync\(Haptics\.ImpactFeedbackStyle\.Light\)/g)).toHaveLength(1);
    const save = screen.slice(screen.indexOf('async function handleSave'), screen.indexOf('const select = '));
    expect(save.indexOf('await setWeeklyGoal(choice)')).toBeGreaterThan(0);
    expect(save.indexOf('Haptics.impactAsync')).toBeGreaterThan(save.indexOf('await setWeeklyGoal(choice)'));
    expect(save.indexOf('setPendingToast(savedToastMessage(result.outcome, t, language))')).toBeGreaterThan(save.indexOf('Haptics.impactAsync'));
    expect(save.indexOf('router.back()')).toBeGreaterThan(save.indexOf('setPendingToast('));
    expect(save).toContain('setSaveFailed(true);');
    expect(screen).not.toMatch(/enqueue|queue/i);
  });

  it('the header: SheetHeader pinned above the scroll, Close inert while saving, router.back, the labelled grabber, focus on the title on open', () => {
    expect(screen.match(/<SheetHeader/g)).toHaveLength(1);
    expect(screen.indexOf('<SheetHeader')).toBeLessThan(screen.indexOf('<ScrollView'));
    expect(screen).toContain("title={vm?.title ?? t('engage.goal.title')}");
    expect(screen).toContain('onClose={router.back}');
    expect(screen).toContain('titleRef={titleRef}');
    expect(screen).toContain('closeDisabled={saving}');
    expect(screen).toContain("grabberLabel={t('engage.goal.grabber')}");
    expect(screen).toContain('focusElement(titleRef)');
    expect(screen).toContain('backgroundColor: theme.colors.surfaceRaised');
    expect(screen).toContain('paddingHorizontal: SHEET_HORIZONTAL_PADDING');
  });

  it('SheetHeader gains only the optional grabberLabel, defaulting to sheet.dragHandle; the goal route hides the native grabber and keeps the rest', () => {
    expect(header).toContain('grabberLabel?: string;');
    expect(header).toContain("accessibilityLabel={grabberLabel ?? t('sheet.dragHandle')}");
    expect(rootLayout).toContain("options={{ presentation: 'formSheet', headerShown: false, sheetAllowedDetents: [0.6], sheetGrabberVisible: false }}");
  });

  it('the body order: prompt, hint, pills, effect line (polite live region), why, warning line (alert), offline line, Save', () => {
    const body = screen.slice(screen.indexOf('<ScrollView'));
    const order = ['{vm.prompt}', '{vm.hint}', 'radiogroup', '{vm.effectLine}', '{vm.why}', '{vm.errorLine}', '{vm.offlineLine}', '<Button label={vm.saveLabel}'];
    const at = order.map((piece) => body.indexOf(piece));
    expect(at.every((index) => index > 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
    expect(body).toContain('<Text variant="body" accessibilityLiveRegion="polite">');
    expect(body).not.toContain('announce(');
    expect(body).toContain('accessibilityRole="alert" style={{ color: theme.colors.status.warning.text }}');
    expect(body).not.toMatch(/danger|F87171/i);
    expect(body).toContain('disabled={!vm.saveEnabled} loading={saving}');
  });

  it('the pills are a radiogroup labelled by the question, rows from goalPillRows, one GoalOption per pill', () => {
    expect(screen).toContain('<View accessibilityRole="radiogroup" accessibilityLabel={vm.prompt}');
    expect(screen).toContain('goalPillRows(vm, fontScale)');
    expect(screen).toContain('const { width, fontScale } = useWindowDimensions();');
    expect(screen).toContain('<GoalOption key={pill.value} pill={pill} onSelect={select} />');
    expect(screen).toContain('gap: PILL_GAP');
  });

  it('GoalOption: a prop-only radio with the existing label, checked and selected state, a 44 floor, full radius, 48 on Android, flat colours', () => {
    expect(option).toContain('accessibilityRole="radio"');
    expect(option).toContain('accessibilityLabel={pill.accessibilityLabel}');
    expect(option).toContain('accessibilityState={{ selected: pill.selected, checked: pill.selected }}');
    expect(option).toContain('hitSlop={hitSlopFor(PILL_SIZE, PILL_SIZE, Platform.OS)}');
    expect(option).toContain('const PILL_SIZE = 44;');
    expect(option).toContain('borderRadius: radiusTokens.full');
    expect(option).toContain('flex: 1,');
    expect(option).toContain('{ backgroundColor: accent.muted, borderColor: accent.fill, borderWidth: 2 }');
    expect(option).toContain('{ backgroundColor: theme.colors.surface, borderColor: theme.colors.borderStrong, borderWidth: 1 }');
    expect(option).toContain('<Text variant="body-strong" maxFontSizeMultiplier={MAX_FONT_SCALE}>');
    expect(option).toContain('const MAX_FONT_SCALE = 1.3;');
    expect(option).toContain('{pill.showCheck ? <Icon name="check" size={CHECK_SIZE} color="text-primary" /> : null}');
    expect(option).not.toMatch(/accent\.(text|onAccent)|themeColor="accent|@\/services\/|expo-router|@\/lib\/supabase/);
    expect(option).toContain('export const GoalOption = memo(GoalOptionBase);');
  });

  it('loading is one SkeletonGroup of a line, seven 44 blocks, a line and a 48 block; no spinner', () => {
    expect(screen.match(/<SkeletonGroup/g)).toHaveLength(1);
    expect(screen).toContain('const SKELETON_PILLS = [0, 1, 2, 3, 4, 5, 6];');
    expect(screen).toContain('<Skeleton shape="block" height={PILL_MIN_TARGET} />');
    expect(screen).toContain("<Skeleton shape=\"block\" height={spacingTokens['9']} />");
    expect(screen).toContain("load.status === 'loading' && <GoalSkeleton />");
  });

  it('a failed load is the shared ErrorFace in an alert wrapper with the existing loader and the copy as today', () => {
    expect(screen).toMatch(/<View accessibilityRole="alert">\s*<ErrorFace title=\{t\('engage\.goal\.loadError\.title'\)\} body=\{t\('profile\.errorLoadFailed'\)\} onRetry=\{\(\) => void loadGoal\(\)\} \/>\s*<\/View>/);
  });

  it('the pure rule imports no react, no react-native and no service, builds no date and wraps only above FONT_SCALE_STACK', () => {
    expect(layout).not.toMatch(/from 'react|from 'expo|@\/services|@\/hooks|new Date|Date\./);
    expect(layout).toContain('if (fontScale <= FONT_SCALE_STACK) return vm.pillRows;');
    expect(layout).toContain('[vm.pills.slice(0, 4), vm.pills.slice(4)].filter((row) => row.length > 0)');
  });

  it('the new strings are in both catalogues', () => {
    const en = JSON.parse(source('locales/en.json')) as { engage: { goal: { grabber: string; loadError: { title: string } } } };
    const fr = JSON.parse(source('locales/fr.json')) as { engage: { goal: { grabber: string; loadError: { title: string } } } };
    expect(en.engage.goal.grabber).toBe('Close, drag handle');
    expect(en.engage.goal.loadError.title).toBe("Couldn't load");
    expect(fr.engage.goal.grabber).toBeTruthy();
    expect(fr.engage.goal.loadError.title).toBeTruthy();
  });
});

describe('the badge shelf keeps its structure (Story 35.9)', () => {
  const screen = stripComments(source('app/badges.tsx'));
  const tile = stripComments(source('components/BadgeTile.tsx'));
  const sheet = stripComments(source('components/BadgeDetailSheet.tsx'));
  const base = stripComments(source('components/Tile.tsx'));
  const shelf = stripComments(source('lib/badgeShelf.ts'));

  it('no file uses a legacy part: no ThemedText or ThemedView, no Card, no Modal or rgba, no MaterialIcons', () => {
    for (const code of [screen, tile, sheet, base]) {
      expect(code).not.toMatch(/ThemedText|ThemedView|components\/ui\/Card|MaterialIcons|<Modal|rgba|ActivityIndicator/);
    }
  });

  it('the screen keeps its logic: provider, hook inputs, share context and share image only while the sheet is open, the share message keys', () => {
    expect(screen).toContain('<GymAccentColorProvider>');
    expect(screen).toContain('useBadges(isConnected, session?.user.id ?? null, gymId)');
    expect(screen).toContain('const openTile = sheetOpen ? lastTile : null;');
    expect(screen).toContain('useShareContext(openTile?.earned === true, gymId, roomForCalendar)');
    expect(screen).toContain('openTile?.earned');
    expect(screen).toContain('buildSheetView(lastTile, t, share.canShare)');
    expect(screen).toContain('shareMessageKey(share.status)');
    expect(screen).toContain('shareRetryKey(share.status)');
    expect(screen).toContain('<ShareImageHost');
    expect(screen).not.toMatch(/get_my_badges|supabase|earnedCount|visitsRemaining|weeksProgress/);
  });

  it('the order: title row, offline banner, hero, summary, grid, footnote, Refresh row', () => {
    const body = screen.slice(screen.indexOf('<ScrollView'));
    const order = ['<Banner tone="warning"', '<BadgeTile tile={layout.hero} hero', '{layout.showSummary && view.summary', 'layout.gridRows.map', '{view.footnote}', '<RefreshRow'];
    const at = order.map((piece) => body.indexOf(piece));
    expect(at.every((index) => index > 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
    expect(screen).toContain('<AppHeader title={view.title} onBack={() => router.back()} />');
    expect(screen.indexOf('<AppHeader')).toBeLessThan(screen.indexOf('<ScrollView'));
    expect(screen).toContain('<Text variant="subheading" accessibilityRole="header">');
    expect(screen).toContain('<RefreshRow onRefresh={onRefresh} refreshing={refreshing} />');
    expect(screen).not.toMatch(/updatedAt/);
    expect(screen).toContain('refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}');
    expect(screen).toContain("maxWidth: spacingTokens['content-max-width']");
  });

  it('the summary is gated by showSummary (never "0 of N") and the offline banner by isConnected with the new key', () => {
    expect(screen).toContain('{layout.showSummary && view.summary ? (');
    expect(shelf).toContain('showSummary: (rows ?? []).some((row) => row.earned)');
    expect(screen).toContain("view.face === 'tiles' && !isConnected ? <Banner tone=\"warning\" message={t('engage.badges.offline.banner')} />");
  });

  it('the hero and the grid come from shelfLayout, the columns from the font scale, and the hero is never repeated', () => {
    expect(screen).toContain('const columns = shelfColumns(fontScale);');
    expect(screen).toContain('shelfLayout(view.tiles, rows, columns)');
    expect(screen).toContain('layout.gridRows.map((row) =>');
    expect(screen).toContain('{row.length < columns ? <View style={styles.cell} /> : null}');
    expect(screen).not.toContain('view.tiles.map');
  });

  it('a failed first load is the shared ErrorFace in an alert wrapper whose retry is refresh', () => {
    expect(screen).toMatch(/<View accessibilityRole="alert" accessibilityLiveRegion="polite">\s*<ErrorFace title=\{t\('engage\.badges\.errorTitle'\)\} body=\{t\('engage\.badges\.errorBody'\)\} onRetry=\{onRefresh\} retrying=\{refreshing\} \/>/);
    expect(screen).toContain('const onRefresh = useCallback(() => void refresh(), [refresh]);');
    expect(screen).not.toContain('view.errorMessage');
  });

  it('loading is one SkeletonGroup of the hero block (160) and four tile blocks', () => {
    expect(tile.match(/<SkeletonGroup/g)).toHaveLength(1);
    expect(tile).toContain('<Skeleton shape="block" height={HERO_MIN_HEIGHT} />');
    expect(tile).toContain('<Skeleton shape="block" height={GRID_SKELETON_HEIGHT} />');
    expect(tile).toContain('const ONE_COLUMN = [[0], [1], [2], [3]] as const;');
    expect(screen).toContain("view.face === 'loading' ? <BadgeShelfSkeleton columns={columns} />");
  });

  it('the hero is at least 160 high with a 72 pt glyph box and a headline name; the grid tile has a 48 pt box, body-strong and body-small', () => {
    expect(tile).toContain('const HERO_MIN_HEIGHT = 160;');
    expect(tile).toContain("hero: { box: 72, radius: 16, size: 'xl' as const }");
    expect(tile).toContain("grid: { box: 48, radius: 10, size: 'md' as const }");
    expect(tile).toContain("variant={hero ? 'headline' : 'body-strong'}");
    expect(tile).toContain("variant={hero ? 'body' : 'body-small'}");
    expect(tile).toContain('minHeight={hero ? HERO_MIN_HEIGHT : undefined}');
  });

  it('the earned dot is 20 pt at the end-top corner by top and end, a check on accent.onAccent; a locked glyph is an outline with no fill and text-secondary', () => {
    expect(tile).toContain('const DOT = 20;');
    expect(tile).toMatch(/dot: \{ position: 'absolute', top: spacingTokens\['2'\], end: spacingTokens\['2'\], width: DOT, height: DOT/);
    expect(tile).toContain('<Icon name="check" size="xs" tint={accent.onAccent} />');
    expect(tile).toContain('backgroundColor: accent.fill');
    expect(tile).toContain('<IconChip icon={glyph} tint="accent" size={large ? \'large\' : \'tile\'} />');
    expect(tile).toContain('borderColor: theme.colors.border');
    expect(tile).toContain('<Icon name={glyph} size={look.size} color="text-secondary" />');
    expect(tile).toContain("const quiet = tile.earned ? undefined : 'textSecondary';");
    expect(tile).not.toMatch(/padlock|lock-key|'lock'|backgroundColor: 'transparent'/);
  });

  it('each tile is one accessibility element with the unchanged label, and the glyph and the dot are hidden', () => {
    expect(tile).toContain('accessibilityLabel={tile.accessibilityLabel}');
    expect(tile.match(/accessibilityElementsHidden importantForAccessibility="no-hide-descendants"/g)).toHaveLength(2);
    expect(tile).toContain('export const BadgeTile = memo(BadgeTileBase);');
  });

  it('Tile is generic and prop-only: surface fill, lg radius, inset 16 inside the border, 2 pt accent or 1 pt border, a 44 floor, a button with the focus ring', () => {
    expect(base).toContain("const TILE_INSET = spacingTokens['4'];");
    expect(base).toContain('padding: TILE_INSET - borderWidth');
    expect(base).toContain('borderRadius: radiusTokens.lg');
    expect(base).toContain('const BORDER_REST = 1;');
    expect(base).toContain('const BORDER_EARNED = 2;');
    expect(base).toContain('borderColor: earned ? accent.fill : theme.colors.border');
    expect(base).toContain("const TOUCH_MIN = spacingTokens['touch-min'];");
    expect(base).toContain('backgroundColor: pressed ? theme.colors.surfaceRaised : theme.colors.surface');
    expect(base).toContain("accessibilityRole={accessibilityRole ?? 'button'}");
    expect(base).toContain('<FocusRing visible={focus.focused} radius={radiusTokens.lg} />');
    expect(base).not.toMatch(/@\/lib\/badges|@\/hooks\/use-badges|useTranslation|selected/);
    expect(base).toContain('export const Tile = memo(TileBase);');
  });

  it('the detail sheet is the shared BottomSheet titled with the name, returns focus to the tile, keeps the share anchor and Retry, Share only for view.showShare, one secondary Close', () => {
    expect(sheet).toContain('<BottomSheet visible={visible} onClose={onClose} title={view.name} returnFocusRef={returnFocusRef}>');
    expect(sheet).toContain('<BadgeGlyph glyph={view.glyph} earned={view.earned} large />');
    expect(sheet).toContain('<Text variant="body" themeColor="textSecondary">');
    expect(sheet).toContain('<Text variant="body-small" themeColor="textSecondary" accessibilityRole="alert">');
    expect(sheet).toContain('<View ref={shareButtonRef} collapsable={false}>');
    expect(sheet).toContain('{view.showShare ? (');
    expect(sheet).toContain('<Button label={retryLabel} variant="secondary" onPress={onShare} disabled={sharing} />');
    expect(sheet).toContain('<Button label={view.closeLabel} variant="secondary" onPress={onClose} />');
    expect(screen).toContain('returnFocusRef.current = tileNodes.current[code] ?? null;');
    expect(screen).toContain('returnFocusRef={returnFocusRef}');
  });

  it('the sheet keeps the last opened badge in state apart from a sheetOpen flag, so its content stays through the exit', () => {
    expect(screen).toContain('const [openCode, setOpenCode] = useState<BadgeCode | null>(null);');
    expect(screen).toContain('const [sheetOpen, setSheetOpen] = useState(false);');
    expect(screen).toContain('const close = useCallback(() => setSheetOpen(false), []);');
    expect(screen).toContain('visible={sheetOpen}');
  });

  it('the pure rule imports no react and no date work, and breaks a tie to the later code', () => {
    expect(shelf).not.toMatch(/from 'react|from 'expo|@\/services|@\/hooks|new Date|Date\./);
    expect(shelf).toContain('return BADGE_CODES.indexOf(row.code) > BADGE_CODES.indexOf(best.code);');
    expect(shelf).toContain('return fontScale > FONT_SCALE_STACK ? 1 : 2;');
  });

  it('the new strings are in both catalogues', () => {
    type Badges = { errorTitle: string; errorBody: string; offline: { banner: string } };
    const en = JSON.parse(source('locales/en.json')) as { engage: { badges: Badges } };
    const fr = JSON.parse(source('locales/fr.json')) as { engage: { badges: Badges } };
    expect(en.engage.badges.errorTitle).toBe("Couldn't load your badges");
    expect(en.engage.badges.errorBody).toBe('Check your connection, then try again.');
    expect(en.engage.badges.offline.banner).toBe("You're offline. Showing the badges saved on your phone.");
    expect(fr.engage.badges.errorTitle).toBeTruthy();
    expect(fr.engage.badges.errorBody).toBeTruthy();
    expect(fr.engage.badges.offline.banner).toBeTruthy();
  });
});

describe('the milestone celebration keeps its structure (Story 35.10)', () => {
  const screen = stripComments(source('app/celebration/[milestoneId].tsx'));
  const mini = stripComments(source('components/CelebrationMiniMonth.tsx'));
  const backdrop = stripComments(source('components/CelebrationBackdrop.tsx'));
  const slot = stripComments(source('components/celebrationBackdropImage.ts'));
  const layout = stripComments(source('lib/celebrationLayout.ts'));
  const numeral = stripComments(source('components/CountUpNumeral.tsx'));

  it('no file uses a legacy part: no ThemedText or ThemedView, no Card, no Pressable text link, no MaterialIcons, no rgba or hex, no emoji mascot text', () => {
    for (const code of [screen, mini, backdrop, slot, layout]) {
      expect(code).not.toMatch(/ThemedText|ThemedView|components\/ui\/Card|constants\/theme|MaterialIcons|<Pressable|rgba|ActivityIndicator/);
    }
    expect(screen).not.toContain('view.mascot');
  });

  it('the first frame is `background` only: one View with the background colour, never a spinner', () => {
    expect(screen).toContain('if (!visible || !view) return <View style={[styles.container, { backgroundColor: colors.background }]} />;');
    expect(screen).not.toMatch(/ActivityIndicator|Skeleton/);
  });

  it('the order: backdrop, mascot slot, logo, gym name, numeral, unit, headline, sub, mini month, share status, Share, Keep going, See your badges', () => {
    const order = [
      '<CelebrationBackdrop source={celebrationBackdropImage} />',
      'styles.mascotSlot',
      '<GymLogo uri={branding?.logoUrl} size={logoSize} />',
      'view.gymName',
      '<CountUpNumeral',
      '{view.unit}',
      '{view.headline}',
      '{view.sub}',
      '<CelebrationMiniMonth',
      '{t(messageKey)}',
      'view.shareLabel',
      'view.continueLabel',
      'view.badgesLabel',
    ];
    const body = screen.slice(screen.indexOf('return (\n    <View style={[styles.container'));
    const at = order.map((piece) => body.indexOf(piece));
    expect(at.every((index) => index > 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
  });

  it('full-bleed with no card: the root is the background colour, the column is the shared 480 and every gap is a spacing token', () => {
    expect(screen).toContain('<View style={[styles.container, { backgroundColor: colors.background }]}>');
    expect(screen).toContain("maxWidth: spacingTokens['content-max-width']");
    expect(screen).toContain("paddingHorizontal: spacingTokens['screen-margin']");
    expect(screen).not.toMatch(/\bgap: \d|\bpadding\w*: \d{2}|borderRadius/);
  });

  it('the type: gym name subheading, unit label, headline title in a header-role View with the headline ref, sub body, all centred', () => {
    expect(screen).toContain('<Text variant="subheading" themeColor="textSecondary" style={styles.centered}>');
    expect(screen).toContain('<Text variant="label" themeColor="textSecondary" style={styles.centered}>');
    expect(screen).toContain('<View ref={headlineRef} accessible accessibilityRole="header" accessibilityLabel={view.headline}>');
    expect(screen).toContain('<Text variant="title" style={styles.centered}>');
    expect(screen).toContain('<Text variant="body" themeColor="textSecondary" style={styles.centered}>');
    expect(screen).toContain("textAlign: 'center'");
    expect(screen).toContain('focusElement(headlineRef)');
    expect(screen).toContain('AccessibilityInfo.announceForAccessibility(view.a11y)');
  });

  it('the numeral is one CountUpNumeral in celebration-numeral with the server\'s number and a static final-value label, and the route holds no numeral state or second count-up', () => {
    expect(screen).toContain('<CountUpNumeral value={view.milestone} label={view.numeral} variant="celebration-numeral" align="center" />');
    expect(screen).not.toMatch(/numeralAt|setNumeral|\[numeral,|progress\.|useCountUp|AnimatedCountInput|addListener/);
    expect(screen.match(/new Animated\.Value/g)).toHaveLength(2);
    expect(numeral).toContain("align?: 'start' | 'center';");
    expect(numeral).toContain("align = 'start'");
    expect(numeral).toContain("align === 'center' ? CENTERED : null");
    expect(numeral).toContain('typographyBehaviour(variant)');
  });

  it('the motion is the frozen plan: the fade and scale on the native driver, the Success haptic once, no JavaScript driver', () => {
    expect(screen).toContain('motionPlan(reduceMotion)');
    expect(screen).toContain('useNativeDriver: true');
    expect(screen).not.toContain('useNativeDriver: false');
    expect(screen).toContain('if (plan.haptic) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)');
    expect(screen.match(/notificationAsync\(/g)).toHaveLength(1);
    expect(screen).toContain('const motionKnown = motionRead !== null;');
  });

  it('the logo is the shared GymLogo sized by the pure rule (cap 120), the mini month wanted by miniMonthWanted over showMiniCalendar', () => {
    expect(screen).toContain('const logoSize = celebrationLogoSize(celebrationContentWidth(width));');
    expect(screen).toContain('const miniWanted = miniMonthWanted(month, height, fontScale);');
    expect(screen).not.toContain('showMiniCalendar');
    expect(layout).toContain('export const LOGO_MAX_SIZE = 120;');
    expect(layout).toContain('month !== null && showMiniCalendar(windowHeight, fontScale)');
    expect(layout).toContain("from '@/lib/celebrationView'");
  });

  it('the mascot slot is a zero-height View, hidden from assistive tech, with no text in it', () => {
    expect(screen).toContain('<View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.mascotSlot} />');
    expect(screen).toMatch(/mascotSlot: \{\s*height: 0,\s*\}/);
  });

  it('the buttons: Share primary in its anchor View, Keep going by the frozen variant rule, See your badges a tertiary link; each closes as before', () => {
    expect(screen).toContain('<View ref={shareButtonRef} collapsable={false}>');
    // Harmonise: the one primary is the Ladder pill (Share, or Keep going when there is no Share, by the frozen variant rule); Keep going beside Share is a tertiary text action.
    expect(screen).toContain('<PillButton label={view.shareLabel} onPress={() => void share.share()} loading={share.status === \'sharing\'} />');
    expect(screen).toContain("buttons.continueVariant === 'primary'");
    expect(screen).toContain("<PillButton label={view.continueLabel} onPress={() => close('continue')} />");
    expect(screen).toContain("<Button label={view.continueLabel} variant=\"tertiary\" onPress={() => close('continue')} />");
    expect(screen).toContain(`<Button label={view.badgesLabel} variant="tertiary" accessibilityRole="link" onPress={() => close('badges')} />`);
    expect(screen).toContain('celebrationButtons(share.canShare)');
    expect(screen).toContain("BackHandler.addEventListener('hardwareBackPress'");
  });

  it('the backdrop slot is filled with the bundled sprint photo (no new file); with no image it would draw nothing; with one it is the image under the celebration scrim, hidden and untouchable', () => {
    // Ladder look (2026-12-06): the slot reuses a photo already in `PHOTOS`; nothing is required or imported from a file here.
    expect(slot).toContain('export const celebrationBackdropImage: ImageSource | number | null = PHOTOS.sprint;');
    expect(slot).toContain("import { PHOTOS } from '@/components/ladder/photos';");
    expect(slot).not.toMatch(/require\(|import .* from '.*\.(png|jpg|jpeg|webp)'/);
    expect(backdrop).toContain('backdropLayers(source !== null)');
    expect(backdrop).toContain('if (!layers.image || source === null) return null;');
    expect(backdrop).toContain('theme.colors.celebrationScrim');
    expect(backdrop).toContain('pointerEvents="none"');
    expect(backdrop).toContain('accessibilityElementsHidden importantForAccessibility="no-hide-descendants"');
    expect(backdrop).toContain('StyleSheet.absoluteFill');
    expect(layout).toContain('hasImage ? { image: true, scrim: true } : { image: false, scrim: false }');
  });

  it('the mini month takes its colours as a prop, the screen passes accent-fill and border, cells are 28 pt with no numerals and no tap target', () => {
    expect(mini).toContain('export interface MiniMonthColors');
    expect(mini).toContain('colors: MiniMonthColors');
    expect(mini).toContain('const { lit, empty } = colors;');
    expect(mini).toContain('width: MINI_CELL_SIZE');
    expect(mini).toContain('accessibilityElementsHidden importantForAccessibility="no-hide-descendants"');
    expect(mini).not.toMatch(/Pressable|onPress|<Text|Text\b.*from/);
    expect(screen).toContain('colors={{ lit: accent.fill, empty: colors.border }}');
  });

  it('the new strings: none (every word is an existing key)', () => {
    expect(literalSentences(source('app/celebration/[milestoneId].tsx'))).toEqual([]);
  });
});

describe('the share image is fixed dark (Story 35.11)', () => {
  const composition = stripComments(source('components/ShareImageComposition.tsx'));
  const mini = stripComments(source('components/CelebrationMiniMonth.tsx'));
  const style = stripComments(source('lib/shareImageStyle.ts'));
  const builder = stripComments(source('lib/shareImage.ts'));
  const host = stripComments(source('components/ShareImageHost.tsx'));

  /** Every way a file reads the active theme: the hooks, their files, the themed legacy and shared components that read them, and the provider. */
  const THEME_FOLLOWING = /useTheme|useScheme|useAccent\b|useGymAccentColor|useHighContrast|useColorScheme|use-theme|theme-context|use-color-scheme|ThemedText|ThemedView|IconChip|constants\/theme|components\/ui\/Text|components\/ui\/GymLogo/;

  it('the composition reads no theme-following hook, no themed component and no legacy theme file', () => {
    expect(composition).not.toMatch(THEME_FOLLOWING);
  });

  it('the share path of the mini month reads no theme-following hook either: its colours are a required prop', () => {
    expect(mini).not.toMatch(THEME_FOLLOWING);
    expect(mini).not.toMatch(/use-gym-accent-color/);
    expect(mini).toContain('colors: MiniMonthColors');
    expect(mini).not.toContain('colors?:');
  });

  it('the one context read is the gym colour (not a theme), and every colour is the dark set from shareColors', () => {
    expect(composition).toContain("import { useGymBranding } from '@/hooks/use-gym-accent-color';");
    expect(composition.match(/use[A-Z]\w*\(/g)?.filter((hook) => !['useCallback(', 'useEffect(', 'useMemo(', 'useRef(', 'useState(', 'useGymBranding('].includes(hook))).toEqual([]);
    expect(composition).toContain('const colors = shareColors(useGymBranding().hex);');
    expect(composition).toContain('colors={{ lit: colors.lit, empty: colors.border }}');
    expect(composition).toContain('tint={colors.onLit}');
    expect(composition).toContain('backgroundColor: composition.background');
    // No colour of its own: every `color` is read from the dark set.
    expect([...composition.matchAll(/\b(?:color|backgroundColor|borderColor): ([^,}\]]+)/g)].map((m) => m[1].trim())).toEqual(
      expect.arrayContaining(['colors.text', 'colors.textSecondary', 'colors.lit', 'colors.border', 'colors.logoBackground', 'composition.background']),
    );
    for (const [, value] of composition.matchAll(/\b(?:color|backgroundColor|borderColor): ([^,}\]]+)/g)) {
      expect(value.trim()).toMatch(/^(colors\.\w+|composition\.background)$/);
    }
  });

  it('the dark set is the token set\'s dark values: resolveColors dark with high contrast off, resolveAccent dark, never light and never a hook', () => {
    expect(style).toContain("resolveColors('dark', false)");
    expect(style).toContain("resolveAccent(key === '' ? null : key, 'dark')");
    expect(style).not.toMatch(/'light'|-light|useTheme|useScheme|useAccent|useHighContrast|from 'react'/);
    expect(style).toContain('export const SHARE_LOGO_MAX_SIZE = 120;');
    expect(style).toContain('export const SHARE_LOGO_MIN_SIZE = 48;');
    expect(style).toContain('Math.max(SHARE_LOGO_MIN_SIZE, Math.min(SHARE_LOGO_MAX_SIZE, Math.floor(room)))');
    expect(builder).toContain("export const SHARE_BACKGROUND = colorTokens['background-dark'];");
    expect(builder).toContain('width: SHARE_POINT_WIDTH, height: SHARE_POINT_HEIGHT, background: SHARE_BACKGROUND');
  });

  it('every text ignores the device font scale and is drawn from the scale with Bold Text off; the numeral is celebration-numeral on one line', () => {
    const texts = composition.match(/<Text\b/g) ?? [];
    // Five from the nodes and, from the fix pass of 2026-12-15, the GymOS word in the footer.
    expect(texts).toHaveLength(6);
    expect(composition.match(/allowFontScaling=\{false\}/g)).toHaveLength(texts.length);
    expect(composition).toContain("'celebration-numeral': resolveTypography('celebration-numeral')");
    expect(composition).not.toMatch(/useBoldText|resolveTypography\([^)]*,/);
    expect(composition).toMatch(/<Text key=\{index\} allowFontScaling=\{false\} numberOfLines=\{1\} style=\{\[TEXT\['celebration-numeral'\]/);
    expect(composition).toContain("textAlign: 'center'");
  });

  it('the logo keeps the settle protocol and is sized by the pure rule on surface-raised-dark with radius sm, unclipped', () => {
    expect(composition).toContain('const dropped = currentLogo !== null && failedUri === currentLogo;');
    expect(composition).toContain('onLoad={onLogo.loaded} onError={onLogo.failed}');
    expect(composition).toContain('setFailedUri(currentLogo);');
    expect(composition).toContain('if (!hasLogo) settle();');
    expect(composition).toContain('const logoSize = useMemo(() => shareLogoSize(composition), [composition]);');
    expect(composition).toContain('resizeMode="contain"');
    expect(composition).toContain('borderRadius: SHARE_LOGO_RADIUS, backgroundColor: colors.logoBackground');
  });

  it('the badge glyph is a 72 pt box on the lit colour with the border hairline and a tinted Icon', () => {
    expect(composition).toContain('<Icon name={node.icon} size="xl" tint={colors.onLit} />');
    expect(composition).toContain('{ backgroundColor: colors.lit, borderColor: colors.border }');
    expect(style).toContain('export const SHARE_GLYPH_BOX = 72;');
  });

  it('the image carries the GymOS mark once (the owner\'s rule of 2026-12-15, reversing this story\'s "no mark"), and no member name, phone, email or payment data, and no literal sentence', () => {
    // The mark: the bundled app icon and the brand word from the style file, both once, in a footer under the content.
    expect(composition.match(/require\('\.\.\/\.\.\/assets\/images\/icon\.png'\)/g)).toHaveLength(1);
    expect(composition.match(/\{SHARE_BRAND_NAME\}/g)).toHaveLength(1);
    expect(style).toContain("export const SHARE_BRAND_NAME = 'GymOS';");
    expect(composition).toContain('<View style={styles.footer}>');
    // Nothing else of the brand or the member: no wordmark or watermark file, no member data.
    expect(composition).not.toMatch(/wordmark|watermark|memberName|displayName|\bphone\b|\bemail\b|payment|\bamount\b|\bprice\b/i);
    expect(literalSentences(source('components/ShareImageComposition.tsx'))).toEqual([]);
    expect(literalSentences(source('lib/shareImageStyle.ts'))).toEqual([]);
  });

  it('the host still wraps the composition in the dark scope (a second line of defence, not the one the image depends on)', () => {
    expect(host).toContain('<ThemeScope scheme="dark" ignoreHighContrast>');
  });

  it('the new strings: none (every word is an existing key)', () => {
    expect(literalSentences(source('components/ShareImageComposition.tsx'))).toEqual([]);
  });
});

describe('the Epic 35 code review fixes', () => {
  const panel = stripComments(source('components/CalendarPanel.tsx'));
  const available = stripComments(source('components/ClassesAvailableList.tsx'));
  const bookings = stripComments(source('components/ClassesBookingsList.tsx'));
  const listRow = stripComments(source('components/ui/ListRow.tsx'));
  const leaderboard = stripComments(source('app/leaderboard.tsx'));
  const lbRow = stripComments(source('components/LeaderboardRow.tsx'));
  const lbNotice = stripComments(source('components/LeaderboardNotice.tsx'));
  // Story 36.1 retarget: the notice and its `inset={false}` host are `components/profile/ProfileNoticeModal.tsx` since the Profile split.
  const profile = stripComments(source('components/profile/ProfileNoticeModal.tsx'));
  const strip = stripComments(source('components/DayStrip.tsx'));
  const hero = stripComments(source('components/StreakHero.tsx'));
  const en = JSON.parse(source('locales/en.json')) as { classes: { available: Record<string, string>; strip: Record<string, string> } };
  const fr = JSON.parse(source('locales/fr.json')) as { classes: { available: Record<string, string>; strip: Record<string, string> } };

  it('1. the calendar month bar and banner are outside every SkeletonGroup, at a fixed place in the panel', () => {
    const spans = [...panel.matchAll(/<SkeletonGroup[^>]*>[\s\S]*?<\/SkeletonGroup>/g)].map((m) => m[0]);
    expect(spans).toHaveLength(2);
    for (const span of spans) expect(span).not.toMatch(/<MonthBar|<Banner|<AtRiskHint/);
    expect(panel).not.toContain('{top}');
    expect(panel).not.toMatch(/loading \? <SkeletonGroup/);
    const order = ['{hero}', '<MonthBar', '{sentence}', '<Banner tone="warning"', '{slot}'].map((piece) => panel.indexOf(piece));
    expect(order.every((index) => index > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    // The two handlers are stable, so the memoised bar is not re-rendered by the panel alone.
    expect(panel).toContain('onPrev={onPrev}');
    expect(panel).toContain('onNext={onNext}');
  });

  it('2. an expanded class reads its description: the body label has an expanded form with both catalogues and the description', () => {
    expect(available).toContain("t('classes.available.rowLabelExpanded', { name: item.className, time, meta, description: item.description })");
    expect(available).toContain("t('classes.available.rowLabel', { name: item.className, time, meta })");
    for (const catalogue of [en, fr]) {
      expect(catalogue.classes.available.rowLabelExpanded).toContain('{{description}}');
      expect(catalogue.classes.available.rowLabelExpanded).toContain(catalogue.classes.available.rowLabel);
    }
  });

  it('3. the leaderboard tabs are mounted on every board face: no conditional around the control, the skeleton replaces only the rows', () => {
    expect(leaderboard).not.toMatch(/\?\s*\(?\s*<BoardSkeleton/);
    expect(leaderboard).toContain('<SegmentedControl options={view.tabs} value={tab} onChange={selectTab} />');
    expect(leaderboard).toContain("{view.face === 'loading' ? <RowsSkeleton /> : null}");
  });

  it('4. both Classes lists stack the trailing control above 130% through the pure rule, and ListRow does the stacking', () => {
    for (const code of [available, bookings]) {
      expect(code).toContain("import { classRowStacks } from '@/lib/largeFontLayout';");
      expect(code).toContain('classRowStacks(useWindowDimensions().fontScale)');
      expect(code).toContain('stackTrailing={stacked}');
    }
    expect(listRow).toContain('stackTrailing?: boolean;');
    expect(listRow).toContain('stackTrailing = false,');
    expect(listRow).toMatch(/stacked: \{ flexDirection: 'column', alignItems: 'stretch' \}/);
    expect(listRow).toMatch(/stackTrailing: \{ alignSelf: 'flex-start' \}/);
  });

  it('5. the rows are memoised components with primitive props and stable handlers, the list gets a stable renderItem and no inline closure', () => {
    expect(available).toMatch(/const AvailableRowView = memo\(/);
    expect(bookings).toMatch(/const BookingRowView = memo\(/);
    for (const code of [available, bookings]) {
      expect(code).toMatch(/const renderItem = useCallback\(/);
      expect(code).toMatch(/const renderSectionHeader = useCallback\(/);
      expect(code).toContain('renderItem={renderItem}');
      expect(code).toContain('renderSectionHeader={renderSectionHeader}');
      expect(code).not.toMatch(/renderItem=\{\(/);
      expect(code).not.toContain('renderRow');
      expect(code).toContain('NO_SECTIONS');
      expect(code).not.toMatch(/sections=\{[^}]*: \[\]\}/);
    }
    expect(available).toContain('const handlers = useRef({ onToggleExpanded, onBook });');
    expect(available).toMatch(/const toggleExpanded = useCallback\(\(sessionId: string\) => handlers\.current\.onToggleExpanded\(sessionId\), \[\]\);/);
    // Everything else the SectionList receives is memoised, so a day change (setPickedKey) re-renders only the strip.
    for (const name of ['refreshControl', 'contentContainerStyle', 'footer', 'stateBlock']) expect(available).toMatch(new RegExp(`const ${name} = useMemo\\(`));
    expect(available).toContain('refreshControl={refreshControl}');
    expect(available).toContain('ListFooterComponent={footer}');
    // A row's props are its own values: no element, object or closure is built per row in the list's renderItem.
    const renderItem = available.slice(available.indexOf('const renderItem = useCallback('), available.indexOf('const renderSectionHeader'));
    expect(renderItem).not.toMatch(/trailing=|bodyPress=|onPress=/);
  });

  it('6. the leaderboard row moves its visits text under the label above 130% (one of the two places, never both) through the pure rule', () => {
    expect(lbRow).toContain('leaderboardVisitsBelow(useWindowDimensions().fontScale)');
    expect(lbRow.match(/\{row\.visitsText\}/g)).toHaveLength(2);
    expect(lbRow).toContain('{visitsBelow ? <Text variant="body">{row.visitsText}</Text> : null}');
    expect(lbRow).toContain('{visitsBelow ? null : <Text variant="body">{row.visitsText}</Text>}');
    expect(lbRow).toContain('accessibilityLabel={row.accessibilityLabel}');
  });

  it('7. the notice insets itself by default and the Profile host turns it off, so the modal is inset once', () => {
    expect(lbNotice).toContain('inset = true');
    expect(lbNotice).toMatch(/inset: \{\s*paddingHorizontal: spacingTokens\['screen-margin'\],/);
    expect(lbNotice).not.toMatch(/root: \{[^}]*paddingHorizontal/);
    expect(profile).toMatch(/<LeaderboardNotice\s+inset=\{false\}/);
    expect(leaderboard).toContain('<LeaderboardNotice view={view.notice}');
    expect(leaderboard).not.toContain('inset={false}');
  });

  it('8. the day strip names itself with a real header element and says "selected" once (the state), in both catalogues', () => {
    expect(strip).not.toMatch(/<View style=\{styles\.strip\} accessibilityLabel/);
    expect(strip).toMatch(/<Text variant="body-small" accessibilityRole="header" style=\{styles\.groupName\}>\s*\{t\('classes\.strip\.label'\)\}/);
    expect(strip).toContain('accessibilityState={{ selected: cell.isSelected }}');
    expect(strip).not.toMatch(/cellSelected|cellTodaySelected/);
    for (const catalogue of [en, fr]) {
      expect(Object.keys(catalogue.classes.strip).sort()).toEqual(['cell', 'cellToday', 'label']);
      for (const key of ['cell', 'cellToday']) expect(catalogue.classes.strip[key]).not.toMatch(/select/i);
    }
  });

  it('9. the week bars are drawn once, in one parent, whichever branch the photo shows', () => {
    expect(hero.match(/view\.ring\.segments\.map\(/g)).toHaveLength(1);
    expect(hero.indexOf('view.ring.segments.map(')).toBeGreaterThan(hero.indexOf('<PhotoCard'));
  });
});
