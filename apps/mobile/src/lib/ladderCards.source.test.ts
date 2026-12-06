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

// Ladder card bodies, second batch (2026-12-06): Workout plan, Progress, Entries, Leaderboard, Celebration and the two gates.
describe('batch 2: each screen opens on its decided hero', () => {
  it('Workout plan: the headphones photo card with the done-of-total numeral and a compact Mark all pill; the exercises are one GroupCard of rows with a round check control', () => {
    const hero = source('components/workout/WorkoutHero.tsx');
    expect(hero).toContain('PHOTOS.headphones');
    expect(hero).toContain('{hero.numeral}');
    expect(hero).toContain('<PillButton size="compact"');
    const screen = source('app/workout-plan.tsx');
    expect(screen).toContain('<GroupCard>');
    expect(screen.indexOf('<WorkoutHero')).toBeLessThan(screen.indexOf('<GroupCard>'));
    const row = source('components/workout/WorkoutExerciseRow.tsx');
    expect(row).toContain('<Icon name="check"');
    expect(row).toContain('accessibilityLabel={buttonSpoken}');
    expect(row).not.toMatch(/buttonLabel|<Button\b/);
  });

  it('Progress: a plain surface numeral card with the weight and the change, a compact Log pill that keeps the ref, measurements in a GroupCard', () => {
    const block = source('components/progress/ProgressWeightBlock.tsx');
    expect(block).toContain('<Card style={styles.heroCard}>');
    expect(block).toContain('<PillButton ref={logRef} size="compact"');
    expect(block).not.toMatch(/PhotoCard|PHOTOS/);
    // Stacked (above 130% text) the label sits over the pill, so it must not keep the flex: 1 that shares a row.
    expect(block).toContain('style={stacked ? undefined : styles.weightLabel}');
    expect(source('components/progress/progressStyles.ts')).toContain('weightLabel: { flex: 1 }');
    expect(source('components/ladder/PillButton.tsx')).toContain('ref?: Ref<HostInstance>;');
    expect(source('components/progress/ProgressMeasurements.tsx')).toContain('<GroupCard>');
    expect(source('app/progress/index.tsx')).toContain('returnFocusRef={logButtonRef}');
  });

  it('Entries: a small surface numeral card as the list header, a month is one GroupCard, and Delete is a compact destructive pill that keeps its confirmation', () => {
    const hero = source('components/progress/ProgressEntriesHero.tsx');
    expect(hero).toContain('<Card style={styles.entriesHero}>');
    expect(hero).toContain('<CountUpNumeral value={hero.count}');
    const screen = source('app/progress/entries.tsx');
    expect(screen).toContain('<SectionList');
    expect(screen).toContain('entriesByMonth(sortedEntries, rows, i18n.language)');
    expect(screen).toContain("keyExtractor={(_, index) => String(index)}");
    expect(screen).toContain('<GroupCard>');
    expect(screen).toContain("Alert.alert(t('progress.entries.deleteConfirmTitle')");
    expect(source('components/progress/ProgressEntryListRow.tsx')).toContain('<PillButton size="compact" destructive');
  });

  it('Entries: the Delete pill keeps the row-level contract (disabled offline or while another delete runs, busy while deleting, a 48 touch target, the confirmation first)', () => {
    const row = source('components/progress/ProgressEntryListRow.tsx');
    expect(row).toContain("loading={state === 'deleting'} disabled={state === 'disabled'}");
    expect(row).toContain('accessibilityLabel={deleteLabel}');
    expect(row).toContain('const press = useCallback(() => onDelete(id), [onDelete, id]);');
    const screen = source('app/progress/entries.tsx');
    expect(screen).toContain('state={deleteStateOf({ isConnected, deletingId, rowId: item.id })}');
    expect(screen).toContain('if (!isConnected || deletingId) return;');
    // The tap opens the confirmation; only its destructive button deletes.
    expect(screen.indexOf("Alert.alert(t('progress.entries.deleteConfirmTitle')")).toBeLessThan(screen.indexOf('handleDeleteConfirmed', screen.indexOf("Alert.alert(t('progress.entries.deleteConfirmTitle')")));
    expect(screen).toContain("style: 'destructive'");
    const pill = source('components/ladder/PillButton.tsx');
    expect(pill).toContain('export const COMPACT_PILL = { height: 36, touch: 48, minWidth: 64 } as const;');
    expect(pill).toContain("hitSlopFor(COMPACT_PILL.minWidth, COMPACT_PILL.height, 'android')");
    expect(pill).toContain('accessibilityState={{ disabled: disabled || loading, busy: loading }}');
  });

  it('Leaderboard: the own rank is a surface numeral card (list face only), the board is one GroupCard with rows in the card, the switch row has its own card, the notice is untouched', () => {
    const rank = source('components/OwnRankBlock.tsx');
    expect(rank).toContain('<Card style={styles.card}>');
    const screen = source('app/leaderboard.tsx');
    expect(screen).toContain('const ownRank = ownRankOf(view);');
    expect(screen.match(/<GroupCard>/g)).toHaveLength(2);
    expect(screen).toContain('<LeaderboardRow key={item.key} row={item} divider={divider} />');
    expect(source('components/LeaderboardRow.tsx')).toContain("outer: { paddingStart: spacingTokens['4'] }");
    expect(source('components/LeaderboardNotice.tsx')).toContain('<Button label={view.showLabel} variant="primary"');
  });

  it('Celebration: the slot is filled with the bundled sprint photo under the existing scrim, with no new asset', () => {
    expect(source('components/celebrationBackdropImage.ts')).toContain('= PHOTOS.sprint;');
    expect(source('components/CelebrationBackdrop.tsx')).toContain('theme.colors.celebrationScrim');
  });

  it('the two gates: a rack photo card carries the identity (reserved height, platform colours), the words are in a card below, the pill is below that', () => {
    const hero = source('components/GateHero.tsx');
    expect(hero).toContain('PHOTOS.rack');
    expect(hero).toContain('<GateIdentity name={name} logoUri={logoUri} onPhoto />');
    expect(source('components/GateIdentity.tsx')).toContain('minHeight: GATE_LOGO_SIZE');
    for (const file of ['app/awaiting-registration.tsx', 'app/suspended.tsx']) {
      const screen = source(file);
      expect(screen, file).toContain('<GateHero name={identity.name} logoUri={identity.logoUri} />');
      expect(screen.indexOf('<GateHero'), file).toBeLessThan(screen.indexOf('<Card'));
      expect(screen.indexOf('</Card>'), file).toBeLessThan(screen.indexOf('<PillButton'));
      expect(screen, file).not.toMatch(/useAccent|GymAccentColorProvider/);
    }
    expect(source('app/suspended.tsx')).toContain("{t('suspended.message')}");
  });

  it('the new pieces are prop-only, hold no hex and no physical side', () => {
    for (const file of [
      'components/workout/WorkoutHero.tsx',
      'components/workout/WorkoutExerciseRow.tsx',
      'components/progress/ProgressEntriesHero.tsx',
      'components/progress/ProgressWeightBlock.tsx',
      'components/progress/ProgressEntryListRow.tsx',
      'components/GateHero.tsx',
      'components/OwnRankBlock.tsx',
      'components/LeaderboardRow.tsx',
    ]) {
      expect(propOnlyViolations(source(file)), file).toEqual([]);
      expect(hexLiterals(source(file)), file).toEqual([]);
      expect(physicalSides(source(file)), file).toEqual([]);
    }
  });
});
