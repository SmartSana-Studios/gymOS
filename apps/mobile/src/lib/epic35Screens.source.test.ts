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

  it('the title is a headline with a header role', () => {
    expect(screen).toContain('<Text variant="headline" accessibilityRole="header">');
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

  it('there is no filled Book anywhere: Book is a secondary compact button and Cancel a destructive compact one', () => {
    expect(available).toMatch(/variant="secondary"\s+size="compact"/);
    expect(available).not.toContain('variant="primary"');
    expect(bookings).toMatch(/variant="destructive"\s+size="compact"/);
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
    expect(screen).toContain('<BackControl kind="back" onPress={() => router.back()} />');
    expect(screen).toContain('<Text variant="title" accessibilityRole="header"');
    expect(screen).toContain('<CalendarPanel view={view} refresh={refresh} shift={shift} selectDay={selectDay} showHero />');
    expect(screen).toContain('<RefreshControl');
    expect(screen).toContain('<RefreshRow onRefresh={() => void refresh()} refreshing={refreshing} />');
    expect(screen).not.toContain('updatedAt');
    expect(screen).toContain('<GymAccentColorProvider>');
    expect(screen).not.toContain('←');
  });

  it('the panel keeps its props, gains showHero off by default, and only the screen passes it', () => {
    expect(panel).toContain('showHero?: boolean;');
    expect(panel).toContain('hideAtRiskHint = false, showHero = false');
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

  it('the faces: one SkeletonGroup holds the hero block and the cell blocks, the error and unsaved faces are the ErrorFace with the existing refresh', () => {
    expect(panel).toContain('<SkeletonGroup style={styles.panel}>{top}</SkeletonGroup>');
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
    expect(panel).toContain('calendarCellSize(width)');
    expect(panel).not.toMatch(/SWIPE_DISTANCE/);
  });

  it('the legend is body-small in text-secondary, wraps, and shows the cell shapes', () => {
    expect(panel).toContain('<Text variant="body-small" themeColor="textSecondary" style={styles.legendText}>');
    expect(panel).toContain("flexWrap: 'wrap'");
    expect(panel).toContain('name="shield"');
  });

  it('the grid is plain: seven flex columns shared with the header, rows 3 apart, a hit slop from hitSlopFor, no card', () => {
    expect(grid).toContain('hitSlopFor(size, size, Platform.OS)');
    expect(grid).toContain('gap: CELL_GAP');
    expect(grid).toMatch(/column: \{\s*flex: 1/);
    expect(grid).toContain('maxFontSizeMultiplier={MAX_FONT_SCALE}');
    expect(grid).toContain('const MAX_FONT_SCALE = 1.3;');
    expect(grid).not.toMatch(/Card|CELL_SIZE/);
  });

  it('the cell: a fixed square, states by shape, the numeral in body-small-strong capped at 130%, no opacity dim and no legacy colour', () => {
    expect(cell).toContain('{ width: size, height: size }');
    expect(cell).toContain('<Text variant="body-small-strong" maxFontSizeMultiplier={MAX_FONT_SCALE}');
    expect(cell).toContain('const MAX_FONT_SCALE = 1.3;');
    expect(cell).toContain('hitSlop={hitSlop}');
    expect(cell).toContain('useAtRiskPulse()');
    expect(cell).toContain('theme.colors.status.warning.fill');
    expect(cell).toContain("borderStyle: 'dashed'");
    expect(cell).toContain('theme.colors.borderStrong');
    expect(cell).toContain('theme.colors.textTertiary');
    expect(cell).toContain('const RING_GAP = 3;');
    expect(cell).toContain('const OUTLINE = 2;');
    expect(cell).not.toMatch(/opacity: 0\.|faded &&|CELL_SIZE|useGymAccentColor|getContrastTextColor|text-secondary|themeColor="text"/);
  });

  it('every corner mark and the hours text is gated on cornerMarksVisible, and the at-risk hours are the caption', () => {
    expect(cell).toContain('const marks = cornerMarksVisible(size);');
    expect(cell).toContain('const boxes = marks ? cornerMarkBoxes(size) : null;');
    expect((cell.match(/\{boxes && /g) ?? []).length).toBe(5);
    expect(cell).toContain('<Text\n          variant="caption"');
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
