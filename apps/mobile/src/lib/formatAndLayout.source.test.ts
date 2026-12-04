import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { formatSessionPrice } from '@/lib/checkinView';
import { formatDateOnly } from '@/lib/homeView';
import { formatFcfa } from '@/lib/localeFormat';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

// Story 38.4 (UX-DR171, UX-DR172, DoD-S4): one place formats dates, numbers and amounts, and the files the revamp touched lay out with logical start and end.
// Read with the TypeScript parser (comments are never code). This proves what a machine can read: not that a screen looks right.

const SRC = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, '');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

const SOURCE_FILES = walk(SRC)
  .map((path) => path.slice(SRC.length + 1).split('\\').join('/'))
  .filter((file) => /\.tsx?$/.test(file) && !/\.(test|testsupport)\.tsx?$|\.d\.ts$/.test(file))
  .sort();

function parse(source: string, file: string): ts.SourceFile {
  return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
}

const TREES = new Map(SOURCE_FILES.map((file) => [file, parse(readFileSync(join(SRC, file), 'utf8'), file)] as const));

function nodes(tree: ts.SourceFile): ts.Node[] {
  const out: ts.Node[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return;
    out.push(node);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  return out;
}

/** The text a node writes into the program: string and template literals and JSX text. */
function writtenText(node: ts.Node): string | null {
  if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) || ts.isJsxText(node)) return node.text;
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Dates, numbers and amounts
// ---------------------------------------------------------------------------------------------------------------------------------------------

const FORMATTER_MODULE = 'lib/localeFormat.ts';
const LOCALE_METHOD = /^toLocale(?:Date|Time)?String$/;
const INTL_FORMATTER = /^(?:NumberFormat|DateTimeFormat|RelativeTimeFormat|PluralRules)$/;

/** Raw formatting calls: `x.toLocale*String`, `Intl.<formatter>` as a value, `Intl[...]` and a name taken out of `Intl`. A type such as `Intl.DateTimeFormatOptions` is not one. */
function rawFormatting(tree: ts.SourceFile): string[] {
  const found: string[] = [];
  for (const node of nodes(tree)) {
    if (ts.isPropertyAccessExpression(node)) {
      if (LOCALE_METHOD.test(node.name.text)) found.push(`.${node.name.text}`);
      if (node.expression.getText(tree) === 'Intl' && INTL_FORMATTER.test(node.name.text)) found.push(`Intl.${node.name.text}`);
    } else if (ts.isElementAccessExpression(node)) {
      const key = ts.isStringLiteralLike(node.argumentExpression) ? node.argumentExpression.text : '';
      if (node.expression.getText(tree) === 'Intl' || LOCALE_METHOD.test(key)) found.push(node.getText(tree));
    } else if (ts.isVariableDeclaration(node) && node.initializer?.getText(tree) === 'Intl') {
      found.push('a name taken out of Intl');
    }
  }
  return found;
}

/** The files allowed a raw call outside the formatter module, with how many and why. */
const RAW_ALLOWLIST: Record<string, { calls: number; reason: string }> = {
  'lib/sessionState.ts': { calls: 1, reason: "an en-CA call that builds the gym-local ISO date key; the text is compared, never shown" },
};

