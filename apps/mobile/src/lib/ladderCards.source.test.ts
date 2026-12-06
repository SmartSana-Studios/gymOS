import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';


// Ladder card bodies (2026-12-06): Classes, Plan details, Payment receipt, History and Notifications open on a hero and keep their grouped content in the Profile menu's card.
// The mobile Vitest has no renderer, so the structure is pinned on the source, the way the Epic 35 and 36 screens are.

const strip = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const hexLiterals = (code: string) => [...strip(code).matchAll(/#[0-9A-Fa-f]{3,8}\b|\brgba?\(/g)].map((m) => m[0]);
const physicalSides = (code: string) =>
  [...strip(code).matchAll(/\b(?:margin|padding|border)(?:Left|Right)\w*\b|\b(?:left|right)\s*:|['"`](?:left|right)['"`]/g)].map((m) => m[0]);
const propOnlyViolations = (code: string) => (/from\s+['"](@\/services\/[^'"]*|@\/lib\/supabase|expo-router[^'"]*)['"]|\bfetch\s*\(|\bsupabase\b|\bAlert\b/.test(strip(code)) ? ['not prop-only'] : []);

function source(path: string): string {
  return readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');
}

describe('the compact pill (Classes Book and Cancel)', () => {
  const pill = source('components/ladder/PillButton.tsx');

  it('is 36 high on screen with a 48 touch target, and never narrower than the target', () => {
    expect(pill).toContain('export const COMPACT_PILL = { height: 36, touch: 48, minWidth: 64 } as const;');
    // The hit area reaches 48 from the 36 through the shared rule (`hitSlopFor`: 6 above and 6 below, nothing at the sides, because the pill is at least 64 wide).
    expect(pill).toContain("import { hitSlopFor } from '@/lib/a11y';");
    expect(pill).toContain("const COMPACT_SLOP = hitSlopFor(COMPACT_PILL.minWidth, COMPACT_PILL.height, 'android');");
    expect(pill).toContain('hitSlop={compact ? COMPACT_SLOP : undefined}');
  });

  it('is an uppercase pill: the gym colour filled, or with `destructive` outlined in the danger colour; it has no caret', () => {
    expect(pill).toContain("size?: 'full' | 'compact';");
    expect(pill).toContain('const outlined = compact && destructive;');
    expect(pill).toContain('colors.status.danger.text');
    expect(pill).toContain('textTransform');
    expect(pill).toContain('{compact ? null : <Icon name="caret-right"');
    expect(pill).toContain('radiusTokens.pill');
  });

  it('says the visible word unless a screen gives its own, so the spoken label always contains what is drawn', () => {
    expect(pill).toContain('accessibilityLabel={accessibilityLabel ?? label}');
    // Neither Classes list passes its own spoken label for Book or Cancel: the visible word is the spoken one.
    for (const file of ['components/ClassesAvailableList.tsx', 'components/ClassesBookingsList.tsx']) {
      const element = source(file).match(/<PillButton[^>]*>/)?.[0] ?? '';
      expect(element, file).not.toContain('accessibilityLabel');
      expect(element, file).toContain('size="compact"');
    }
  });

  it('keeps the full-width callers unchanged: size defaults to full, with the same minimum height and no new prop required', () => {
    expect(pill).toContain("size = 'full',");
    expect(pill).toContain("minHeight: spacingTokens['control-height']");
    expect(hexLiterals(pill)).toEqual([]);
    expect(physicalSides(pill)).toEqual([]);
  });
});

describe('the card a group of rows sits in', () => {
  const card = source('components/ui/GroupCard.tsx');
  const row = source('components/ui/ListRow.tsx');

  it('GroupCard is the Profile menu\'s card: flat, on the 20 margin, no padding of its own, clipped', () => {
    expect(card).toContain("marginHorizontal: spacingTokens['screen-margin'], padding: 0, overflow: 'hidden'");
    expect(card).toContain('<Card style={[styles.card, style]}>');
    expect(source('components/profile/ProfileMenu.tsx')).toContain("marginHorizontal: spacingTokens['screen-margin'], padding: 0, overflow: 'hidden'");
  });

  it('a ListRow in a card takes the card\'s 16 at both ends, draws no ground and presses to surface-raised, so nothing is inset twice', () => {
    expect(row).toContain('inCard?: boolean;');
    expect(row).toContain("const CARD_INSET = spacingTokens['4'];");
    // The pressed fill of an expandable row's text button follows the card too (surface on a surface card would not show).
    expect(row).toContain('bodyPressed: [styles.text, { backgroundColor: inCard ? spec.cardPressedBackground : spec.pressedBackground }] as const,');
    expect(row).toContain("paddingStart: inCard ? CARD_INSET : spec.insetStart, backgroundColor: inCard ? 'transparent' : spec.background");
    expect(row).toContain('paddingEnd: inCard ? CARD_INSET : spec.insetEnd');
    expect(row).toContain('inCard ? spec.cardPressedBackground : spec.pressedBackground');
    // The hairline is the row content's bottom border: it starts at the content edge and ends at the card's right edge.
    expect(row).toContain('borderBottomColor: spec.divider');
    expect(source('lib/ui/structureSpec.ts')).toContain('cardPressedBackground: colors.surfaceRaised');
  });

  it('DetailRowList draws a card only when asked (the onboarding plan does not)', () => {
    expect(source('components/DetailRowList.tsx')).toContain('card = false');
    expect(source('app/onboarding/plan.tsx')).not.toContain('<DetailRowList rows={rows} card');
    expect(source('app/plan.tsx')).toContain('<DetailRowList rows={rows} card />');
    expect(source('app/history/payment/[id].tsx')).toContain('<DetailRowList rows={rows} card />');
  });
});

describe('each screen opens on its decided hero', () => {
  it('Plan details: the rack photo, status as the tag, name as the title, the price line as the subtitle, and nothing for an error or no subscription', () => {
    const summary = source('components/plan/PlanSummary.tsx');
    expect(summary).toContain('PHOTOS.rack');
    const screen = source('app/plan.tsx');
    expect(screen.indexOf('<PlanSummary')).toBeLessThan(screen.indexOf('<DetailRowList'));
    expect(screen).toContain("state === 'content' && plan ? (");
  });

  it('History: the dumbbell photo with the check-ins numeral, the last-payment line, and View Plan under it', () => {
    const hero = source('components/history/HistoryHero.tsx');
    expect(hero).toContain('PHOTOS.dumbbell');
    expect(hero).toContain('<CountUpNumeral value={hero.count} label={hero.spoken} variant="display-numeral" />');
    expect(hero).toContain('subtitle={hero.line ?? undefined}');
    const list = source('components/history/HistoryList.tsx');
    expect(list).toContain('ListHeaderComponent={<>{header}</>}');
    expect(list).toContain('<GroupCard>');
    expect(list).toContain('data: [section.data] as const');
  });

  it('Classes: the back photo; the next booked class, or the selected day and its count; one card per day', () => {
    const hero = source('components/ClassesHero.tsx');
    expect(hero).toContain('PHOTOS.back');
    for (const file of ['components/ClassesAvailableList.tsx', 'components/ClassesBookingsList.tsx']) {
      const list = source(file);
      expect(list, file).toContain('ListHeaderComponent={header}');
      expect(list, file).toContain('<GroupCard>');
      expect(list, file).toContain('data: [group.rows] as const');
      // The rows draw the card's own padding and no ground, so their text starts where History's does (the card's 16, not the screen margin).
      expect(list.match(/<ListRow[\s\S]*?\/>/)?.[0], file).toContain('inCard');
      expect(list, file).toContain('classesHeroFor({');
    }
    // A day is one list item (its whole card), so the visible-percent threshold must be the lowest: 50% could never be met by a card taller than twice the viewport.
    expect(source('components/ClassesAvailableList.tsx')).toContain('const VIEWABILITY = { itemVisiblePercentThreshold: 1 } as const;');
    // The compact pill keeps its label drawn (invisible) while busy, so the row does not jump, and may grow taller for a long label.
    const pill = source('components/ladder/PillButton.tsx');
    expect(pill).toContain('compact: { minHeight: COMPACT_PILL.height,');
    expect(pill).toContain('{loading && compact ? (');
    expect(pill).toContain('hidden: { opacity: 0 }');
    expect(source('app/(tabs)/classes/index.tsx').split('\n').length).toBeLessThanOrEqual(200);
  });

  it('Receipt and Notifications: a plain surface card with a big numeral and no photo', () => {
    const receipt = source('components/receipt/ReceiptSummary.tsx');
    const notifications = source('components/notifications/NotificationsHero.tsx');
    for (const code of [receipt, notifications]) {
      expect(code).toContain('<Card style={styles.');
      expect(code).not.toMatch(/PhotoCard|PHOTOS/);
    }
    expect(notifications).toContain('variant="display-numeral"');
    expect(receipt).toContain('<AmountText');
  });

  it('Notifications: a day is one GroupCard, and the unread dot sits inside the card padding (16), not in the 20 margin', () => {
    const styles = source('components/notifications/notificationsStyles.ts');
    expect(styles).toContain("rowOuter: { paddingStart: spacingTokens['4'] }");
    expect(styles).toContain("paddingEnd: spacingTokens['4'],\n    borderBottomWidth");
    const row = source('components/notifications/NotificationRow.tsx');
    expect(row).toContain('<View style={styles.dotGutter}>');
    expect(row).toContain('onPress={press}');
    expect(source('components/notifications/NotificationsList.tsx')).toContain('<GroupCard>');
  });

  it('the new pieces are prop-only, hold no hex and no physical side', () => {
    for (const file of ['components/ClassesHero.tsx', 'components/history/HistoryHero.tsx', 'components/notifications/NotificationsHero.tsx', 'components/ui/GroupCard.tsx', 'lib/classesHero.ts']) {
      expect(propOnlyViolations(source(file)), file).toEqual([]);
      expect(hexLiterals(source(file)), file).toEqual([]);
      expect(physicalSides(source(file)), file).toEqual([]);
    }
  });
});
