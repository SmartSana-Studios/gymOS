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