describe('no date or number is formatted outside lib/localeFormat.ts', () => {
  it('no raw call in any source file but the formatter module and the listed exception', () => {
    const over = SOURCE_FILES.filter((file) => file !== FORMATTER_MODULE)
      .map((file) => ({ file, calls: rawFormatting(TREES.get(file) as ts.SourceFile) }))
      .filter(({ file, calls }) => calls.length !== (RAW_ALLOWLIST[file]?.calls ?? 0))
      .map(({ file, calls }) => `${file}: ${calls.join(', ') || 'none, drop its entry'}`);
    expect(over).toEqual([]);
    for (const file of Object.keys(RAW_ALLOWLIST)) expect(SOURCE_FILES).toContain(file);
  });

  it('the per-file ceiling table of Story 33.1 is empty', () => {
    const pin = readFileSync(join(SRC, 'lib/localeFormat.source.test.ts'), 'utf8');
    const table = /const CEILINGS[^=]*= \{([\s\S]*?)\};/.exec(pin);
    expect(table).not.toBeNull();
    expect((table as RegExpExecArray)[1].trim()).toBe('');
  });

  it('the scan can see each raw form (positive controls)', () => {
    const see = (code: string) => rawFormatting(parse(code, 'probe.ts'));
    expect(see('d.toLocaleDateString(l); d?.toLocaleTimeString(); n.toLocaleString();')).toHaveLength(3);
    expect(see('new Intl.NumberFormat(l); Intl.DateTimeFormat(l); new Intl.RelativeTimeFormat(l); new Intl.PluralRules(l);')).toHaveLength(4);
    expect(see("const { NumberFormat } = Intl; Intl['DateTimeFormat'](l); d['toLocaleDateString']();")).toHaveLength(3);
    expect(see('const o: Intl.DateTimeFormatOptions = {}; let f: Intl.DateTimeFormat; s.toLocaleUpperCase(l); // d.toLocaleDateString()')).toEqual([]);
  });
});

const CURRENCY_WORD = /\b(?:FCFA|XAF|XOF)\b/;
const CURRENCY_NAME = /currency/i;

/** An amount put next to its currency by hand: a template, a `+` or a JSX child that takes a value named for a currency. */
function currencyJoins(tree: ts.SourceFile): string[] {
  const found: string[] = [];
  for (const node of nodes(tree)) {
    if (ts.isTemplateExpression(node)) {
      if (node.templateSpans.some((span) => CURRENCY_NAME.test(span.expression.getText(tree)))) found.push(node.getText(tree));
    } else if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      if (CURRENCY_NAME.test(node.left.getText(tree)) || CURRENCY_NAME.test(node.right.getText(tree))) found.push(node.getText(tree));
    } else if (ts.isJsxExpression(node) && node.expression && (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))) {
      if (CURRENCY_NAME.test(node.expression.getText(tree))) found.push(node.getText(tree));
    }
  }
  return found;
}

const currencyWords = (tree: ts.SourceFile) => nodes(tree).filter((node) => CURRENCY_WORD.test(writtenText(node) ?? ''));

/** The files that may write a currency word, and why. */
const CURRENCY_WORD_ALLOWLIST: Record<string, string> = {
  'lib/localeFormat.ts': 'the shared formatter writes the "FCFA" suffix',
  'lib/onboardingPlanView.ts': 'the set of CFA currency codes that are shown through formatFcfa',
  'dev/DesignCheck.tsx': 'sample amounts on the developer design check page',
};

/** The files that may join an amount and a currency, how many times, and why. */
const CURRENCY_JOIN_ALLOWLIST: Record<string, { joins: number; reason: string }> = {
  'services/checkin.ts': { joins: 1, reason: 'the scan result carries "{price} {code}" (frozen scan logic); Check In shows it only through formatSessionPrice' },
  'hooks/use-checkin-scanner.ts': { joins: 1, reason: 'the same string from the charging context (frozen scan logic); shown only through formatSessionPrice' },
  'lib/onboardingPlanView.ts': { joins: 1, reason: 'a currency that is not the CFA franc keeps its code, after digits from formatAmountDigits' },
};

describe('no amount is joined to a currency by hand', () => {
  const outside = SOURCE_FILES.filter((file) => file !== FORMATTER_MODULE);

  it('no template, sum or JSX child joins a currency value, outside the listed files', () => {
    const over = outside
      .map((file) => ({ file, joins: currencyJoins(TREES.get(file) as ts.SourceFile) }))
      .filter(({ file, joins }) => joins.length !== (CURRENCY_JOIN_ALLOWLIST[file]?.joins ?? 0))
      .map(({ file, joins }) => `${file}: ${joins.join(' | ') || 'none, drop its entry'}`);
    expect(over).toEqual([]);
  });

  it('a currency word is written only in the listed files, and every entry still writes one', () => {
    const writers = SOURCE_FILES.filter((file) => currencyWords(TREES.get(file) as ts.SourceFile).length > 0);
    expect(writers).toEqual(Object.keys(CURRENCY_WORD_ALLOWLIST).sort());
  });

  it('no catalogue value writes FCFA or XAF: the amount arrives already formatted', () => {
    for (const catalogue of [en, fr]) expect(JSON.stringify(catalogue)).not.toMatch(/\b(?:FCFA|XAF|XOF)\b/);
  });

  it('the scan can see a join (positive controls)', () => {
    const see = (code: string) => currencyJoins(parse(code, 'probe.tsx'));
    expect(see('const a = `${amount} ${plan.currency}`; const b = amount + " " + currency; const c = <Text>{price} {currency}</Text>;')).toHaveLength(3);
    expect(see('const a = formatFcfa(amount, language); const b = <Plan currency={currency} />;')).toEqual([]);
    expect(currencyWords(parse('const a = <Text>{amount} FCFA</Text>; const b = `${x} XAF`; // FCFA', 'probe.tsx'))).toHaveLength(2);
  });
});

describe('the three places the sweep changed', () => {
  it('the Check In session price reads through the shared formatter for a CFA code, and anything else as it came', () => {
    expect(formatSessionPrice('5000 XAF', 'en')).toBe('5,000\u00a0FCFA');
    expect(formatSessionPrice('5000 XAF', 'fr')).toBe(formatFcfa(5000, 'fr'));
    expect(formatSessionPrice('2500.00 xof', 'en')).toBe('2,500\u00a0FCFA');
    for (const raw of ['', 'XAF', '5000', '25 USD', 'about 5000 XAF', '5,000\u00a0FCFA']) expect(formatSessionPrice(raw, 'en'), raw).toBe(raw);
  });

  it('the overlay hands the formatted price to its copy', () => {
    const overlay = readFileSync(join(SRC, 'components/checkin/CheckInOverlay.tsx'), 'utf8');
    expect(overlay).toContain('price: formatSessionPrice(price, i18n.language),');
  });

  it("the hero's expiry date is the short-date pattern, never a numeric date", () => {
    expect(formatDateOnly('2001-03-09', 'en')).toBe('9 Mar 2001');
    expect(formatDateOnly('2001-03-09', 'fr')).toBe('9 mars 2001');
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Logical start and end, and no text glyph as an icon, in the files changed since the fork
// ---------------------------------------------------------------------------------------------------------------------------------------------

/**
 * The files under `app/` and `components/` that changed since the fork and still exist, tests left out: `git diff --name-only b133dc0 -- apps/mobile/src/app
 * apps/mobile/src/components` at the time of Story 38.4. A file added or changed later must be added here: the folder test below fails for a new file.
 */
const CHANGED_SINCE_FORK = [
  'app/(tabs)/checkin.tsx',
  'app/(tabs)/classes/index.tsx',
  'app/history/index.tsx',
  'app/history/payment/[id].tsx',
  'app/(tabs)/index.tsx',
  'app/(tabs)/profile.tsx',
  'app/(tabs)/streak/index.tsx',
  'app/_layout.tsx',
  'app/awaiting-registration.tsx',
  'app/badges.tsx',
  'app/body-profile.tsx',
  'app/calendar.tsx',
  'app/celebration/[milestoneId].tsx',
  'app/dev/design-check.tsx',
  'app/goal.tsx',
  'app/leaderboard.tsx',
  'app/notifications.tsx',
  'app/onboarding/_layout.tsx',
  'app/onboarding/body-profile.tsx',
  'app/onboarding/experience.tsx',
  'app/onboarding/goal.tsx',
  'app/onboarding/language.tsx',
  'app/onboarding/lockout.tsx',
  'app/onboarding/otp.tsx',
  'app/onboarding/phone.tsx',
  'app/onboarding/plan.tsx',
  'app/onboarding/profile.tsx',
  'app/pay-session.tsx',
  'app/plan.tsx',
  'app/progress/entries.tsx',
  'app/progress/index.tsx',
  'app/progress/photo/[id].tsx',
  'app/renew.tsx',
  'app/suspended.tsx',
  'app/workout-plan.tsx',
  'components/AppearanceControl.tsx',
  'components/AtRiskHint.tsx',
  'components/BadgeDetailSheet.tsx',
  'components/BadgeTile.tsx',
  'components/BrandedWait.tsx',
  'components/CalendarDayCell.tsx',
  'components/CalendarGrid.tsx',
  'components/CalendarPanel.tsx',
  'components/CelebrationBackdrop.tsx',
  'components/CelebrationMiniMonth.tsx',
  'components/ClassesAvailableList.tsx',
  'components/ClassesBookingsList.tsx',
  'components/ClassesDayHeader.tsx',
  'components/ClassesSkeleton.tsx',
  'components/ClassesToast.tsx',
  'components/ComebackCard.tsx',
  'components/CountUpNumeral.tsx',
  'components/DayStrip.tsx',
  'components/DetailRowList.tsx',
  'components/GateIdentity.tsx',
  'components/GoalOption.tsx',
  'components/GoalRing.tsx',
  'components/HomeStreakLine.tsx',
  'components/LaunchOverlay.tsx',
  'components/LeaderboardHomeCard.tsx',
  'components/LeaderboardNotice.tsx',
  'components/LeaderboardRow.tsx',
  'components/LogEntryPhotoField.tsx',
  'components/LogEntrySheet.tsx',
  'components/MonthBar.tsx',
  'components/NotificationIcon.tsx',
  'components/OwnRankBlock.tsx',
  'components/RewardsCard.tsx',
  'components/ShareImageComposition.tsx',
  'components/ShareImageHost.tsx',
  'components/ShieldChip.tsx',
  'components/ShieldExplainerSheet.tsx',
  'components/ShieldNoticeRow.tsx',
  'components/StampSegments.tsx',
  'components/StreakChip.tsx',
  'components/StreakHero.tsx',
  'components/StreakToast.tsx',
  'components/ThemeCrossFade.tsx',
  'components/Tile.tsx',
  'components/WeeklyRingCard.tsx',
  'components/WeightChart.tsx',
  'components/app-tabs.tsx',
  'components/app-tabs.web.tsx',
  'components/celebrationBackdropImage.ts',
  'components/checkin/CheckInHeader.tsx',
  'components/checkin/CheckInOverlay.tsx',
  'components/checkin/CheckInPermissionFace.tsx',
  'components/checkin/OverlayButton.tsx',
  'components/checkin/ScannerViewfinder.tsx',
  'components/classesEmptyImage.ts',
  'components/classesStyles.ts',
  'components/history/HistoryCheckInRow.tsx',
  'components/history/HistoryHeader.tsx',
  'components/history/HistoryList.tsx',
  'components/history/HistoryPaymentRow.tsx',
  'components/history/HistorySkeleton.tsx',
  'components/history/historyStyles.ts',
  'components/home/BellBadge.tsx',
  'components/home/FrontDeskSheet.tsx',
  'components/home/HomeDenialNotice.tsx',
  'components/home/HomeHeader.tsx',
  'components/home/HomeHero.tsx',
  'components/home/HomeLoadError.tsx',
  'components/home/HomeOccupancy.tsx',
  'components/home/HomeOfflineBanner.tsx',
  'components/home/HomeRecentActivity.tsx',
  'components/home/HomeSessionsRow.tsx',
  'components/home/HomeSkeleton.tsx',
  'components/home/HomeToast.tsx',
  'components/home/HomeUpcomingClasses.tsx',
  'components/home/HomeWorkoutSection.tsx',
  'components/home/LoyaltyProgress.tsx',
  'components/home/OccupancyMeter.tsx',
  'components/home/SessionChip.tsx',
  'components/notifications/NotificationRow.tsx',
  'components/notifications/NotificationsHeader.tsx',
  'components/notifications/NotificationsList.tsx',
  'components/notifications/NotificationsSkeleton.tsx',
  'components/notifications/notificationsStyles.ts',
  'components/payment/PaymentAmountBlock.tsx',
  'components/payment/PaymentErrorFace.tsx',
  'components/payment/PaymentFailure.tsx',
  'components/payment/PaymentInitiateError.tsx',
  'components/payment/PaymentPayerPhone.tsx',
  'components/payment/PaymentPhaseMessage.tsx',
  'components/payment/PaymentSkeleton.tsx',
  'components/payment/PaymentSuccess.tsx',
  'components/payment/paymentStyles.ts',
  'components/plan/OnboardingPlanSkeleton.tsx',
  'components/plan/OnboardingPlanSummary.tsx',
  'components/plan/PlanSkeleton.tsx',
  'components/plan/PlanSummary.tsx',
  'components/plan/planStyles.ts',
  'components/profile/ProfileAccountRows.tsx',
  'components/profile/ProfileEditSection.tsx',
  'components/profile/ProfileIdentity.tsx',
  'components/profile/ProfileLogOutRow.tsx',
  'components/profile/ProfileNoticeModal.tsx',
  'components/profile/ProfileNotifications.tsx',
  'components/profile/ProfilePreferences.tsx',
  'components/profile/ProfileSkeleton.tsx',
  'components/profile/ProfileStatStrip.tsx',
  'components/profile/ProfileSwitchBlock.tsx',
  'components/profile/ProfileToast.tsx',
  'components/profile/ProfileTrainingRows.tsx',
  'components/profile/ProfileVersionLine.tsx',
  'components/profile/profileStyles.ts',
  'components/progress/ProgressEntriesSkeleton.tsx',
  'components/progress/ProgressEntryListRow.tsx',
  'components/progress/ProgressMeasurements.tsx',
  'components/progress/ProgressPhotoFrame.tsx',
  'components/progress/ProgressPhotos.tsx',
  'components/progress/ProgressSkeleton.tsx',
  'components/progress/ProgressWeightBlock.tsx',
  'components/progress/progressStyles.ts',
  'components/receipt/ReceiptSkeleton.tsx',
  'components/receipt/ReceiptSummary.tsx',
  'components/receipt/receiptStyles.ts',
  'components/themed-text.tsx',
  'components/ui/AmountText.tsx',
  'components/ui/Avatar.tsx',
  'components/ui/BackControl.tsx',
  'components/ui/Banner.tsx',
  'components/ui/BottomSheet.tsx',
  'components/ui/Button.tsx',
  'components/ui/Card.tsx',
  'components/ui/CountryPickerModal.tsx',
  'components/ui/CountryRow.tsx',
  'components/ui/EmptyState.tsx',
  'components/ui/ErrorFace.tsx',
  'components/ui/FocusRing.tsx',
  'components/ui/FormFrame.tsx',
  'components/ui/GymLogo.tsx',
  'components/ui/Icon.tsx',
  'components/ui/IconChip.tsx',
  'components/ui/Input.tsx',
  'components/ui/ListRow.tsx',
  'components/ui/LiveAlert.tsx',
  'components/ui/NoticeCard.tsx',
  'components/ui/OptionRow.tsx',
  'components/ui/OtpInput.tsx',
  'components/ui/PermissionNotice.tsx',
  'components/ui/PhoneInput.tsx',
  'components/ui/ProgressSteps.tsx',
  'components/ui/RefreshRow.tsx',
  'components/ui/SectionHeader.tsx',
  'components/ui/SegmentedControl.tsx',
  'components/ui/SheetHeader.tsx',
  'components/ui/Skeleton.tsx',
  'components/ui/StatNumeral.tsx',
  'components/ui/StatusChip.tsx',
  'components/ui/SwitchRow.tsx',
  'components/ui/Text.tsx',
  'components/ui/Timeline.tsx',
  'components/ui/Toast.tsx',
  'components/workout/WorkoutExerciseRow.tsx',
  'components/workout/WorkoutPlanHeader.tsx',
  'components/workout/WorkoutPlanSkeleton.tsx',
  'components/workout/workoutStyles.ts',
];

/** The files under the two folders that the revamp had not touched when the list was written. They are not scanned; one that is changed later moves to the list above. */
const UNTOUCHED_SINCE_FORK = ['app/(tabs)/_layout.tsx', 'components/themed-view.tsx'];

// The corner radii name the vertical side first (borderTopLeftRadius), so it is optional here; the logical forms (borderTopStartRadius, borderStartStartRadius) do not match.
const PHYSICAL_PROPERTY = /^(?:(?:margin|padding)(?:Left|Right)|border(?:Top|Bottom)?(?:Left|Right)\w*)$/;
const PHYSICAL_ALIGN = /^(?:left|right)$/;
const ICON_GLYPH = /[\u2190\u2192\u2039\u203a\u2713\u26a0]/;

/** The physical offsets and text-glyph icons of one file. A `left` or `right` offset is allowed only paired with its opposite, with the same value, in the same object. */
function layoutProblems(tree: ts.SourceFile): string[] {
  const found: string[] = [];
  const literalAlign = (node: ts.Node): boolean => (ts.isStringLiteralLike(node) && PHYSICAL_ALIGN.test(node.text)) || (ts.forEachChild(node, (child) => literalAlign(child) || undefined) ?? false);
  const nameOf = (name: ts.Node) => (ts.isIdentifier(name) || ts.isStringLiteralLike(name) ? name.text : name.getText(tree));
  for (const node of nodes(tree)) {
    if ((ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && PHYSICAL_PROPERTY.test(node.text)) found.push(node.text);
    if ((ts.isPropertyAssignment(node) || ts.isJsxAttribute(node)) && nameOf(node.name) === 'textAlign' && node.initializer && literalAlign(node.initializer)) found.push(node.getText(tree));
    if (ts.isObjectLiteralExpression(node)) {
      const sides: Partial<Record<'left' | 'right', string>> = {};
      for (const property of node.properties) {
        if (!ts.isPropertyAssignment(property) && !ts.isShorthandPropertyAssignment(property)) continue;
        const name = nameOf(property.name);
        if (name === 'left' || name === 'right') sides[name] = ts.isPropertyAssignment(property) ? property.initializer.getText(tree) : name;
      }
      if (sides.left !== sides.right) found.push(`unpaired offset ${JSON.stringify(sides)}`);
    }
    const text = writtenText(node);
    if (text !== null && tree.fileName.endsWith('.tsx') && ICON_GLYPH.test(text)) found.push(`text glyph ${JSON.stringify(text.trim())}`);
  }
  return found;
}

/** Lines that may stay physical, by file, each with a reason. Empty: nothing the revamp touched needs it. */
const LAYOUT_ALLOWLIST: readonly { file: string; problem: string; reason: string }[] = [];

describe('the files changed since the fork lay out with start and end and draw no text glyph as an icon', () => {
  const folderFiles = SOURCE_FILES.filter((file) => file.startsWith('app/') || file.startsWith('components/'));

  it('every file under app/ and components/ is on one of the two lists, and every listed file exists', () => {
    expect(folderFiles.filter((file) => !CHANGED_SINCE_FORK.includes(file) && !UNTOUCHED_SINCE_FORK.includes(file)), 'add the new file to CHANGED_SINCE_FORK').toEqual([]);
    expect([...CHANGED_SINCE_FORK, ...UNTOUCHED_SINCE_FORK].filter((file) => !folderFiles.includes(file)), 'remove the file that is gone').toEqual([]);
    expect(CHANGED_SINCE_FORK.filter((file) => UNTOUCHED_SINCE_FORK.includes(file))).toEqual([]);
    expect(new Set(CHANGED_SINCE_FORK).size).toBe(CHANGED_SINCE_FORK.length);
  });

  it('no physical margin, padding, border, text alignment or lone offset, and no arrow, chevron, check or warning glyph', () => {
    const found = CHANGED_SINCE_FORK.flatMap((file) => (TREES.has(file) ? layoutProblems(TREES.get(file) as ts.SourceFile).map((problem) => ({ file, problem })) : []));
    const fresh = found.filter((hit) => !LAYOUT_ALLOWLIST.some((entry) => entry.file === hit.file && entry.problem === hit.problem));
    expect(fresh.map((hit) => `${hit.file}: ${hit.problem}`)).toEqual([]);
    expect(LAYOUT_ALLOWLIST.filter((entry) => !found.some((hit) => hit.file === entry.file && hit.problem === entry.problem)), 'stale entries').toEqual([]);
  });

  it('the scan can see each form, and lets a neutral pair and the safe-area edges through (positive controls)', () => {
    const see = (code: string) => layoutProblems(parse(code, 'probe.tsx'));
    expect(see('const s = { marginLeft: 1, paddingRight: 2, borderLeftWidth: 3, borderRightColor: c };')).toHaveLength(4);
    expect(see('const s = { borderTopLeftRadius: 1, borderTopRightRadius: 2, borderBottomLeftRadius: 3, borderBottomRightRadius: 4 };')).toHaveLength(4);
    expect(see('const s = { borderTopStartRadius: 1, borderBottomEndRadius: 2, borderStartStartRadius: 3, borderTopWidth: 1, borderBottomColor: c, borderRadius: 8 };')).toEqual([]);
    expect(see("const s = { textAlign: 'left' }; const t = { textAlign: rtl ? 'right' : 'center' }; const a = <T textAlign=\"right\" />;")).toHaveLength(3);
    expect(see('const s = { left: 8 }; const t = { right: 0, top: 0 }; const u = { left: 0, right: 8 }; const v = { left };')).toHaveLength(4);
    expect(see("const a = <Text>\u2190 Back</Text>; const b = '\\u2713'; const c = `${d} \u203a`; const e = <T>\u26a0</T>; const f = '\u2192'; const g = '\u2039';")).toHaveLength(6);
    expect(see("const s = { left: 0, right: 0 }; const t = { start: 8, marginStart: 4, textAlign: 'center' }; const a = <SafeAreaView edges={['top', 'left', 'right']} />; // marginLeft \u2190")).toEqual([]);
  });
});

/** Line comments that open a block comment ("components/plan/*"). The parser reads them as text, but the source tests that strip comments with a pattern read the
 * opener as real and swallow every line up to the next closer, so a pin on those lines passes without looking at them. */
function blockOpenersInLineComments(tree: ts.SourceFile): string[] {
  const source = tree.text;
  const found = new Map<number, string>();
  const visit = (node: ts.Node) => {
    for (const range of [...(ts.getLeadingCommentRanges(source, node.pos) ?? []), ...(ts.getTrailingCommentRanges(source, node.end) ?? [])]) {
      const text = source.slice(range.pos, range.end);
      if (range.kind === ts.SyntaxKind.SingleLineCommentTrivia && text.includes('/*')) found.set(range.pos, text);
    }
    node.getChildren(tree).forEach(visit);
  };
  visit(tree);
  return [...found.values()];
}

describe('no line comment can swallow code from the source tests', () => {
  it('no // comment of a source file holds a block-comment opener', () => {
    expect([...TREES].flatMap(([file, tree]) => blockOpenersInLineComments(tree).map((text) => `${file}: ${text}`)), 'reword the comment').toEqual([]);
  });

  it('the check sees one, above a statement and after it, and lets a block comment and a string through', () => {
    const see = (code: string) => blockOpenersInLineComments(parse(code, 'probe.ts'));
    expect(see('// composes components/plan/*.\nconst a = 1;')).toHaveLength(1);
    expect(see('const a = 1; // see lib/*')).toHaveLength(1);
    expect(see('/* components/plan/* */\nconst a = "x/*"; // plain')).toEqual([]);
  });
});
