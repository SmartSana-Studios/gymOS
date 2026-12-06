import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { STATE_ROLE } from '@/constants/status-roles';

// Story 36.1 (NFR-030, DoD-S6): the mobile Vitest has no renderer, so the split of the Profile screen is pinned on the source, in the style of
// `classesScreen.source.test.ts` and `epic35Screens.source.test.ts`. The pieces under `components/profile` are prop-only (no service, no supabase, no router, no data hook),
// the screen only composes, and the hook holds every item of the "must not break" list of EXPERIENCE MA-12 as the same text. Each later story of the epic adds its files
// to EPIC_36_FILES, so the list stays exact; a file that is renamed or removed fails the first test. Story 36.2 restyles Profile and adds the start/end and hex scans to its
// files. Story 36.2 restyled Profile: every piece now draws from the shared Epic 32 components and tokens, so no Profile file holds a colour literal or a physical side
// any more (the 36.1 exception for `profileStyles.ts` is gone with its hex-allowlist entry), and the group order and the stat strip gate are pinned in
// `profileLayout.source.test.ts`.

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

/** A physical side: a `marginLeft` or `paddingRight` style, a `left:` or `right:` offset, a `'left'` or `'right'` value (a `textAlign`). The safe-area `edges` list is exempt. */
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

const FORBIDDEN_IMPORT = /from\s+['"](@\/services\/[^'"]*|@\/lib\/supabase|expo-router[^'"]*|@\/lib\/offline-sync-context|@\/hooks\/use-(?!theme['"]|gym-accent-color['"])[^'"]*)['"]/;
const FORBIDDEN_CALL = /\bfetch\s*\(|\bsupabase\b|\bAlert\b|\buseFocusEffect\b|\buseRouter\b|\buseLocalSearchParams\b/;

/** The reasons a presentation file is not prop-only: a service, supabase, router, offline-context or data-hook import (the theme and accent hooks are allowed: neither reads
 * data of its own), or a fetch, supabase, Alert, focus-effect or router-hook use. */
export function propOnlyViolations(code: string): string[] {
  const body = stripComments(code);
  const found: string[] = [];
  if (FORBIDDEN_IMPORT.test(body)) found.push('forbidden import');
  if (FORBIDDEN_CALL.test(body)) found.push('forbidden call');
  return found;
}

/** The Profile pieces (Story 36.1, redrawn in 36.2), all prop-only. `ProfileBodyRows` moved into the Training piece; the stat strip, the skeleton, the version line and the
 * switch slot are new. */
const PROFILE_PIECES = [
  'components/profile/ProfileAccountRows.tsx',
  'components/profile/ProfileEditSection.tsx',
  'components/profile/ProfileIdentity.tsx',
  'components/profile/ProfileLogOutRow.tsx',
  'components/profile/ProfileMenu.tsx',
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
] as const;

/** The Progress pieces (Story 36.5, and 36.6 for the entries list and the photo viewer), all prop-only. */
const PROGRESS_PIECES = [
  'components/progress/ProgressEntriesHero.tsx',
  'components/progress/ProgressEntriesSkeleton.tsx',
  'components/progress/ProgressEntryListRow.tsx',
  'components/progress/ProgressMeasurements.tsx',
  'components/progress/ProgressPhotoFrame.tsx',
  'components/progress/ProgressPhotos.tsx',
  'components/progress/ProgressSkeleton.tsx',
  'components/progress/ProgressWeightBlock.tsx',
  'components/progress/progressStyles.ts',
] as const;

/** The workout plan pieces (Story 36.7), all prop-only. */
const WORKOUT_PIECES = [
  'components/workout/WorkoutExerciseRow.tsx',
  'components/workout/WorkoutHero.tsx',
  'components/workout/WorkoutPlanSkeleton.tsx',
  'components/workout/workoutStyles.ts',
] as const;

/** The membership plan pieces (Story 36.8), all prop-only. */
const PLAN_PIECES = ['components/plan/PlanSkeleton.tsx', 'components/plan/PlanSummary.tsx', 'components/plan/planStyles.ts'] as const;

/** Story 37.7: the onboarding plan step's two pieces share the folder, both prop-only (the folder listing below stays exact). */
const ONBOARDING_PLAN_PIECES = ['components/plan/OnboardingPlanSkeleton.tsx', 'components/plan/OnboardingPlanSummary.tsx'] as const;

/** The payment receipt pieces (Story 36.8), all prop-only. */
const RECEIPT_PIECES = ['components/receipt/ReceiptSkeleton.tsx', 'components/receipt/ReceiptSummary.tsx', 'components/receipt/receiptStyles.ts'] as const;

/** The History pieces (Story 36.9), all prop-only. */
const HISTORY_PIECES = [
  'components/history/HistoryCheckInRow.tsx',
  'components/history/HistoryHeader.tsx',
  'components/history/HistoryHero.tsx',
  'components/history/HistoryList.tsx',
  'components/history/HistoryPaymentRow.tsx',
  'components/history/HistorySkeleton.tsx',
  'components/history/historyStyles.ts',
] as const;

/** The payment pieces (Story 36.10, redrawn in 36.11), all prop-only; the phase machine itself stays in the two screens and is pinned in `paymentPhases.source.test.ts`. */
const PAYMENT_PIECES = [
  'components/payment/PaymentAmountBlock.tsx',
  'components/payment/PaymentErrorFace.tsx',
  'components/payment/PaymentFailure.tsx',
  'components/payment/PaymentInitiateError.tsx',
  'components/payment/PaymentPayerPhone.tsx',
  'components/payment/PaymentPhaseMessage.tsx',
  'components/payment/PaymentSkeleton.tsx',
  'components/payment/PaymentSuccess.tsx',
  'components/payment/paymentStyles.ts',
] as const;

/** The Notifications pieces (Story 36.12), all prop-only. `components/NotificationIcon.tsx` (the shared 36-pt type icon) sits beside them. */
const NOTIFICATION_PIECES = [
  'components/notifications/NotificationRow.tsx',
  'components/notifications/NotificationsHeader.tsx',
  'components/notifications/NotificationsHero.tsx',
  'components/notifications/NotificationsList.tsx',
  'components/notifications/NotificationsSkeleton.tsx',
  'components/notifications/notificationsStyles.ts',
] as const;

/** The files that may import the shared `Card` (Ladder cards, 2026-12-06). */
const CARD_FILES: readonly string[] = [
  'components/profile/ProfileMenu.tsx',
  'components/receipt/ReceiptSummary.tsx',
  'components/notifications/NotificationsHero.tsx',
  'components/progress/ProgressWeightBlock.tsx',
  'components/progress/ProgressEntriesHero.tsx',
];

/** The Epic 36 screen files, by story. */
const EPIC_36_FILES = [
  // Story 36.1: Profile (the screen composes, the hook holds the logic, the pieces are prop-only, the edit dirty check is pure).
  'app/(tabs)/profile.tsx',
  'hooks/use-profile.ts',
  'lib/profileEdit.ts',
  ...PROFILE_PIECES,
  // Story 36.2: the pure stat strip and layout rules and the announce hook.
  'lib/profileStats.ts',
  'lib/profileLayout.ts',
  'hooks/use-announce-on-change.ts',
  // Story 36.3: the Log entry sheet (it owns a service, so it is not prop-only), its prop-only photo field and its pure rules.
  'components/LogEntrySheet.tsx',
  'components/LogEntryPhotoField.tsx',
  'lib/logEntryForm.ts',
  // Story 36.4: the pure view logic of Progress.
  'lib/progressView.ts',
  // Story 36.5: the redesigned Progress (the screen composes, the chart and the pieces are prop-only).
  'app/progress/index.tsx',
  'components/WeightChart.tsx',
  ...PROGRESS_PIECES,
  // Story 36.6: the entries list and the photo viewer, and the pure rules they read.
  'app/progress/entries.tsx',
  'app/progress/photo/[id].tsx',
  'lib/progressEntriesView.ts',
  // Story 36.7: the workout plan (the screen composes inside a ScrollView, the pieces are prop-only, the rules are pure).
  'app/workout-plan.tsx',
  ...WORKOUT_PIECES,
  'lib/workoutPlanView.ts',
  // Story 36.8: the membership plan and the payment receipt (the screens compose inside a ScrollView, the pieces and the shared detail rows are prop-only, the rules are pure).
  'app/plan.tsx',
  'app/history/payment/[id].tsx',
  'components/DetailRowList.tsx',
  ...PLAN_PIECES,
  ...RECEIPT_PIECES,
  'lib/planDetailsView.ts',
  'lib/paymentReceiptView.ts',
  // Story 36.9: History (the screen keeps the loaders and composes, the pieces are prop-only, the rules are pure).
  'app/history/index.tsx',
  ...HISTORY_PIECES,
  'lib/historyView.ts',
  // Story 36.11: Renew and Pay for session, restyled (each screen keeps its phase machine as the same text, the pieces are prop-only, the timeline is a shared component over a pure table).
  'app/renew.tsx',
  'app/pay-session.tsx',
  ...PAYMENT_PIECES,
  'components/ui/Timeline.tsx',
  'lib/paymentTimeline.ts',
  'lib/ui/timelineSpec.ts',
  // Story 36.12: Notifications (the screen keeps the load flow and the mark-as-read as the same text and composes, the rows sit in a scroll container, the pieces and the type icon are prop-only, the rules are pure).
  'app/notifications.tsx',
  'components/NotificationIcon.tsx',
  ...NOTIFICATION_PIECES,
  'lib/notificationsView.ts',
] as const;

// Story 36.11 moved the payment screens and pieces (extracted-only in 36.10) into EPIC_36_FILES, so the restyle scans cover them. Nothing is extracted-only any more.
const SCANNED_FOR_BASICS = [...EPIC_36_FILES];

describe('the Epic 36 screen files', () => {
  it.each(SCANNED_FOR_BASICS)('%s exists', (file) => {
    expect(existsSync(path(file))).toBe(true);
  });

  it.each(SCANNED_FOR_BASICS)('%s has no literal sentence', (file) => {
    expect(literalSentences(source(file))).toEqual([]);
  });

  it.each(SCANNED_FOR_BASICS)('%s imports no MaterialIcons', (file) => {
    expect(materialIconsImports(source(file))).toEqual([]);
  });
});

describe('the scanners can see what they look for (positive controls)', () => {
  it('a sentence', () => {
    expect(literalSentences(`const a = 'Log out now';`)).toHaveLength(1);
    expect(literalSentences(`<Text>Edit profile</Text>`)).toHaveLength(1);
    expect(literalSentences(`import { x } from '@/components/ui/Text'; const c = "no-hide-descendants"; // a comment here`)).toEqual([]);
  });

  it('a physical side, a hex literal and a MaterialIcons import', () => {
    expect(physicalSides(`const s = { left: 8 };`)).toHaveLength(1);
    expect(physicalSides(`const s = { marginStart: 8 }; // left`)).toEqual([]);
    expect(hexLiterals(`const c = '#F87171';`)).toHaveLength(1);
    expect(hexLiterals(`const c = 'transparent'; // #FFF`)).toEqual([]);
    expect(materialIconsImports(`import { MaterialIcons } from '@expo/vector-icons';`)).toHaveLength(1);
  });

  it('a service, supabase, router, offline-context or data-hook import, and a fetch, Alert or focus-effect call', () => {
    expect(propOnlyViolations(`import { getMyWeeklyGoal } from '@/services/weeklyGoal';`)).toEqual(['forbidden import']);
    expect(propOnlyViolations(`import { supabase } from '@/lib/supabase';`)).toEqual(['forbidden import', 'forbidden call']);
    expect(propOnlyViolations(`import { useRouter } from "expo-router";`)).toEqual(['forbidden import', 'forbidden call']);
    expect(propOnlyViolations(`import { useOfflineSync } from '@/lib/offline-sync-context';`)).toEqual(['forbidden import']);
    expect(propOnlyViolations(`import { useSession } from '@/hooks/use-session';`)).toEqual(['forbidden import']);
    expect(propOnlyViolations(`import { useBadgeRows } from '@/hooks/use-badges';`)).toEqual(['forbidden import']);
    expect(propOnlyViolations(`const r = await fetch(url);`)).toEqual(['forbidden call']);
    expect(propOnlyViolations(`Alert.alert('x');`)).toEqual(['forbidden call']);
    expect(propOnlyViolations(`useFocusEffect(() => {});`)).toEqual(['forbidden call']);
    // The theme hook is not a data hook, and a comment naming a service is not an import.
    expect(propOnlyViolations(`import { useTheme } from '@/hooks/use-theme'; // see @/services/engagement`)).toEqual([]);
  });
});

describe('the one header bar of the pushed screens and modals (the Ladder look)', () => {
  const bar = stripComments(source('components/ladder/AppHeader.tsx'));

  it('Back is the shared control at the start, Close is the shared control at the end, and the title between them is a header', () => {
    expect(bar).toContain('{onBack ? <BackControl kind="back" onPress={onBack} /> : start}');
    expect(bar).toContain('{onClose ? <BackControl kind="close" onPress={onClose} /> : end}');
    expect(bar).toMatch(/<Text ref=\{titleRef\} variant="heading" accessibilityRole="header">\s*\{title\}/);
    expect(bar.indexOf('<BackControl kind="back"')).toBeLessThan(bar.indexOf('{title}'));
    expect(bar.indexOf('{title}')).toBeLessThan(bar.indexOf('<BackControl kind="close"'));
    // The title wraps: it takes the free width and is never cut to a number of lines.
    expect(bar).toContain("words: { flex: 1, paddingVertical: spacingTokens['1'] }");
    expect(bar).not.toContain('numberOfLines');
    expect(bar).toContain("minHeight: spacingTokens['touch-min-android']");
    expect(bar).toContain("paddingHorizontal: spacingTokens['screen-margin']");
  });
});

describe('the Profile pieces are prop-only (Story 36.1)', () => {
  it('components/profile holds exactly the listed files, so a new piece cannot skip the scans', () => {
    const files = readdirSync(path('components/profile')).sort();
    expect(files).toEqual(PROFILE_PIECES.map((file) => file.replace('components/profile/', '')).sort());
  });

  it.each(PROFILE_PIECES)('%s imports no service, supabase, router or data hook and fetches nothing', (file) => {
    expect(propOnlyViolations(source(file))).toEqual([]);
  });

  it('no Profile file holds a colour literal or a physical side (Story 36.2: tokens, start and end only)', () => {
    for (const file of [...EPIC_36_FILES]) {
      expect(hexLiterals(source(file)), file).toEqual([]);
      expect(physicalSides(source(file)), file).toEqual([]);
    }
  });

  it('no Profile file uses the old building blocks (ThemedText, ThemedView, ListItem, IconChip), and the one card is the grouped menu', () => {
    for (const file of EPIC_36_FILES) {
      expect(stripComments(source(file)), file).not.toMatch(/\bThemedText\b|\bThemedView\b|components\/ui\/(ListItem|IconChip)['"]/);
      // Ladder cards (2026-12-06): the Profile menu, the receipt's hero and the Notifications hero are the plain surface cards; grouped rows elsewhere use `GroupCard`.
      if (!CARD_FILES.includes(file)) expect(stripComments(source(file)), file).not.toMatch(/components\/ui\/Card['"]/);
    }
  });

  it('the hex allowlist no longer holds a Profile file and only shrank (17 in 36.1, 16 now)', () => {
    const list = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(list).not.toContain('src/app/(tabs)/profile.tsx');
    expect(list.filter((file) => file.includes('components/profile/') || file.includes('(tabs)/profile'))).toEqual([]);
    expect(list.length).toBeLessThanOrEqual(16);
  });

  it('each piece is a named export that the screen renders once', () => {
    const screen = stripComments(source('app/(tabs)/profile.tsx'));
    for (const name of ['ProfileAccountRows', 'ProfileIdentity', 'ProfileLogOutRow', 'ProfileNoticeModal', 'ProfileNotifications', 'ProfilePreferences', 'ProfileStatStrip', 'ProfileToast', 'ProfileTrainingRows', 'ProfileVersionLine']) {
      expect(screen.match(new RegExp(`<${name}\\b`, 'g')), name).toHaveLength(1);
      expect(source(`components/profile/${name}.tsx`)).toContain(`export function ${name}(`);
    }
    // 36.1 pinned "the first card is the account rows then the preferences"; the redesign has no card and its group order is pinned in profileLayout.source.test.ts.
    expect(screen).not.toContain('<Card');
  });
});

describe('the screen only composes (Story 36.1)', () => {
  const screen = stripComments(source('app/(tabs)/profile.tsx'));

  it('is at most 200 lines and holds no service, supabase, Alert or data hook beyond useProfile', () => {
    expect(source('app/(tabs)/profile.tsx').split('\n').length).toBeLessThanOrEqual(200);
    expect(screen).not.toMatch(/from\s+['"](@\/services\/[^'"]*|@\/lib\/supabase|@\/lib\/offline-sync-context)['"]/);
    expect(screen).not.toMatch(/\bsupabase\b|\bAlert\b|\buseFocusEffect\b|\buseSession\b|\buseOfflineSync\b|\buseState\b|\buseEffect\b/);
    expect(screen).toContain('useProfile()');
  });

  it('keeps the router, the insets and the accent, and every destination is the same route', () => {
    expect(screen).toContain('useRouter()');
    expect(screen).toContain('useSafeAreaInsets()');
    // Story 36.2: the shared controls read the accent from the provider, so the screen no longer reads it.
    expect(screen).not.toContain('useGymAccentColor');
    for (const route of ['/history', '/goal', '/calendar', '/badges', '/leaderboard', '/progress']) {
      expect(screen.match(new RegExp(`router\\.push\\('${route}'\\)`, 'g')), route).toHaveLength(1);
    }
    expect(screen).toMatch(/router\.push\(\{ pathname: '\/body-profile', params: \{ from: 'profile' \} \}\)/);
  });

  it('hosts LogEntrySheet (it owns a service) and the first-open notice only while the settings are read', () => {
    expect(screen).toContain('<LogEntrySheet visible={profile.logEntrySheetVisible}');
    expect(screen).toMatch(/\{profile\.noticeView && \(\s*<ProfileNoticeModal/);
    expect(screen).toMatch(/\{profile\.memberId && \(\s*<ProfileNotifications/);
  });

  it('shows everything below the identity only once loaded without an error, in the old order', () => {
    expect(screen).toContain('const ready = !profile.loading && !profile.loadError;');
    // Story 36.2 retarget: the new order (the groups are pinned in profileLayout.source.test.ts).
    const order = ['<ProfileIdentity', '<ProfileStatStrip', '<ProfileAccountRows', '<ProfileTrainingRows', '<ProfilePreferences', '<ProfileNotifications', '<ProfileLogOutRow', '<ProfileVersionLine'].map((tag) => screen.indexOf(tag));
    expect(order.every((at) => at > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(screen.indexOf('{ready && (')).toBeGreaterThan(order[0]);
    expect(screen.indexOf('{ready && (')).toBeLessThan(order[1]);
  });
});

describe('the hook holds the "must not break" list of MA-12 as the same text (Story 36.1)', () => {
  const hook = stripComments(source('hooks/use-profile.ts'));

  it('owns the services, the confirm, the focus effect and the toast hooks', () => {
    for (const needle of ["from '@/services/leaderboard'", "from '@/services/engagement'", "from '@/services/notificationPreferences'", "from '@/lib/supabase'", 'Alert.alert(', 'useFocusEffect(', 'useFocusToast()', 'useLeaderboardNotice(', 'useBadgeRows(engagementEnabled,']) {
      expect(hook, needle).toContain(needle);
    }
  });

  it('the language selector: guard, optimistic change, rollback on error, note after a landed write', () => {
    expect(hook).toContain('if (code === i18n.language || langPending || !userId) return;');
    expect(hook).toContain('void i18n.changeLanguage(code);');
    expect(hook).toMatch(/if \(error\) \{\s*void i18n\.changeLanguage\(previous\);\s*return;\s*\}\s*void noteLanguageSynced\(userId, code\);/);
  });

  it('log out: confirm, then the cache-clearing sequence in order, then sign out', () => {
    expect(hook).toMatch(/Alert\.alert\(t\('profile\.logOutConfirmTitle'\), undefined, \[/);
    expect(hook).toContain("style: 'destructive'");
    expect(hook).toMatch(/clearCachedProgressPayload\(\);\s*void clearShown\(\);\s*void clearBadgesCache\(\);\s*void clearShieldNotices\(\);\s*clearCachedWorkoutPlan\(\);\s*void supabase\.auth\.signOut\(\)/);
  });

  it('the edit save: trim, the 100 character limit, the schema, the row-count check, and the dirty check is the pure rule', () => {
    expect(hook).toContain('const trimmedName = editName.trim();');
    expect(hook).toContain('if (trimmedName.length > 100) {');
    expect(hook).toContain('profileSetupSchema.safeParse({ displayName: trimmedName, photoUrl: nextPhotoUrl })');
    expect(hook).toMatch(/\.update\(\{ display_name: parsed\.data\.displayName, photo_url: parsed\.data\.photoUrl \?\? null \}\)\s*\.eq\('id', userId\)\s*\.select\('id'\)/);
    expect(hook).toContain('if (error || !data || data.length === 0) {');
    expect(hook).toContain('profileEditView({ editing, editName, editPhotoUri, displayName, photoUrl, submitting: editSubmitting })');
    for (const code of [hook, stripComments(source('app/(tabs)/profile.tsx')), ...PROFILE_PIECES.map((file) => stripComments(source(file)))]) {
      expect(code).not.toContain("editName.trim() !== (displayName ?? '')");
    }
  });

  it('the Anonymous toggle: offline and pending refusal, the notice before the write, the pending ref set and cleared, never the preferences write', () => {
    const start = hook.indexOf('async function handleToggleAnonymous');
    const handler = hook.slice(start, hook.indexOf('async function handleRetryNotifications'));
    expect(handler).toContain('if (!current || anonymousPending || !isConnected) return;');
    expect(handler).toContain("decideToggle(nextHidden, current.noticeSeen) === 'openNotice'");
    expect(handler.indexOf("=== 'openNotice'")).toBeLessThan(handler.indexOf('anonymousPendingRef.current = true;'));
    expect(handler.indexOf('anonymousPendingRef.current = true;')).toBeLessThan(handler.indexOf('setLeaderboardVisibility(nextHidden)'));
    expect(handler).toMatch(/finally \{\s*anonymousPendingRef\.current = false;/);
    expect(handler).not.toContain('updateMemberPreferences');
  });

  it('the engagement rows read the device copy first, then the live read, and the settings only when the plan says read', () => {
    const cache = hook.indexOf('readEngagementCache(sessionUserId, gymId).then(');
    const live = hook.indexOf('getMyEngagement().then(');
    expect(cache).toBeGreaterThan(-1);
    expect(live).toBeGreaterThan(cache);
    expect(hook.match(/getMyLeaderboardSettings\(/g)).toHaveLength(1);
    expect(hook).toContain('profileSettingsPlan(gate, myVisitsRowFromCache(deviceCopy))');
    expect(hook).toContain('if (!anonymousPendingRef.current) setLeaderboardSettings(next);');
  });

  it('the three notification switches roll back on a failed write, with their own pending flags and the streak reminder toast timer', () => {
    expect(hook).toContain('if (!ok && mountedRef.current) setQuietGymAlertsOptedOut(previous);');
    expect(hook).toContain('if (!ok && mountedRef.current) setClassReminderOptedOut(previous);');
    expect(hook).toContain('const after = streakReminderAfterToggle(previous, saved);');
    expect(hook).toContain('saveErrorTimerRef.current = setTimeout(() => setSaveErrorToast(null), TOAST_MS);');
    for (const flag of ['quietGymAlertsPending', 'classReminderPending', 'streakReminderPending']) expect(hook, flag).toContain(`set${flag[0].toUpperCase()}${flag.slice(1)}(true)`);
  });

  it('the switches show on while not opted out (checked = !optedOut) in the Notifications piece', () => {
    const piece = stripComments(source('components/profile/ProfileNotifications.tsx'));
    expect(piece).toContain('value={!quietGymAlertsOptedOut}');
    expect(piece).toContain('value={!classReminderOptedOut}');
    expect(piece).toContain('value={streakReminderRow.checked}');
    // Story 36.2 retarget: the pieces draw `SwitchRow`, which sets the accessibility state `checked` from its `value`, so the pin is on the value and on that line.
    expect(stripComments(source('components/ui/SwitchRow.tsx'))).toContain('accessibilityState={{ checked: value, disabled }}');
    expect(piece.match(/<SwitchRow/g)).toHaveLength(3);
  });

  it('the load: the member row tie-break, the PGRST116 no-plan state, the unmount guard', () => {
    expect(hook).toContain("memberResult.error?.code === 'PGRST116'");
    expect(hook).toContain("subscriptionResult.error?.code === 'PGRST116'");
    expect(hook).toMatch(/\.order\('created_at', \{ ascending: false \}\)\s*\.order\('id', \{ ascending: false \}\)/);
    expect(hook).toContain('mountedRef.current = false;');
  });
});

describe('the Profile redesign (Story 36.2)', () => {
  const hook = stripComments(source('hooks/use-profile.ts'));

  it('the hook gained only the named additions: the gym logo from the same read, the streak from the same result, the strip, the offline reason, the version, the permission flag', () => {
    expect(hook).toContain("supabase.from('gyms').select('name, logo_url').single(),");
    expect(hook).toContain('setGymLogoUrl(gymResult.data.logo_url);');
    expect(hook).toContain('if (!cancelled) setStreakWeeks((current) => streakWeeksAfterRead(current, result));');
    expect(hook.match(/getMyEngagement\(/g)).toHaveLength(1);
    expect(hook).toContain('goalDays: weeklyGoal?.currentGoal ?? null,');
    expect(hook).toContain('badgesEarned: badgeRows ? earnedCount(badgeRows) : null,');
    expect(hook).toContain("const anonymousOfflineReason = isConnected ? undefined : t('profile.anonymousOffline');");
    expect(hook).toContain('const version = appVersion();');
    expect(hook).toContain("const photoPermissionDenied = editing && editError === t('onboarding.profile.errorPhotoPermissionDenied');");
    // No new read: the strip reads nothing the screen did not already read, and no push-permission read exists to build the OS note on.
    expect(hook).not.toMatch(/getPermissionsAsync|Notifications\.|requestPermissions/);
  });

  it('the skeleton holds nothing interactive, and it is shown only in place of the content under the title', () => {
    const skeleton = stripComments(source('components/profile/ProfileSkeleton.tsx'));
    expect(skeleton).not.toMatch(/Pressable|Button|ListRow|SwitchRow|SegmentedControl|Input\b|BackControl/);
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
    const identity = stripComments(source('components/profile/ProfileIdentity.tsx'));
    expect(identity).toContain('if (loading) return <ProfileSkeleton />;');
    const screen = stripComments(source('app/(tabs)/profile.tsx'));
    expect(screen.indexOf('profile.title')).toBeLessThan(screen.indexOf('<ProfileIdentity'));
  });

  it('a failed core load is the shared ErrorFace with Try again, inside a polite alert', () => {
    const identity = stripComments(source('components/profile/ProfileIdentity.tsx'));
    expect(identity).toMatch(/<ErrorFace title=\{t\('profile\.errorLoadTitle'\)\} body=\{t\('profile\.errorLoadFailed'\)\} onRetry=\{onRetry\} \/>/);
    // Epic 36 review retarget: the polite alert is the shared LiveAlert (a live region on Android, announce() on iOS), so the screen reader hears it on both platforms.
    expect(identity).toContain('<LiveAlert message={[t(\'profile.errorLoadTitle\'), t(\'profile.errorLoadFailed\')]} role="alert" style={styles.padded}>');
  });

  it('the identity is a photo cover with the 96 pt Avatar over its edge, the name in an uppercase headline header, and the 24 pt outlined gym mark beside the gym name', () => {
    const identity = stripComments(source('components/profile/ProfileIdentity.tsx'));
    expect(identity).toContain('<Avatar name={displayName} photoUri={photoUri} size={96} />');
    expect(identity).toContain('<Text variant="headline" accessibilityRole="header" style={styles.name}>');
    expect(identity).toMatch(/<View style=\{styles\.coverGym\}>\s*<GymLogo uri=\{gymLogoUrl\} size=\{24\} outline \/>\s*<Text variant="body-small-strong" themeColor="textSecondary">\s*\{gymName\}/);
    // Both ways into the edit drawer are named buttons.
    expect(identity).toContain("accessibilityLabel={t('profile.editProfile')} onPress={onStartEdit}");
    expect(identity).toContain("accessibilityLabel={t('profile.changePhoto')} onPress={onStartEdit}");
    const styles = stripComments(source('components/profile/profileStyles.ts'));
    expect(styles).toContain("avatarButton: { alignSelf: 'flex-start', marginTop: -64 }");
    expect(styles).toContain('cover: { height: 200 }');
    expect(styles).toMatch(/coverEdit: \{[^}]*width: 48, height: 48/);
  });

  it('the Anonymous row is a SwitchRow with the offline reason and a link row, and the helper and label are the unchanged view', () => {
    const rows = stripComments(source('components/profile/ProfileTrainingRows.tsx'));
    expect(rows).toContain('disabledReason={anonymousOfflineReason}');
    expect(rows).toContain('label={row.label}');
    expect(rows).toContain('helper={row.helper}');
    expect(rows).toContain('<ProfileMenuRow icon="ranking" title={row.linkLabel} accessibilityRole="link" onPress={onOpenLeaderboard} />');
    expect(rows).not.toMatch(/IconChip|<Switch\b|ThemedText/);
  });

  it('every menu row is the shared one: its glyph in a tinted tile, the role passed through, and nothing of the old row or chip', () => {
    const menu = stripComments(source('components/profile/ProfileMenu.tsx'));
    expect(menu).toContain('<View style={[styles.tile, { backgroundColor: accent.muted }]}>');
    expect(menu).toContain('<Icon name={icon} size="sm" tint={accent.text} />');
    expect(menu).toContain('accessibilityRole={accessibilityRole}');
    expect(menu).toContain('accessibilityLabel={accessibilityLabel}');
    expect(menu).toContain("minHeight: spacingTokens['row-min-height']");
    for (const file of PROFILE_PIECES) expect(stripComments(source(file)), file).not.toMatch(/<ListRow\b|IconChip/);
  });

  it('Edit profile: a bottom drawer that closes like every sheet, a labelled Input, Save pinned at the foot, the permission notice only for the photo-permission line', () => {
    const edit = stripComments(source('components/profile/ProfileEditSection.tsx'));
    expect(edit).toMatch(/<BottomSheet\s+visible=\{visible\}\s+onClose=\{onCancel\}\s+title=\{t\('profile\.editProfile'\)\}\s+closeDisabled=\{submitting\}\s+fullHeight\s+avoidKeyboard/);
    expect(edit).toContain("label={t('onboarding.profile.nameLabel')}");
    expect(edit).toContain('error={photoPermissionDenied ? null : editError}');
    expect(edit).toContain('{photoPermissionDenied && editError ? <PermissionNotice message={editError} /> : null}');
    expect(edit).toMatch(/footer=\{<Button label=\{t\('common\.save'\)\} disabled=\{!canSave\} loading=\{submitting\} onPress=\{onSave\} \/>\}/);
    // Both photo sources are rows (no system alert), and the phone is read as one line that says it cannot be changed.
    expect(edit).toContain("label={t('onboarding.profile.photoSourceTakePhoto')} onPress={() => onPickSource('camera')}");
    expect(edit).toContain("label={t('onboarding.profile.photoSourceChooseFromLibrary')} onPress={() => onPickSource('library')}");
    expect(edit).toContain("accessible accessibilityLabel={`${phone}. ${t('profile.phoneNotEditable')}`}");
    expect(edit).not.toMatch(/Alert\b/);
  });

  it('Preferences: Language keeps its two options and handler, Appearance is the shared control once; Log out is the destructive button', () => {
    const prefs = stripComments(source('components/profile/ProfilePreferences.tsx'));
    expect(prefs).toContain("{ value: 'en', label: t('profile.languageEn') }");
    expect(prefs).toContain("{ value: 'fr', label: t('profile.languageFr') }");
    expect(prefs).toContain('onChange={onChangeLanguage}');
    expect(prefs.match(/<AppearanceControl withDivider \/>/g)).toHaveLength(1);
    expect(prefs.indexOf("t('profile.language')")).toBeLessThan(prefs.indexOf('<AppearanceControl'));
    expect(stripComments(source('components/profile/ProfileLogOutRow.tsx'))).toContain('variant="destructive"');
  });

  it('the first-open notice uses the shared back control and no text arrow, and still only closes', () => {
    const modal = stripComments(source('components/profile/ProfileNoticeModal.tsx'));
    expect(modal).toContain('<BackControl kind="back" onPress={onClose} />');
    expect(modal).not.toContain('←');
    expect(modal).toContain('<LeaderboardNotice inset={false} view={view} onChoose={onChoose} />');
    expect(modal).toContain('presentationStyle="fullScreen"');
  });

  it('the toast is the shared Toast, the version line is omitted when blank, and a language switch re-announces the title', () => {
    expect(stripComments(source('components/profile/ProfileToast.tsx'))).toContain('<Toast message={message} />');
    expect(stripComments(source('components/profile/ProfileVersionLine.tsx'))).toContain("if (version === '') return null;");
    expect(stripComments(source('app/(tabs)/profile.tsx'))).toContain("useAnnounceOnChange(i18n.language, t('profile.title'));");
    expect(stripComments(source('hooks/use-announce-on-change.ts'))).toContain('announcementOnChange(previous.current, key, message)');
  });

  it('the screen title and every section header are headers', () => {
    expect(stripComments(source('app/(tabs)/profile.tsx'))).toContain("<AppHeader title={t('profile.title')} />");
    expect(stripComments(source('components/ladder/AppHeader.tsx'))).toContain('accessibilityRole="header"');
    expect(stripComments(source('components/profile/ProfileMenu.tsx'))).toContain('<SectionHeader title={title} />');
    for (const [file, key] of [
      ['ProfileAccountRows', 'profile.sections.account'],
      ['ProfileTrainingRows', 'engage.profile.section'],
      ['ProfilePreferences', 'profile.sections.preferences'],
      ['ProfileNotifications', 'profile.notifications.title'],
    ] as const) {
      expect(stripComments(source(`components/profile/${file}.tsx`)), file).toContain(`<ProfileMenu title={t('${key}')}>`);
    }
  });
});

describe('the Log entry sheet (Story 36.3)', () => {
  const sheet = stripComments(source('components/LogEntrySheet.tsx'));
  const photo = stripComments(source('components/LogEntryPhotoField.tsx'));

  it('keeps its props and gains only the optional returnFocusRef', () => {
    expect(sheet).toMatch(/export interface LogEntrySheetProps \{\s*visible: boolean;\s*onClose: \(\) => void;\s*onSaved: \(\) => void;\s*returnFocusRef\?: RefObject<HostInstance \| null>;\s*\}/);
    expect(sheet).toContain('export function LogEntrySheet({ visible, onClose, onSaved, returnFocusRef }: LogEntrySheetProps)');
  });

  it('the save logic is the same text: the stable client entry id, the online and offline calls, the "at least one" rule and the picker', () => {
    expect(sheet).toContain('const [clientEntryId, setClientEntryId] = useState(() => Crypto.randomUUID());');
    // The id is regenerated in exactly one place, reset(), which runs only after a successful save (and on Close).
    expect(sheet.match(/setClientEntryId\(Crypto\.randomUUID\(\)\)/g)).toHaveLength(1);
    expect(sheet).toContain('const result = await logProgressEntry(fields, clientEntryId);');
    expect(sheet).toContain('const result = await queueOfflineProgressEntry(fields, clientEntryId);');
    expect(sheet).toContain('if (isConnected) {');
    expect(sheet).toContain('if (!hasAnyField || saving) return;');
    expect(sheet).toContain("note: trimmedNote === '' ? null : trimmedNote,");
    expect(sheet).toContain('onPick={() => openPhotoPicker(handlePickPhoto, t)}');
    for (const key of ['weightKg', 'waistCm', 'chestCm', 'hipsCm', 'armsCm', 'thighsCm']) expect(sheet).toContain(`${key}: decimalForSchema(${key}),`);
    // A save that fails keeps the typed values: reset() is only reached after both branches succeeded.
    expect(sheet.indexOf('reset();\n      onSaved();')).toBeGreaterThan(sheet.indexOf('queueOfflineProgressEntry(fields, clientEntryId)'));
    expect(sheet).toContain('function handleClose() {\n    if (saving) return;\n    reset();\n    onClose();\n  }');
  });

  it('is the shared BottomSheet, full height, above the keyboard, with Close inert while saving, and no Modal of its own', () => {
    expect(sheet).toContain('<BottomSheet');
    for (const prop of ['visible={visible}', 'onClose={handleClose}', "title={t('progress.logEntry.title')}", 'returnFocusRef={returnFocusRef}', 'closeDisabled={saving}', 'fullHeight', 'avoidKeyboard', 'footer={footer}']) {
      expect(sheet, prop).toContain(prop);
    }
    expect(sheet).not.toMatch(/<Modal|SafeAreaView|ScrollView|ThemedText|ThemedView|TextInput\b/);
  });

  it('fields are in order, each a shared Input with its label, the decimal keypad from one place and the measurements under a flush section header', () => {
    expect(sheet.match(/keyboardType="decimal-pad"/g)).toHaveLength(1);
    const order = [
      "numberField('weightKg')",
      "t('progress.screen.measurementsTitle')",
      '{columns === 2',
      "t('progress.logEntry.noteLabel')",
      '<LogEntryPhotoField',
      "t('common.cancel')",
    ].map((needle) => sheet.indexOf(needle));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(sheet).toContain('<SectionHeader title={t(\'progress.screen.measurementsTitle\')} flush />');
    expect(sheet).toContain('const columns = measurementColumns(width, fontScale);');
    expect(sheet).toContain('placeholder={t(\'progress.logEntry.notePlaceholder\')}');
    expect(sheet).toMatch(/<Input\s+label=\{t\('progress\.logEntry\.noteLabel'\)\}[\s\S]*?multiline/);
  });

  it('Save is the primary button in the pinned footer, disabled with its helper, spinning while saving; Cancel is tertiary and ignored while saving', () => {
    expect(sheet).toContain("<Button label={t('progress.logEntry.save')} disabled={!hasAnyField} loading={saving} onPress={handleSave} accessibilityHint={hasAnyField ? undefined : helper} />");
    expect(sheet).toContain("const helper = t('progress.logEntry.saveHelper');");
    expect(sheet).toContain("<Button label={t('common.cancel')} variant=\"tertiary\" disabled={saving} onPress={handleClose} />");
  });

  it('invalid values are checked before anything is sent: the danger error under each field, focus to the first, announced; a failed save is a warning banner with the values kept', () => {
    const save = sheet.slice(sheet.indexOf('async function handleSave()'));
    expect(save.indexOf('invalidEntryFields(')).toBeGreaterThan(-1);
    expect(save.indexOf('invalidEntryFields(')).toBeLessThan(save.indexOf('setSaving(true)'));
    expect(save).toContain('fieldRefs.current[invalid[0]]?.focus();');
    expect(save).toContain("announce(t('progress.logEntry.errorInvalidInput'));");
    expect(sheet).toContain('error={fieldErrors.includes(field) ? invalidMessage : null}');
    expect(sheet).toContain('<Banner tone="warning"');
    expect(sheet).toContain("t('progress.logEntry.errorSaveFailed')");
  });

  it('online it confirms with a toast raised right after onSaved (never while the sheet stays open); offline it raises none', () => {
    expect(sheet).toContain('const toast = useToast();');
    expect(sheet).toContain("if (isConnected) toast.show(t('progress.logEntry.saved'));");
    expect(sheet.indexOf('onSaved();')).toBeLessThan(sheet.indexOf('toast.show('));
    expect(sheet.match(/toast\.show\(/g)).toHaveLength(1);
    // The one shared host is mounted once at the root, above every route and every sheet's owner.
    const layout = stripComments(source('app/_layout.tsx'));
    expect(layout).toContain("import { ToastHost } from '@/components/ui/Toast';");
    expect(layout.match(/<ToastHost>/g)).toHaveLength(1);
    expect(layout.indexOf('<ToastHost>')).toBeLessThan(layout.indexOf('<RootNavigator />'));
  });

  it('the photo field is prop-only, a compact secondary Add photo, a 72 pt thumbnail with two tertiary actions, the shared permission notice and one inline line', () => {
    expect(propOnlyViolations(source('components/LogEntryPhotoField.tsx'))).toEqual([]);
    expect(photo).toContain('variant="secondary" size="compact"');
    expect(photo.match(/variant="tertiary" size="compact"/g)).toHaveLength(2);
    expect(photo).toContain('LOG_ENTRY_PHOTO_SIZE');
    expect(photo).toContain('radiusTokens.sm');
    expect(photo).toContain('<PermissionNotice message={t(LOG_ENTRY_PHOTO_ERROR_KEYS.permission_denied)} />');
    expect(photo).toContain('<Icon name="warning-circle"');
  });

  it('the sheet still calls the same service, photo upload and offline context', () => {
    expect(sheet).toContain("from '@/services/progress'");
    expect(sheet).toContain("from '@/lib/photo-upload'");
    expect(sheet).toContain("from '@/lib/offline-sync-context'");
  });

  it('LogEntrySheet left the hex allowlist (its one red literal is now a token) and the list only shrank', () => {
    const list = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(list).not.toContain('src/components/LogEntrySheet.tsx');
    expect(list.length).toBeLessThanOrEqual(15);
  });

  it('the hosts keep their props: Profile and Progress pass visible, onClose and onSaved, and Progress also returns focus to its Log control', () => {
    expect(stripComments(source('app/(tabs)/profile.tsx'))).toContain('<LogEntrySheet visible={profile.logEntrySheetVisible} onClose={profile.closeLogEntry} onSaved={profile.closeLogEntry} />');
    const progress = stripComments(source('app/progress/index.tsx'));
    expect(progress).toContain('returnFocusRef={logButtonRef}');
    // Story 36.5 retarget: the one ref now reaches the two openers through their props (the weight block's `logRef`, the empty state's `actionRef`), not a bare `ref=`.
    expect(progress).toContain('logRef={logButtonRef}');
    expect(progress).toContain('actionRef={logButtonRef}');
    expect(progress).toContain('onSaved={handleEntrySaved}');
  });

  it('the scanners see what they look for in the sheet (positive controls)', () => {
    expect(hexLiterals("color: '#F87171'")).toHaveLength(1);
    expect(propOnlyViolations("import { logProgressEntry } from '@/services/progress';")).toEqual(['forbidden import']);
  });
});

describe('the Progress pure view logic (Story 36.4)', () => {
  const view = stripComments(source('lib/progressView.ts'));
  const screen = stripComments(source('app/progress/index.tsx'));

  it('is pure: no React, react-native, expo, supabase, offline context or theme import, and a service only as a type', () => {
    const imports = [...view.matchAll(/^import\s+(?:type\s+)?[^;]*?from\s+['"]([^'"]+)['"]/gm)].map((m) => m[0]);
    // Ladder look (2026-12-06): the hero helper writes the weight and the change through the pure formatters of `lib/progressFormat.ts`.
    expect(imports).toEqual(["import { formatDelta, formatMeasurement } from '@/lib/progressFormat'", "import type { ProgressEntryRow, ProgressScreenData } from '@/services/progress'"]);
    expect(view).not.toMatch(/\bfetch\s*\(|\bsupabase\b|useState|useEffect|StyleSheet|\bconsole\./);
  });

  it('holds the moved definitions as the same text', () => {
    expect(view).toContain("export const CHART_HEIGHT = 160;");
    expect(view).toContain("export const CHART_PADDING = 16;");
    // Story 36.5 retarget: `formatChartDate` and its one raw date call are gone (the dates are `formatShortDate`); the pin now says so instead of pinning the call.
    expect(view).not.toMatch(/formatChartDate|toLocaleDateString|Intl\./);
    expect(view).toContain('if (weightEntries.length < 2) return { path: \'\', points: [] };');
    expect(view).toContain('x: CHART_PADDING + ((times[index] - minTime) / timeSpan) * innerWidth,');
    expect(view).toContain('y: CHART_PADDING + innerHeight - ((entry.weightKg - minWeight) / weightSpan) * innerHeight,');
    expect(view).toContain("const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');");
    expect(view).toContain('if (values.length < 2) continue;');
    expect(view).toContain('rows.push({ key: field.key, label: t(field.labelKey), latest, delta: latest - previous });');
    expect(view).toContain('const baselineWeight = startingWeightKg ?? (weightEntries.length > 0 ? weightEntries[0].weightKg : null);');
  });

  it('the delta rule returns a role name, never a colour, and has no danger branch', () => {
    const rule = view.slice(view.indexOf('export function resolveDeltaColor'), view.indexOf('export interface WeightSummary'));
    expect(rule).toContain("): DeltaRole {");
    expect(rule).toContain("if (goal === 'lose_weight') return deltaKg < 0 ? 'success' : 'neutral';");
    expect(rule).toContain("if (goal === 'build_muscle') return deltaKg > 0 ? 'success' : 'neutral';");
    expect(view).toContain("export type DeltaRole = 'success' | 'neutral';");
    expect(hexLiterals(view)).toEqual([]);
    expect(view).not.toMatch(/danger|STATUS_COLORS|colors\./);
  });

  it('the screen imports the helpers and no longer defines them', () => {
    expect(screen).toMatch(/import \{[^}]*\bbuildWeightChartGeometry\b[^}]*\} from '@\/lib\/progressView';/);
    for (const name of ['MEASUREMENT_FIELDS', 'CHART_PADDING', 'formatChartDate', 'buildWeightChartGeometry', 'buildMeasurementRows', 'resolveDeltaColor', 'summarizeWeight']) {
      expect(screen, name).not.toMatch(new RegExp(`(?:function|const|interface)\\s+${name}\\b`));
    }
    expect(screen).not.toMatch(/\.toLocaleDateString|\.toFixed\(|weightEntries/);
  });

  it('the screen maps the role to the same status tokens it read before: green toward the goal, the quiet grey otherwise', () => {
    // Story 36.5 retarget: the role still decides the colour, now read by `ProgressWeightBlock` as `colors.status[role].text` (success and neutral are status roles: the same two
    // tokens `STATUS_COLORS.active` and `STATUS_COLORS.no_plan` resolve to), and the screen passes the role the 36.4 rule returned.
    // Ladder look (2026-12-06): `progressHero` returns the role the 36.4 rule gives (with no change line for a single weight and no starting weight), and the hero card reads it.
    expect(screen).toContain('const hero = progressHero(entries, screenData?.startingWeightKg, screenData?.goal ?? null, i18n.language, t);');
    expect(view).toContain('deltaRole: resolveDeltaColor(goal, deltaKg)');
    expect(stripComments(source('components/progress/ProgressWeightBlock.tsx'))).toContain('colors.status[hero.deltaRole].text');
    expect(STATE_ROLE.active).toBe('success');
    expect(STATE_ROLE.no_plan).toBe('neutral');
  });

  it('the screen data flow is the same text: member lookup, cache fallback, request-id guard, refetch on focus, point reset and signed photo URLs', () => {
    for (const line of [
      'const requestId = ++requestIdRef.current;',
      'const isCurrent = () => requestIdRef.current === requestId;',
      'member = await getCurrentMember(userId);',
      'const cached = getCachedProgressPayload(member.memberId);',
      'const { data } = await loadProgressScreenData(member.memberId);',
      'const cached = member ? getCachedProgressPayload(member.memberId) : null;',
      'useFocusEffect(',
      'void loadScreen();',
      'if (prevScreenData !== screenData) {',
      'setSelectedPointIndex(null);',
      // Epic 36 review retarget: a photo that failed to sign (or whose image failed) is not asked for again until the next reload.
      'const missing = screenData.photos.filter((photo) => !(photo.id in photoSignedUrls) && !failedPhotoIds.has(photo.id));',
      'missing.map(async (photo) => [photo.id, await getProgressPhotoSignedUrl(photo.photoPath)] as const),',
      "router.push('/progress/entries')",
    ]) {
      expect(screen, line).toContain(line);
    }
  });

  it('the scanners see what they look for in the module (positive controls)', () => {
    expect(hexLiterals("const quiet = '#9CA3AF';")).toHaveLength(1);
    expect(literalSentences("const label = 'Since the start';")).toHaveLength(1);
  });
});

describe('the Progress redesign (Story 36.5)', () => {
  const screen = stripComments(source('app/progress/index.tsx'));
  const chart = stripComments(source('components/WeightChart.tsx'));
  const weightBlock = stripComments(source('components/progress/ProgressWeightBlock.tsx'));
  const photos = stripComments(source('components/progress/ProgressPhotos.tsx'));
  const skeleton = stripComments(source('components/progress/ProgressSkeleton.tsx'));
  const en = JSON.parse(source('locales/en.json')) as { progress: { screen: Record<string, string> } };
  const fr = JSON.parse(source('locales/fr.json')) as { progress: { screen: Record<string, string> } };

  it('components/progress holds exactly the listed files, so a new piece cannot skip the scans', () => {
    expect(readdirSync(path('components/progress')).sort()).toEqual(PROGRESS_PIECES.map((file) => file.replace('components/progress/', '')).sort());
  });

  it.each([...PROGRESS_PIECES, 'components/WeightChart.tsx'])('%s imports no service, supabase, router, offline context or data hook and fetches nothing', (file) => {
    expect(propOnlyViolations(source(file))).toEqual([]);
  });

  it('the screen composes the pieces and draws nothing itself: no StyleSheet, spinner, Pressable, emoji or old building block', () => {
    for (const name of ['ProgressWeightBlock', 'WeightChart', 'ProgressMeasurements', 'ProgressPhotos', 'ProgressSkeleton', 'EmptyState', 'ErrorFace', 'RefreshRow', 'AppHeader']) {
      expect(screen.match(new RegExp(`<${name}\\b`, 'g')), name).toHaveLength(1);
    }
    expect(screen).not.toMatch(/StyleSheet\.create|ActivityIndicator|<Pressable|ThemedText|ThemedView|getContrastTextColor|STATUS_COLORS/);
    expect(source('app/progress/index.tsx')).not.toMatch(/⚠|🔒|⚠|🔒/);
    expect(hexLiterals(source('app/progress/index.tsx'))).toEqual([]);
    for (const literal of ['#F87171', '#3A2A12', '#5C4420', '#FBBF24']) expect(source('app/progress/index.tsx')).not.toContain(literal);
  });

  it('keeps the back handler, the entries route, the photo route and its params, and the accent provider as the same text', () => {
    expect(screen).toContain("onBack={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}");
    expect(screen).toContain("router.push('/progress/entries')");
    // Story 36.6 retarget: the push gains the optional `loggedAt` param (the three original params keep their shape; the viewer's date label); pinned in 'the Progress entries
    // and photo viewer' block below.
    expect(screen).toContain("router.push({ pathname: '/progress/photo/[id]', params: { id, photoPath, sharedWithCoach: shared ? '1' : '0', loggedAt } })");
    expect(screen).toContain('<GymAccentColorProvider>');
    expect(screen).not.toContain('BottomTabInset');
  });

  it('the title row is outside the skeleton: the back control comes before the scroll content and the skeleton piece holds no control', () => {
    expect(screen.indexOf('<AppHeader')).toBeLessThan(screen.indexOf('<ScrollView'));
    expect(screen.indexOf('<ScrollView')).toBeLessThan(screen.indexOf('<ProgressSkeleton'));
    expect(skeleton).not.toMatch(/AppHeader|BackControl|Button|Pressable|onPress/);
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
  });

  it('chooses its face with the shared screen-state rule, and a retry keeps the error face up', () => {
    expect(screen).toContain("from '@/lib/screenState'");
    expect(screen).toContain('screenStateOf({ loading, hasLoadedOnce: screenData !== null, hasData: entries.length > 0, error: loadError, offline: !isConnected, retrying })');
    expect(screen).toContain('retrying={retrying}');
  });

  it('has pull to refresh and the visible Refresh row on the same load', () => {
    expect(screen).toContain('<RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />');
    expect(screen).toContain('<RefreshRow updatedAt={updatedAt} onRefresh={() => void handleRefresh()} refreshing={refreshing} />');
    expect(screen).toContain('setUpdatedAt(Date.now());');
  });

  it('the pending-sync and cached banners are the shared warning Banner', () => {
    expect(screen).toContain('<Banner tone="warning" message={t(\'progress.screen.offlineSyncPending\')} />');
    expect(screen).toContain('<Banner tone="warning" message={t(\'progress.screen.showingCachedData\')} />');
  });

  it('the empty state is the shared EmptyState with the 48 pt glyph variant (no image licensed yet) and Log as its one action, whose ref the sheet returns focus to', () => {
    expect(screen).toContain('icon="chart-line"');
    expect(screen).toContain("action={{ label: t('progress.screen.logAction'), onPress: openLog }}");
    expect(screen).toContain('actionRef={logButtonRef}');
    expect(screen).not.toContain('image=');
  });

  it('the weight card (Ladder look): a plain surface card, the current weight at hero-numeral, the delta in the status text of its role (never danger), Log the one compact pill with the ref', () => {
    expect(weightBlock).toContain('<Card style={styles.heroCard}>');
    expect(weightBlock).not.toMatch(/PhotoCard|PHOTOS/);
    expect(weightBlock).toContain('<Text variant="hero-numeral">{hero.weight}</Text>');
    expect(weightBlock).toContain('colors.status[hero.deltaRole].text');
    expect(weightBlock).toContain('<PillButton ref={logRef} size="compact" label={logLabel} onPress={onLog} />');
    expect(weightBlock).not.toMatch(/danger|warning|variant="(secondary|tertiary|destructive)"/);
    // The text is one accessible element that does not wrap the pill, so Log stays its own control.
    expect(weightBlock).toContain('<View accessible accessibilityLabel={hero.spoken}');
    expect(weightBlock.match(/\baccessible\b/g)).toHaveLength(1);
    // The pill sits in the label line, outside the accessible group; the drawn label is hidden from assistive technology (the group's spoken label starts with it).
    expect(weightBlock.indexOf('<PillButton')).toBeLessThan(weightBlock.indexOf('accessibilityLabel={hero.spoken}'));
    expect(weightBlock).toContain('accessibilityElementsHidden importantForAccessibility="no-hide-descendants"');
  });

  it('Log drops under the weight above 130% font scale', () => {
    expect(screen).toContain('stacked={progressHeaderStacks(fontScale)}');
    expect(screen).toContain('useWindowDimensions');
  });

  it('the chart is the DESIGN weight-chart: svg, 2.5 round line, 8 pt dots, border gridlines, caption axis labels, inverse-surface tooltip, one touch target, one sentence', () => {
    expect(chart).toContain("from 'react-native-svg'");
    expect(chart).toContain('const LINE_WIDTH = 2.5;');
    expect(chart).toContain('strokeLinejoin="round" strokeLinecap="round"');
    expect(chart).toContain('const DOT = 4;');
    expect(chart).toContain('stroke={colors.border}');
    expect(chart).toContain('backgroundColor: colors.inverseSurface');
    expect(chart).toContain('color: colors.inverseText');
    expect(chart).toContain('<Text variant="body-small"');
    expect(chart.match(/variant="caption" themeColor="textSecondary"/g)).toHaveLength(4);
    expect(chart).toContain('nearestPointIndex(points, event.nativeEvent.locationX)');
    expect(chart).toContain('accessibilityRole="image" accessibilityLabel={accessibilityLabel}');
    // One handler for the whole plot, none per dot: a long history costs nothing extra to tap.
    expect(chart.match(/onPress=/g)).toHaveLength(1);
    expect(chart.match(/importantForAccessibility="no-hide-descendants"/g)).toHaveLength(2);
    expect(chart).toContain('pointerEvents="none"');
  });

  it('the chart sentence, the axis, the tooltip and the dates come from the pure rules and the locale formatters, with the app language at every call', () => {
    expect(screen).toContain("t('progress.screen.chartLabel'");
    expect(screen).toContain("t('progress.screen.chartPoint'");
    expect(screen).toMatch(/formatShortDate\(chartSummary\.firstAt, i18n\.language\)/);
    expect(screen).toMatch(/formatDecimal\(chartSummary\.highest, i18n\.language\)/);
    expect(screen).toContain('summarizeChart(entries)');
    expect(screen).toContain('useMemo(() => buildWeightChartGeometry(entries, chartWidth || 300), [entries, chartWidth])');
    expect(screen).not.toMatch(/toFixed\(|toLocaleDateString|formatChartDate/);
  });

  it('under two weights the existing chart-empty line replaces the chart', () => {
    expect(screen).toContain('chartPoints.length > 0 && chartAxis ?');
    expect(screen).toContain("t('progress.screen.chartEmptyState')");
  });

  it('measurements are divided ListRows in one GroupCard under a SectionHeader, the change never given a status colour', () => {
    const measurements = stripComments(source('components/progress/ProgressMeasurements.tsx'));
    expect(measurements).toContain('<SectionHeader title={title} />');
    expect(measurements).toContain('<GroupCard>');
    // Epic 36 review retarget: the row gains one explicit spoken label (value first, then the change); everything else on the row is the same text.
    expect(measurements).toContain('<ListRow key={row.key} inCard title={row.label} value={row.value} meta={row.delta ?? undefined} accessibilityLabel={row.spoken} divider={index < rows.length - 1} />');
    expect(measurements).not.toMatch(/colors\.|status|danger/);
    expect(measurements).toContain('if (rows.length === 0) return null;');
  });

  it('photos: 72 pt sm-radius thumbnails, a lock-simple badge at the end corner when private, Phosphor loading and failure glyphs, each labelled, handlers stable', () => {
    expect(photos).toContain('const THUMB = 72;');
    expect(photos).toContain('borderRadius: radiusTokens.sm');
    expect(photos).toContain('top: 4, end: 4');
    expect(photos).toContain('name="lock-simple"');
    expect(photos).toContain('name="camera"');
    expect(photos).toContain('name="warning-circle"');
    expect(photos).toContain('accessibilityLabel={label}');
    expect(photos).toContain('const ProgressPhotoThumb = memo(');
    expect(photos).toContain("state === 'loading'");
    expect(photos).toContain("state === 'failed'");
  });

  it('every thumbnail label carries its date and, when private or failed, says so (the label replaces the children for a screen reader)', () => {
    expect(screen).toContain("t(`progress.screen.${key}`, { date })");
    for (const key of ['photoLabel', 'photoLabelPrivate', 'photoLabelFailed', 'photoLabelPrivateFailed']) {
      expect(en.progress.screen[key], key).toContain('{{date}}');
      expect(fr.progress.screen[key], key).toContain('{{date}}');
    }
    expect(en.progress.screen.photoLabelPrivate).toMatch(/not shared/);
    expect(en.progress.screen.photoLabel).not.toMatch(/not shared/);
  });

  it('the new keys exist in English and French with the same placeholders, and the two reworded ones lost their plus and parentheses', () => {
    for (const key of ['emptyTitle', 'errorLoadTitle', 'chartLabel', 'chartPoint', 'photoLabel', 'photoLabelPrivate', 'photoLabelFailed', 'photoLabelPrivateFailed', 'logAction', 'sinceStart']) {
      expect(en.progress.screen[key], `en ${key}`).toBeTruthy();
      expect(fr.progress.screen[key], `fr ${key}`).toBeTruthy();
      const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
      expect(holes(fr.progress.screen[key]), key).toEqual(holes(en.progress.screen[key]));
    }
    expect(en.progress.screen.logAction).toBe('Log');
    expect(fr.progress.screen.logAction).not.toContain('+');
    expect(en.progress.screen.sinceStart).not.toMatch(/[()]/);
    expect(fr.progress.screen.sinceStart).not.toMatch(/[()]/);
  });

  it('the Progress screen left the hex allowlist (15 to 14) and the list only shrank', () => {
    const list = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(list).not.toContain('src/app/progress/index.tsx');
    expect(list.length).toBeLessThanOrEqual(14);
  });

  it('the shared additions are additive: Button takes a ref, EmptyState an actionRef passed to its Button', () => {
    expect(source('components/ui/Button.tsx')).toContain('ref?: Ref<HostInstance>;');
    expect(source('components/ui/EmptyState.tsx')).toContain('actionRef?: Ref<HostInstance>;');
    expect(source('components/ui/EmptyState.tsx')).toContain('<Button ref={actionRef} label={action.label} variant="secondary" onPress={action.onPress} />');
  });

  it('the one raw date call of the screen is gone', () => {
    expect(stripComments(source('lib/progressView.ts'))).not.toMatch(/toLocale|Intl\./);
  });
});

describe('the Progress entries and photo viewer (Story 36.6)', () => {
  const entries = stripComments(source('app/progress/entries.tsx'));
  const viewer = stripComments(source('app/progress/photo/[id].tsx'));
  const row = stripComments(source('components/progress/ProgressEntryListRow.tsx'));
  const frame = stripComments(source('components/progress/ProgressPhotoFrame.tsx'));
  const skeleton = stripComments(source('components/progress/ProgressEntriesSkeleton.tsx'));
  const view = stripComments(source('lib/progressEntriesView.ts'));
  const en = JSON.parse(source('locales/en.json')) as { progress: { entries: Record<string, string>; photoDetail: Record<string, string> } };
  const fr = JSON.parse(source('locales/fr.json')) as { progress: { entries: Record<string, string>; photoDetail: Record<string, string> } };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it('the pure rules are pure: one type import, no React, theme, service, Intl or raw date call', () => {
    // Ladder look (2026-12-06): the hero helper writes its two dates through the locale formatter.
    expect([...view.matchAll(/^import .*$/gm)].map((m) => m[0])).toEqual(["import { groupByMonth } from '@/lib/historyView';", "import { formatShortDate } from '@/lib/localeFormat';", "import type { ProgressEntryRow } from '@/services/progress';"]);
    expect(view).not.toMatch(/react|useTheme|toLocale|Intl\./);
  });

  it.each(['app/progress/entries.tsx', 'app/progress/photo/[id].tsx'])('%s holds no old building block, emoji, hex literal or physical side', (file) => {
    const code = stripComments(source(file));
    expect(code).not.toMatch(/StyleSheet\.create|ThemedText|ThemedView|<Pressable|toLocaleDateString|toFixed\(/);
    expect(source(file)).not.toMatch(/←|⚠|🔒/);
    expect(hexLiterals(source(file))).toEqual([]);
    expect(source(file)).not.toContain('#F87171');
    expect(physicalSides(source(file))).toEqual([]);
  });

  it('the entries screen composes the pieces and draws nothing itself', () => {
    for (const name of ['ProgressEntryListRow', 'ProgressEntriesHero', 'ProgressEntriesSkeleton', 'EmptyState', 'ErrorFace', 'RefreshRow', 'AppHeader', 'Banner']) {
      expect(entries.match(new RegExp(`<${name}\\b`, 'g')), name).toHaveLength(1);
    }
    expect(entries).not.toMatch(/ActivityIndicator|function summarizeEntry|function formatEntryDate/);
  });

  it('keeps the load flow, the cache rule and the request-id guard as the same text', () => {
    for (const line of [
      'const requestId = ++requestIdRef.current;',
      'const isCurrent = () => requestIdRef.current === requestId;',
      'const { data: sessionData } = await supabase.auth.getSession();',
      'const member = await getCurrentMember(userId);',
      'if (!isConnected) {',
      'const cached = getCachedProgressPayload(member.memberId);',
      'const { data } = await loadProgressScreenData(member.memberId);',
      'if (!isCurrent()) return;',
    ]) {
      expect(entries, line).toContain(line);
    }
    expect(entries).toContain('void loadEntries();');
  });

  it('keeps the delete flow as the same text: the guard, the destructive confirm, the soft delete, the local filter and the error alert', () => {
    expect(entries).toContain('if (!isConnected || deletingId) return;');
    expect(entries).toContain("Alert.alert(t('progress.entries.deleteConfirmTitle'), t('progress.entries.deleteConfirmBody'), [");
    expect(entries).toContain("text: t('progress.entries.deleteConfirmAction'),\n          style: 'destructive',");
    expect(entries).toContain("{ text: t('common.cancel'), style: 'cancel' },");
    expect(entries).toContain('const { error } = await deleteProgressEntry(entryId);');
    expect(entries).toContain("Alert.alert(t('progress.entries.deleteErrorTitle'), t('progress.entries.deleteErrorBody'));");
    expect(entries).toContain('setEntries((prev) => prev.filter((entry) => entry.id !== entryId))');
    expect(entries).not.toMatch(/permanent/i);
  });

  it('keeps the newest-first order, the field names and the back fallback; the dates are formatShortDate with the app language', () => {
    expect(entries).toContain('entriesNewestFirst(entries)');
    expect(entries).toContain('summarizeEntry(entry, t)');
    expect(entries).toContain("onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))}");
    expect(entries).toContain('formatShortDate(entry.loggedAt, i18n.language)');
    expect(view).toContain('return [...entries].reverse();');
    expect(view).toContain("if (entry.note != null) parts.push(t('progress.entries.fieldNote'));");
    expect(entries).not.toContain('BottomTabInset');
  });

  it('every row reads its Delete state from the pure rule, so offline and another delete both disable it, and Delete is the compact destructive pill with its own spoken label', () => {
    expect(entries).toContain('state={deleteStateOf({ isConnected, deletingId, rowId: item.id })}');
    expect(entries).toContain('onDelete={handleDeletePress}');
    // The pill's own rules (48 touch target, danger outline, busy and disabled states) are pinned in `ladderCards.source.test.ts`; the row passes the visible word and the dated spoken label.
    expect(row).toContain('<PillButton size="compact" destructive label={deleteText} accessibilityLabel={deleteLabel}');
    expect(row).toContain("loading={state === 'deleting'}");
    expect(row).toContain("disabled={state === 'disabled'}");
    expect(row).not.toMatch(/backgroundColor|borderWidth|<Pressable/);
  });

  it('the row is one memoised in-card ListRow with a stable handler, and it stacks Delete above 130% font scale', () => {
    expect(row).toContain('export const ProgressEntryListRow = memo(');
    expect(row).toContain('<ListRow\n      inCard');
    expect(row).toContain('stackTrailing={stacked}');
    // The row itself is not pressable: only the pill after `trailing=` has an `onPress`.
    expect(row.slice(row.indexOf('<ListRow'), row.indexOf('trailing='))).not.toContain('onPress');
    expect(row).toContain('useCallback(() => onDelete(id), [onDelete, id])');
    expect(entries).toContain('stacked={stacked}');
    expect(entries).toContain('const stacked = entryRowStacks(fontScale);');
    expect(entries).toContain('useWindowDimensions');
  });

  it('chooses its face with the shared screen-state rule; a retry keeps the error face up; later loads keep the rows', () => {
    expect(entries).toContain("from '@/lib/screenState'");
    expect(entries).toContain('screenStateOf({ loading, hasLoadedOnce, hasData: entries.length > 0, error: loadError, offline: !isConnected, retrying })');
    expect(entries).toContain('retrying={retrying}');
    expect(entries).toContain('setHasLoadedOnce(true);');
  });

  it('has pull to refresh and the visible Refresh row on the same load', () => {
    expect(entries).toContain('<RefreshControl refreshing={refreshing} onRefresh={() => void loadEntries(true)} />');
    expect(entries).toContain('<RefreshRow updatedAt={updatedAt} onRefresh={() => void loadEntries(true)} refreshing={refreshing} />');
    expect(entries).toContain('setUpdatedAt(Date.now());');
  });

  it('the title row is the shared header bar outside the skeleton, the summary is a plural, and the connectivity line is the shared warning Banner', () => {
    expect(entries).toContain("<AppHeader title={t('progress.entries.title')} onBack=");
    expect(entries.indexOf('<AppHeader')).toBeLessThan(entries.indexOf('<ProgressEntriesSkeleton'));
    expect(entries.indexOf('<AppHeader')).toBeLessThan(entries.indexOf('<SectionList'));
    // Ladder look (2026-12-06): the summary plural is in the hero helper and the list opens on its card; a month is one card of rows.
    expect(view).toContain("t('progress.entries.summary', { count })");
    expect(entries).toContain("const header = state === 'content' ? <ProgressEntriesHero hero={hero} /> : undefined;");
    expect(entries).toContain('entriesByMonth(sortedEntries, rows, i18n.language)');
    expect(view).toContain('data: [section.data] as const');
    expect(entries).toContain('<GroupCard>');
    expect(entries).toContain("<Banner tone=\"warning\" message={t('progress.entries.requiresConnectivity')} />");
    expect(skeleton).not.toMatch(/AppHeader|BackControl|Button|Pressable|onPress|Banner/);
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
  });

  it('the empty list is the glyph EmptyState with the existing sentence and no image', () => {
    expect(entries).toContain('<EmptyState icon="chart-line" title={t(\'progress.entries.emptyTitle\')} body={t(\'progress.entries.empty\')} />');
    expect(entries).not.toContain('image=');
  });

  it('the viewer composes the frame and the shared SwitchRow, reads no connectivity (follow-up recorded) and keeps the back fallback', () => {
    expect(viewer.match(/<ProgressPhotoFrame\b/g)).toHaveLength(1);
    expect(viewer.match(/<SwitchRow\b/g)).toHaveLength(1);
    expect(viewer.match(/<AppHeader\b/g)).toHaveLength(1);
    expect(viewer).not.toMatch(/ActivityIndicator|<Image\b|<Switch\b|useOfflineSync/);
    expect(viewer).toContain("onBack={() => (router.canGoBack() ? router.back() : router.replace('/progress'))}");
    expect(viewer).not.toContain('BottomTabInset');
  });

  it('the viewer keeps the sharing logic as the same text: private default, optimistic flip, pending guard, revert on failure, one write', () => {
    for (const line of [
      "const [shared, setShared] = useState(sharedWithCoach === '1');",
      'if (togglePending || !id) return;',
      'const previous = shared;',
      'setShared(!previous);',
      'const { error } = await setProgressPhotoSharing(id, !previous);',
      'if (error && mountedRef.current) {',
      'setShared(previous);',
      'setToggleError(true);',
    ]) {
      expect(viewer, line).toContain(line);
    }
    expect(viewer.match(/setProgressPhotoSharing\(/g)).toHaveLength(1);
    expect(viewer).toContain('disabled={togglePending}');
    expect(viewer).toContain("helper={t('progress.photoDetail.shareDescription')}");
  });

  it('the viewer keeps the signed URL handling and never persists or logs it', () => {
    expect(viewer).toContain('getProgressPhotoSignedUrl(photoPath)');
    expect(viewer).toContain('if (cancelled) return;');
    expect(viewer).toContain('if (!photoPath) {');
    expect(viewer.match(/getProgressPhotoSignedUrl\(/g)).toHaveLength(1);
    expect(viewer).not.toMatch(/console\.|AsyncStorage|SecureStore|setItem|Sentry|analytics/i);
    expect(frame).not.toMatch(/console\.|AsyncStorage|SecureStore|setItem|Sentry|analytics/i);
  });

  it('the photo is contained on surface in a box of the full width and at most 60% of the window, with a framed 24 pt spinner and the failure line in the same box', () => {
    expect(viewer).toContain('height={photoBoxHeight(windowHeight)}');
    expect(frame).toContain('resizeMode="contain"');
    expect(frame).toContain('backgroundColor: colors.surface');
    expect(frame).toContain("width: '100%'");
    expect(frame).toContain('borderRadius: radiusTokens.lg');
    expect(frame.match(/<ActivityIndicator/g)).toHaveLength(1);
    expect(frame).toContain("Platform.OS === 'android' ? 24 : 'small'");
    expect(frame).toContain('color={colors.textSecondary}');
    expect(frame).toContain('accessibilityRole="image" accessibilityLabel={label}');
    expect(frame).toContain("state === 'failed'");
    expect(viewer.indexOf('<AppHeader')).toBeLessThan(viewer.indexOf('<ProgressPhotoFrame'));
    expect(viewer).toContain('<ScrollView');
  });

  it('the toggle failure is a danger-text line with a glyph under the row, announced politely', () => {
    expect(viewer).toContain('toggleError ? (');
    expect(viewer).toContain('name="warning-circle" size="sm" color="status-danger-text"');
    expect(viewer).toContain('colors.status.danger.text');
    expect(viewer).toContain("t('progress.photoDetail.errorToggleFailed')");
    // Epic 36 review retarget: the polite alert is the shared LiveAlert (Android live region, iOS announce()).
    expect(viewer).toContain('<LiveAlert message={t(\'progress.photoDetail.errorToggleFailed\')} role="alert" style={styles.viewerError}>');
  });

  it('the grid hands the viewer the optional loggedAt (the entry date) next to the three original params, and the viewer works without it', () => {
    const photos = stripComments(source('components/progress/ProgressPhotos.tsx'));
    const grid = stripComments(source('app/progress/index.tsx'));
    expect(grid).toContain("params: { id, photoPath, sharedWithCoach: shared ? '1' : '0', loggedAt }");
    expect(grid).toContain('loggedAt,');
    expect(photos).toContain('onOpen(id, photoPath, shared, loggedAt)');
    expect(viewer).toContain('loggedAt?: string;');
    expect(viewer).toContain('validLoggedAt(loggedAt)');
    expect(viewer).toContain("t('progress.photoDetail.photoLabelUndated')");
    expect(viewer).toContain('formatShortDate(photoDate, i18n.language)');
  });

  it('the new keys exist in English and French with the same placeholders, the plural has its two forms, and the reworded one lost its first sentence', () => {
    for (const key of ['summary_one', 'summary_other', 'emptyTitle', 'errorLoadTitle', 'deleteLabel', 'errorLoadFailed']) {
      expect(en.progress.entries[key], `en entries ${key}`).toBeTruthy();
      expect(fr.progress.entries[key], `fr entries ${key}`).toBeTruthy();
      expect(holes(fr.progress.entries[key]), key).toEqual(holes(en.progress.entries[key]));
    }
    for (const key of ['title', 'photoLabel', 'photoLabelUndated']) {
      expect(en.progress.photoDetail[key], `en photoDetail ${key}`).toBeTruthy();
      expect(fr.progress.photoDetail[key], `fr photoDetail ${key}`).toBeTruthy();
      expect(holes(fr.progress.photoDetail[key]), key).toEqual(holes(en.progress.photoDetail[key]));
    }
    expect(holes(en.progress.entries.summary_one)).toEqual(['count']);
    expect(en.progress.entries.deleteLabel).toContain('{{date}}');
    expect(en.progress.photoDetail.photoLabel).toContain('{{date}}');
    expect(en.progress.entries.errorLoadFailed).not.toMatch(/Couldn't load/);
    expect(fr.progress.entries.errorLoadFailed).not.toMatch(/Impossible de charger/);
    expect(en.progress.entries.summary_one).toMatch(/newest first/);
    expect(JSON.stringify(en.progress.entries)).not.toMatch(/permanent/i);
  });

  it('both screens left the hex allowlist (14 to 12) and the list only shrank', () => {
    const list = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(list).not.toContain('src/app/progress/entries.tsx');
    expect(list).not.toContain('src/app/progress/photo/[id].tsx');
    expect(list.length).toBeLessThanOrEqual(12);
  });
});


describe('the Workout plan (Story 36.7)', () => {
  const screen = stripComments(source('app/workout-plan.tsx'));
  const row = stripComments(source('components/workout/WorkoutExerciseRow.tsx'));
  const hero = stripComments(source('components/workout/WorkoutHero.tsx'));
  const skeleton = stripComments(source('components/workout/WorkoutPlanSkeleton.tsx'));
  const view = stripComments(source('lib/workoutPlanView.ts'));
  const en = JSON.parse(source('locales/en.json')) as { workoutPlan: { screen: Record<string, string> } };
  const fr = JSON.parse(source('locales/fr.json')) as { workoutPlan: { screen: Record<string, string> } };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it('the pure rules are pure: imports only the locale formatter and a type, no React, theme, service, Intl or raw date call', () => {
    expect([...view.matchAll(/^import .*$/gm)].map((m) => m[0])).toEqual([
      "import { formatNumberWithLocale, formatShortDate, intlLocale } from '@/lib/localeFormat';",
      "import type { WorkoutPlanExerciseRow } from '@/services/workoutPlan';",
    ]);
    expect(view).not.toMatch(/react|useTheme|toLocale|Intl\./);
  });

  it('holds no old building block, emoji, hex literal (the two literals are gone), raw date call or physical side', () => {
    expect(screen).not.toMatch(/StyleSheet\.create|ThemedText|ThemedView|<Pressable|<Card\b|ActivityIndicator|formatWithLocale|toLocaleDateString|toFixed\(/);
    expect(source('app/workout-plan.tsx')).not.toMatch(/←|⚠|✓/);
    expect(source('app/workout-plan.tsx')).not.toMatch(/#F87171|#10B981/);
    expect(hexLiterals(source('app/workout-plan.tsx'))).toEqual([]);
    expect(physicalSides(source('app/workout-plan.tsx'))).toEqual([]);
    expect(screen).not.toContain('BottomTabInset');
  });

  it('components/workout holds exactly the listed files and each is prop-only', () => {
    expect(readdirSync(path('components/workout')).sort()).toEqual(WORKOUT_PIECES.map((file) => file.replace('components/workout/', '')).sort());
    for (const file of WORKOUT_PIECES) expect(propOnlyViolations(source(file)), file).toEqual([]);
  });

  // UX-DR208, the acceptance criterion of the story: the exercise rows are inside a scroll container below the title row.
  it('renders the exercise rows inside a ScrollView that sits under the title row, so a long plan can be scrolled to its last Mark button', () => {
    expect(screen.match(/<ScrollView\b/g)).toHaveLength(1);
    expect(screen.match(/<\/ScrollView>/g)).toHaveLength(1);
    const open = screen.indexOf('<ScrollView');
    const close = screen.indexOf('</ScrollView>');
    expect(screen.indexOf('<AppHeader')).toBeLessThan(open);
    for (const piece of ['<WorkoutExerciseRow', '<WorkoutHero', '<WorkoutPlanSkeleton', '<EmptyState', '<ErrorFace', '<RefreshRow']) {
      const at = screen.indexOf(piece);
      expect(at, piece).toBeGreaterThan(open);
      expect(at, piece).toBeLessThan(close);
    }
    expect(screen.match(/<WorkoutExerciseRow\b/g)).toHaveLength(1);
    // The notices a tap far down the list can raise stay outside the scroll, so they are seen.
    expect(screen.indexOf('<Banner tone="warning"')).toBeLessThan(open);
    expect(screen).toContain('rows.map((row, index) => (');
  });

  it('pull to refresh and the Refresh row run the existing loadScreen through one handler', () => {
    expect(screen).toContain('<RefreshControl refreshing={refreshing} onRefresh={() => void handleRefresh()} />');
    expect(screen).toContain('<RefreshRow updatedAt={updatedAt} onRefresh={() => void handleRefresh()} refreshing={refreshing} />');
    expect(screen).toMatch(/async function handleRefresh\(\) \{\s*setRefreshing\(true\);\s*try \{\s*await loadScreen\(\);/);
    expect(screen.match(/loadScreen\(\)/g)).toHaveLength(3);
    expect(screen).toContain('setUpdatedAt(Date.now());');
  });

  it('keeps the load flow as the same text: request-id guard, session, member, suspended branch, cache-first offline path, fetch, cache fallback, focus refetch', () => {
    for (const line of [
      'const requestId = ++requestIdRef.current;',
      'const isCurrent = () => requestIdRef.current === requestId;',
      'const { data: sessionData } = await supabase.auth.getSession();',
      'const member = await getCurrentMember(userId);',
      'const suspended = await isCurrentGymSuspended();',
      'if (!isConnected) {',
      'const cached = getCachedWorkoutPlan(member.memberId);',
      'const { data, error, gymSuspended: suspended } = await loadWorkoutPlan(member.memberId);',
      'if (!isCurrent()) return;',
      'const cached = memberId ? getCachedWorkoutPlan(memberId) : null;',
      'if (isCurrent()) setLoading(false);',
      'void loadScreen();',
    ]) {
      expect(screen, line).toContain(line);
    }
    expect(screen).toContain('useFocusEffect(');
    expect(screen.match(/loadWorkoutPlan\(/g)).toHaveLength(1);
    expect(screen.match(/getCachedWorkoutPlan\(/g)).toHaveLength(3);
  });

  it('keeps the completion flows as the same text: one action at a time, a fresh client_completion_id, online write or offline queue, the suspended branch, Mark all stopping on the first refusal', () => {
    for (const line of [
      'if (!screenData || markingExerciseId || markingAll) return;',
      'const clientCompletionId = Crypto.randomUUID();',
      'const result = isConnected',
      '? await logWorkoutCompletion(screenData.planId, exercise.exerciseId, clientCompletionId)',
      ': await queueOfflineWorkoutCompletion(screenData.planId, exercise.exerciseId, clientCompletionId);',
      "} else if ('reason' in result && result.reason === 'gym_suspended') {",
      'applyOptimisticCompletion(exercise.exerciseId, completedAt);',
      'if (!screenData || markingExerciseId || markingAll || screenData.exercises.length === 0) return;',
      'for (const exercise of screenData.exercises) {',
      'suspendedDuringBatch = true;',
      'break;',
      'anyFailed = true;',
      'if (suspendedDuringBatch) {',
    ]) {
      expect(screen, line).toContain(line);
    }
    // The two writes are each called from the two places they always were (one exercise, and the Mark all loop).
    expect(screen.match(/logWorkoutCompletion\(/g)).toHaveLength(2);
    expect(screen.match(/queueOfflineWorkoutCompletion\(/g)).toHaveLength(2);
    expect(screen.match(/gym_suspended/g)).toHaveLength(2);
    expect(screen).toContain('markingExerciseId !== null');
    expect(screen).toContain('onMarkAll={() => void markAllComplete()}');
    expect(screen).toContain('onMark={handleMarkRow}');
  });

  it('chooses its face with the shared screen-state rule; a retry keeps the error face up; later loads keep the rows; the suspended banner is neutral and says nothing about the connection', () => {
    expect(screen).toContain("from '@/lib/screenState'");
    expect(screen).toContain('screenStateOf({ loading, hasLoadedOnce, hasData: screenData !== null, error: loadError, offline: !isConnected, retrying })');
    expect(screen).toContain('retrying={retrying}');
    expect(screen.match(/setHasLoadedOnce\(true\);/g)).toHaveLength(4);
    expect(screen).toContain("<Banner tone=\"neutral\" message={t('common.gymSuspended')} />");
    expect(screen).toContain("<Banner tone=\"warning\" message={t('workoutPlan.screen.showingCachedData')} />");
    expect(screen).toContain("<Banner tone=\"warning\" message={t('workoutPlan.screen.errorMarkFailed')} />");
    expect(screen).toContain("<EmptyState icon=\"barbell\" title={t('workoutPlan.screen.emptyTitle')} body={t('workoutPlan.screen.emptyState')} />");
    expect(screen).toContain("<ErrorFace title={t('workoutPlan.screen.errorLoadTitle')} body={t('workoutPlan.screen.errorLoadFailed')}");
    expect(screen.indexOf('<AppHeader')).toBeLessThan(screen.indexOf('<WorkoutPlanSkeleton'));
    expect(skeleton).not.toMatch(/AppHeader|BackControl|Button|Pressable|onPress|Banner/);
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
  });

  // Ladder look (2026-12-06): the plan opens on the headphones photo card (name, done of total, Mark all as a compact pill) and the exercises are one card of rows.
  it('the title row is the shared header bar outside the skeleton, and the plan opens on the hero: the plan name as the header, "done of total" ("1/4") as the numeral, Mark all as a compact pill', () => {
    expect(screen).toContain("<AppHeader title={t('workoutPlan.screen.title')} onBack={() => router.back()} />");
    expect(screen).toContain('hero={workoutHero(screenData.name, screenData.exercises, i18n.language, t)}');
    expect(hero).toContain('PHOTOS.headphones');
    expect(hero).toContain('accessibilityRole="header"');
    expect(hero).toContain('<Text variant="display-numeral">{hero.numeral}</Text>');
    expect(hero).toContain('<PillButton size="compact" label={markAllLabel} loading={markAllLoading} disabled={markAllDisabled} onPress={onMarkAll} />');
    // The numeral and the plan name are one accessible element that does not wrap the pill, so Mark all stays its own control.
    expect(hero.indexOf('accessibilityLabel={hero.spoken}')).toBeLessThan(hero.indexOf('<PillButton'));
    expect(hero.match(/\baccessible\b/g)).toHaveLength(1);
    expect(screen.indexOf('<WorkoutHero')).toBeLessThan(screen.indexOf('<GroupCard>'));
  });

  it('the row is one memoised divided row inside the plan card with the typography of MA-26, the round check control at the end and a stable handler', () => {
    expect(row).toContain('export const WorkoutExerciseRow = memo(');
    expect(row).toContain('<Text variant="heading" style={styles.ordinal}>');
    expect(row).toContain('<Text variant="body-strong">{name}</Text>');
    expect(row).toContain('<Text variant="body-small">{setsReps}</Text>');
    expect(row).toContain('<Text variant="body-small" themeColor="textSecondary" truncate="two-lines">');
    expect(row).toContain('colors.status.success.text');
    expect(row).toContain('<Icon name="check"');
    expect(row).not.toMatch(/<Button\b|buttonLabel/);
    expect(row).toContain('useCallback(() => onMark(id), [onMark, id])');
    expect(row).toContain('borderBottomColor: colors.border');
    expect(row).not.toMatch(/<Card\b|numberOfLines|ellipsizeMode/);
    // The name is never truncated: only the note carries `truncate`.
    expect(row.match(/truncate=/g)).toHaveLength(1);
  });

  it('the text of a row is ONE accessible element and the button is its own control after it, labelled with the exercise name', () => {
    expect(row).toContain('<View accessible accessibilityLabel={spoken}');
    expect(row).toContain('accessibilityLabel={buttonSpoken}');
    expect(row.indexOf('accessibilityLabel={spoken}')).toBeLessThan(row.indexOf('<Pressable'));
    // The row container itself is not accessible (a labelled container would hide the button from a screen reader).
    expect(row.match(/\baccessible\b/g)).toHaveLength(1);
    expect(screen).toContain("buttonSpoken: t('workoutPlan.screen.markCompleteLabel', { name: exercise.exerciseName })");
    expect(screen).toContain('spoken: exerciseSpokenLabel({ ordinal, name: exercise.exerciseName, setsReps, note, completed })');
  });

  it('the check control is a 40 round control with a 48 touch target (it never needs to stack), and each row reads its state from the one pure rule', () => {
    expect(screen).not.toContain('workoutRowStacks');
    expect(screen).toContain('state={markButtonState({ markingAll, markingExerciseId, rowId: row.id })}');
    expect(view).toContain('export const CHECK_CONTROL = { size: 40, touch: 48 } as const;');
    expect(row).toContain("hitSlopFor(CHECK_CONTROL.size, CHECK_CONTROL.size, 'android')");
    expect(row).toContain("accessibilityState={{ disabled, busy: state === 'loading', checked: done }}");
    expect(row).toContain('borderColor: done ? accent.fill : colors.borderStrong');
    expect(row).not.toContain('colors.border,');
    expect(source('lib/largeFontLayout.ts')).not.toContain('workoutRowStacks');
    expect(row).toContain("disabled = state !== 'enabled'");
    expect(row).toContain("state === 'loading' ? <ActivityIndicator");
    expect(row).toContain('<FocusRing visible={focus.focused} radius={radiusTokens.pill} />');
  });

  it('the ordinal and the completion date go through the formatters: no hard-coded separator, no raw date', () => {
    expect(screen).toContain('formatOrdinal(exercise.orderIndex, i18n.language)');
    expect(screen).toContain('completedLine(exercise, i18n.language, t)');
    expect(screen).not.toMatch(/orderIndex\}\.|\. \{|\}\.\s/);
    expect(row).not.toMatch(/orderIndex|\.\s*['"`]/);
    expect(view).toContain('formatShortDate(exercise.completions[0], language)');
    expect(view).toContain("export const ORDINAL_SEPARATOR");
  });

  it('the new keys exist in English and French with the same placeholders, the plural has its two forms, and the reworded one lost its first sentence', () => {
    for (const key of ['summary_one', 'summary_other', 'heroSpoken_one', 'heroSpoken_other', 'noExercises', 'emptyTitle', 'errorLoadTitle', 'errorLoadFailed', 'markCompleteLabel']) {
      expect(en.workoutPlan.screen[key], `en ${key}`).toBeTruthy();
      expect(fr.workoutPlan.screen[key], `fr ${key}`).toBeTruthy();
      expect(holes(fr.workoutPlan.screen[key]), key).toEqual(holes(en.workoutPlan.screen[key]));
    }
    expect(holes(en.workoutPlan.screen.summary_one)).toEqual(['count']);
    expect(holes(fr.workoutPlan.screen.summary_other)).toEqual(['count']);
    expect(holes(en.workoutPlan.screen.markCompleteLabel)).toEqual(['name']);
    expect(en.workoutPlan.screen.errorLoadFailed).not.toMatch(/Couldn't load/);
    expect(fr.workoutPlan.screen.errorLoadFailed).not.toMatch(/Impossible de charger/);
    // Suspension never says "check your connection": the suspended sentence is the shared neutral key.
    const suspendedFace = screen.slice(screen.indexOf('{gymSuspended ? ('), screen.indexOf(') : null}', screen.indexOf('{gymSuspended ? (')));
    expect(suspendedFace).toContain("t('common.gymSuspended')");
    expect(suspendedFace).not.toMatch(/errorLoad|tryAgain|ErrorFace/);
  });

  it('the screen left the hex allowlist (12 to 11) and the list only shrank', () => {
    const list = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(list).not.toContain('src/app/workout-plan.tsx');
    expect(list.length).toBeLessThanOrEqual(11);
  });
});

describe('the Membership plan (Story 36.8)', () => {
  const screen = stripComments(source('app/plan.tsx'));
  const summary = stripComments(source('components/plan/PlanSummary.tsx'));
  const skeleton = stripComments(source('components/plan/PlanSkeleton.tsx'));
  const view = stripComments(source('lib/planDetailsView.ts'));
  const en = JSON.parse(source('locales/en.json')) as { plan: Record<string, string | Record<string, string>> };
  const fr = JSON.parse(source('locales/fr.json')) as { plan: Record<string, string | Record<string, string>> };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it('the pure rules are pure: the money and date formatters, the lapse constant and nothing else, no React, theme, service, Intl or raw date call', () => {
    expect([...view.matchAll(/^import .*$/gm)].map((m) => m[0])).toEqual([
      "import { formatFcfa, formatShortDate } from '@/lib/localeFormat';",
      "import { SESSION_LAPSE_DAYS } from '@/lib/sessionState';",
    ]);
    expect(view).not.toMatch(/react|useTheme|toLocale|Intl\./);
    // One money formatter: the price is formatFcfa, never an amount joined to a currency.
    expect(view).toContain('formatFcfa(plan.price, language)');
    expect(view).not.toMatch(/currency/);
  });

  it('holds no old building block, text arrow, hex literal (#F87171 is gone), raw date call, amount-and-currency join or physical side', () => {
    expect(screen).not.toMatch(/StyleSheet\.create|ThemedText|ThemedView|<Pressable|<Card\b|ActivityIndicator|toLocaleDateString|formatDateOnly|PLAN_TYPE_LABEL_KEY/);
    expect(source('app/plan.tsx')).not.toMatch(/←|#F87171/);
    expect(hexLiterals(source('app/plan.tsx'))).toEqual([]);
    expect(physicalSides(source('app/plan.tsx'))).toEqual([]);
    expect(screen).not.toMatch(/\{plan\.price\}|plan\.currency\}/);
    expect(screen).not.toMatch(/\}: \{|Label'\)\}:/);
    expect(screen).not.toContain('BottomTabInset');
  });

  it('components/plan holds exactly the listed files, and they and the shared detail rows are prop-only', () => {
    expect(readdirSync(path('components/plan')).sort()).toEqual([...PLAN_PIECES, ...ONBOARDING_PLAN_PIECES].map((file) => file.replace('components/plan/', '')).sort());
    for (const file of [...PLAN_PIECES, ...ONBOARDING_PLAN_PIECES, 'components/DetailRowList.tsx']) expect(propOnlyViolations(source(file)), file).toEqual([]);
  });

  it('the rows, the summary and every face but the title row are inside one plain ScrollView; the title is a header with the close control at its END edge', () => {
    expect(screen.match(/<ScrollView\b/g)).toHaveLength(1);
    const open = screen.indexOf('<ScrollView');
    const close = screen.indexOf('</ScrollView>');
    for (const piece of ['<PlanSkeleton', '<ErrorFace', '<Banner tone="neutral"', '<PlanSummary', '<DetailRowList']) {
      const at = screen.indexOf(piece);
      expect(at, piece).toBeGreaterThan(open);
      expect(at, piece).toBeLessThan(close);
    }
    // The title row is outside the scroll and so never inside the skeleton; the title comes first, the close control (kind="close") after it, so it sits at the end edge.
    const header = screen.indexOf("<AppHeader title={t('plan.title')} onClose={() => router.back()} />");
    expect(header).toBeGreaterThan(-1);
    expect(header).toBeLessThan(open);
    expect(screen).not.toContain('onBack=');
    expect(skeleton).not.toMatch(/AppHeader|BackControl|Button|Pressable|onPress|Banner/);
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
    expect(screen).toContain("edges={['top', 'left', 'right']}");
  });

  it('the plan is a photo card (Ladder cards, 2026-12-06): the status word is its tag, the plan name its title and the price line its subtitle, read as one header', () => {
    expect(summary).toContain('<PhotoCard photo={PHOTOS.rack} height={220} tag={status.label} title={name} subtitle={summary} />');
    expect(summary).toContain('accessible accessibilityRole="header"');
    expect(summary).toContain('accessibilityLabel={`${name}, ${status.label}, ${summary}`}');
    expect(summary).not.toMatch(/flexDirection|<StatusChip/);
    expect(screen).toContain('<PlanSummary name={plan.planName} status={{ role: STATUS_COLORS[plan.status], label: t(statusLabelKey[plan.status]) }} summary={priceLine(plan, i18n.language, t)} />');
  });

  it('keeps the load flow as the same text: not filtered to active, the PGRST116 branch, the guards, the malformed join as the error face', () => {
    for (const line of [
      'const { data: sessionData } = await supabase.auth.getSession();',
      ".from('members')",
      ".is('deactivated_at', null)",
      ".from('subscriptions')",
      ".select('status, start_date, expiry_date, plans(name, plan_type, price, currency, billing_interval, duration_days)')",
      ".eq('member_id', memberRow.id)",
      ".order('created_at', { ascending: false })",
      "if (subscriptionError?.code === 'PGRST116') {",
      'setNoSubscription(true);',
      '!isSubscriptionRow(subscriptionData) ||',
      '!subscriptionData.plans ||',
      '!isSubscriptionStatus(subscriptionData.status)',
      'isPlanType(plans.plan_type) &&',
      '<GymAccentColorProvider>',
    ]) {
      expect(screen, line).toContain(line);
    }
    // Expiring, grace and expired members still see their plan: no status filter on the query.
    expect(screen.match(/\.eq\(/g)).toHaveLength(2);
    expect(screen).not.toMatch(/\.eq\('status'|\.in\('status'/);
    expect(screen).toContain('setPlan({');
    for (const field of [
      'status: subscriptionData.status',
      'planName: planRow.name',
      'planType: planRow.plan_type',
      'price: planRow.price',
      'billingInterval: planRow.billing_interval',
      'durationDays: planRow.duration_days',
      'startDate: subscriptionData.start_date',
      'expiryDate: subscriptionData.expiry_date',
    ]) {
      expect(screen, field).toContain(field);
    }
  });

  it('chooses its face with the shared rule: a skeleton, an error face with the offline sentence when connectivity is down and a retry that keeps it up, a neutral (not red) no-subscription line', () => {
    expect(screen).toContain("from '@/lib/screenState'");
    expect(screen).toContain('screenStateOf({ loading, hasLoadedOnce: plan !== null || noSubscription, hasData: plan !== null, error: loadError, offline: !isConnected, retrying })');
    expect(screen).toContain("<ErrorFace title={t('plan.errorLoadTitle')} body={planErrorBody(isConnected, t)} onRetry={() => void handleRetry()} retrying={retrying} />");
    expect(screen).toContain('<Banner tone="neutral" message={t(\'plan.errorNoSubscription\')} />');
    expect(screen).toContain('const { isConnected } = useOfflineSync();');
    expect(screen).not.toMatch(/tone="(danger|warning)"/);
  });

  it('the rows are the shared detail variant (no box, no colon) and the pay-per-session lines are the two existing keys', () => {
    const rows = stripComments(source('components/DetailRowList.tsx'));
    expect(rows).toContain('<ListRow key={row.key} variant="detail" title={row.label} value={row.value} divider={index < rows.length - 1} inCard={card} />');
    // The card is opt-in (the onboarding plan keeps its bare rows) and is the shared `GroupCard`, never a `Card` of its own.
    expect(rows).toContain('return card ? <GroupCard>{list}</GroupCard> : <View>{list}</View>;');
    expect(rows).not.toMatch(/<Card\b|: \{/);
    expect(screen).toContain('<DetailRowList rows={rows} card />');
    expect(view).toContain("t('paySession.coversDay')");
    expect(view).toContain("t('home.sessions.lapseCaption', { days: SESSION_LAPSE_DAYS })");
    expect(view).toContain("planType === 'pay_per_session' ? [");
  });

  it('there is no "Billing" row: the interval is folded into the price sentence and the billing keys are gone from both catalogues', () => {
    expect(view).not.toMatch(/billingLabel|t\('plan\.billing/);
    expect(screen).not.toMatch(/t\('plan\.billing|plan\.priceLabel/);
    for (const catalogue of [en, fr]) {
      for (const key of ['billingLabel', 'billingMonthly', 'billingAnnual', 'priceLabel']) expect(catalogue.plan[key], key).toBeUndefined();
    }
    expect(view).toContain("plan.billingInterval === 'annual' ? t('plan.pricePerYear', { price }) : t('plan.pricePerMonth', { price })");
    expect(source('lib/voiceRules.test.ts')).not.toContain("'plan.billingLabel',");
  });

  it('the new keys exist in English and French with the same placeholders, and the reworded ones lost their first sentence', () => {
    for (const key of ['pricePerMonth', 'pricePerYear', 'pricePerDay', 'pricePerPeriodLabel', 'pricePerDayLabel', 'errorLoadTitle', 'errorLoadOffline', 'errorLoadFailed']) {
      expect(en.plan[key], `en ${key}`).toBeTruthy();
      expect(fr.plan[key], `fr ${key}`).toBeTruthy();
      expect(holes(fr.plan[key] as string), key).toEqual(holes(en.plan[key] as string));
    }
    for (const key of ['pricePerMonth', 'pricePerYear', 'pricePerDay']) expect(holes(en.plan[key] as string)).toEqual(['price']);
    expect(en.plan.errorLoadFailed).not.toMatch(/Couldn't load/);
    expect(fr.plan.errorLoadFailed).not.toMatch(/Impossible de charger/);
    expect(en.plan.title).toBe('Plan details');
  });
});

describe('the Payment receipt (Story 36.8)', () => {
  const screen = stripComments(source('app/history/payment/[id].tsx'));
  const summary = stripComments(source('components/receipt/ReceiptSummary.tsx'));
  const skeleton = stripComments(source('components/receipt/ReceiptSkeleton.tsx'));
  const view = stripComments(source('lib/paymentReceiptView.ts'));
  const en = JSON.parse(source('locales/en.json')) as { paymentDetail: Record<string, string> };
  const fr = JSON.parse(source('locales/fr.json')) as { paymentDetail: Record<string, string> };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it('the pure rules are pure: the status constants, the money and date formatters and two types, no React, theme, service, Intl or raw date call', () => {
    expect([...view.matchAll(/^import .*$/gm)].map((m) => m[0])).toEqual([
      "import { isPaymentStatus, PAYMENT_STATUS_COLORS, paymentStatusLabelKey } from '@/constants/payment-status';",
      "import { formatFcfa, formatShortDate, formatTime } from '@/lib/localeFormat';",
      "import { paymentMethodText } from '@/lib/paymentMethodText';",
      "import type { StatusRole } from '@/lib/themeResolve';",
      "import type { PaymentReceipt } from '@/services/payments';",
    ]);
    expect(view).not.toMatch(/react|useTheme|toLocale|Intl\./);
    // One money formatter: the amount is formatFcfa split at its no-break space, never an amount joined to a currency.
    expect(view).toContain('const text = formatFcfa(amount, language);');
    expect(view).not.toMatch(/currency/);
  });

  it('holds no old building block, text arrow, hex literal (#F87171 is gone), raw date call, label-and-value colon, template-string join or printed currency field', () => {
    expect(screen).not.toMatch(/StyleSheet\.create|ThemedText|ThemedView|<Pressable|<Card\b|ActivityIndicator|toLocaleDateString|formatReceiptDate/);
    expect(source('app/history/payment/[id].tsx')).not.toMatch(/←|#F87171/);
    expect(hexLiterals(source('app/history/payment/[id].tsx'))).toEqual([]);
    expect(physicalSides(source('app/history/payment/[id].tsx'))).toEqual([]);
    expect(screen).not.toMatch(/\}: \{|Label'\)\}:|\$\{t\(|receipt\.currency|receipt\.amount\}/);
    expect(view).not.toMatch(/\$\{t\(|\+ ['"`]/);
  });

  it('components/receipt holds exactly the listed files, and they are prop-only', () => {
    expect(readdirSync(path('components/receipt')).sort()).toEqual(RECEIPT_PIECES.map((file) => file.replace('components/receipt/', '')).sort());
    for (const file of RECEIPT_PIECES) expect(propOnlyViolations(source(file)), file).toEqual([]);
  });

  it('the rows, the amount block and every face but the title row are inside one plain ScrollView over the tab bar; the title row is Back plus a header, outside the skeleton', () => {
    expect(screen.match(/<ScrollView\b/g)).toHaveLength(1);
    const open = screen.indexOf('<ScrollView');
    const close = screen.indexOf('</ScrollView>');
    for (const piece of ['<ReceiptSkeleton', '<ErrorFace', '<ReceiptSummary', '<DetailRowList']) {
      const at = screen.indexOf(piece);
      expect(at, piece).toBeGreaterThan(open);
      expect(at, piece).toBeLessThan(close);
    }
    const header = screen.indexOf("<AppHeader title={t('paymentDetail.title')} onBack={() => router.back()} />");
    expect(header).toBeGreaterThan(-1);
    expect(header).toBeLessThan(open);
    expect(screen).toContain("paddingBottom: insets.bottom + spacingTokens['4']");
    expect(skeleton).not.toMatch(/AppHeader|BackControl|Button|Pressable|onPress|Banner/);
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
    // Back only: no share, copy or refund action.
    expect(screen).not.toMatch(/Share|Clipboard|refund|<Button\b/i);
  });

  it('keeps the load flow as the same text: session, the member and gym reads in one Promise.all, the exact service call, a null result as the error face', () => {
    for (const line of [
      'const { data: sessionData } = await supabase.auth.getSession();',
      'const [memberResult, gymResult] = await Promise.all([',
      ".select('id, gym_id, name')",
      ".is('deactivated_at', null)",
      "supabase.from('gyms').select('name, logo_url').single(),",
      'const result = await getPaymentReceipt(',
      'id,\n        memberResult.data.id,\n        memberResult.data.gym_id,\n        memberResult.data.name,\n        gymResult.data.name,\n      );',
      'if (!result) {',
      'setReceipt(result);',
      'setGymLogoUrl(gymResult.data.logo_url);',
    ]) {
      expect(screen, line).toContain(line);
    }
    expect(screen.match(/getPaymentReceipt\(/g)).toHaveLength(1);
  });

  it('chooses its face with the shared rule: a skeleton and one error face whose retry keeps it up', () => {
    expect(screen).toContain('screenStateOf({ loading, hasLoadedOnce: receipt !== null, hasData: receipt !== null, error: loadError, retrying })');
    expect(screen).toContain("<ErrorFace title={t('paymentDetail.errorLoadTitle')} body={t('paymentDetail.errorLoadFailed')} onRetry={() => void handleRetry()} retrying={retrying} />");
    expect(screen).not.toMatch(/tone=|useOfflineSync|RefreshControl/);
  });

  it('the amount is the display numeral through AmountText with the chip UNDER it and the gym logo and name above, in one accessible element read as a sentence', () => {
    expect(summary.indexOf('<GymLogo')).toBeLessThan(summary.indexOf('<AmountText'));
    expect(summary.indexOf('<AmountText')).toBeLessThan(summary.indexOf('<StatusChip'));
    expect(summary).toContain('<GymLogo uri={gymLogoUrl} size={40} />');
    // Story 36.11 retarget: AmountText derives its counts and carries the one joined label itself, so the receipt's own wrapper and the counts it passed are gone.
    expect(summary).toContain('<AmountText value={amount.value} unit={amount.unit} label={amountSpoken} />');
    expect(summary).not.toMatch(/accessible\b|digits=|separators=/);
    expect(summary).toContain('<Text variant="body-strong"');
    // Ladder cards (2026-12-06): one plain `surface` card, no photo.
    expect(summary).toContain('<Card style={styles.summary}>');
    expect(summary).not.toMatch(/PhotoCard|PHOTOS|Image/);
    expect(screen).toContain('<DetailRowList rows={rows} card />');
    expect(screen).toContain('amountSpoken={spokenAmountFcfa(t, receipt.amount, i18n.language)}');
    expect(screen).toContain('amountParts(receipt.amount, i18n.language)');
  });

  it('a flagged session payment is "Failed" and a flagged subscription payment "Flagged", both danger; the paid-session line is one catalogue message', () => {
    expect(view).toContain("if (receipt.isSession && receipt.status === 'flagged') return { role: PAYMENT_STATUS_COLORS.flagged, label: t('payments.status.failed') };");
    expect(view).toContain("t('paymentDetail.sessionPlan', { plan: receipt.planName })");
    expect(holes(en.paymentDetail.sessionPlan)).toEqual(['plan']);
    expect(holes(fr.paymentDetail.sessionPlan)).toEqual(['plan']);
    expect(holes(en.paymentDetail.dateTime)).toEqual(['date', 'time']);
    expect(holes(fr.paymentDetail.dateTime)).toEqual(['date', 'time']);
    // The old template-string join is gone from the catalogue-facing code.
    expect(`${screen}${view}`).not.toMatch(/\$\{t\('paymentDetail/);
  });

  it('the new keys exist in English and French, the reworded one lost its first sentence, and the keys with no reader left are gone', () => {
    for (const key of ['errorLoadTitle', 'errorLoadFailed', 'sessionPlan', 'dateTimeLabel', 'dateTime', 'title']) {
      expect(en.paymentDetail[key], `en ${key}`).toBeTruthy();
      expect(fr.paymentDetail[key], `fr ${key}`).toBeTruthy();
    }
    expect(en.paymentDetail.errorLoadFailed).not.toMatch(/Couldn't load/);
    expect(fr.paymentDetail.errorLoadFailed).not.toMatch(/Impossible de charger/);
    expect(en.paymentDetail.title).toBe('Payment receipt');
    for (const catalogue of [en, fr]) {
      for (const key of ['gymLabel', 'amountLabel', 'statusLabel', 'unknownActor', 'dateLabel']) expect(catalogue.paymentDetail[key], key).toBeUndefined();
    }
  });

  it('the screens left the hex allowlist (11 to 9) and the list only shrank', () => {
    const list = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(list).not.toContain('src/app/plan.tsx');
    expect(list).not.toContain('src/app/history/payment/[id].tsx');
    expect(list.length).toBeLessThanOrEqual(9);
  });
});

describe('History (Story 36.9)', () => {
  const file = 'app/history/index.tsx';
  const screen = stripComments(source(file));
  const list = stripComments(source('components/history/HistoryList.tsx'));
  const header = stripComments(source('components/history/HistoryHeader.tsx'));
  const hero = stripComments(source('components/history/HistoryHero.tsx'));
  const skeleton = stripComments(source('components/history/HistorySkeleton.tsx'));
  const paymentRow = stripComments(source('components/history/HistoryPaymentRow.tsx'));
  const checkInRow = stripComments(source('components/history/HistoryCheckInRow.tsx'));
  const view = stripComments(source('lib/historyView.ts'));
  type Catalogue = { history: { dateTime: string; refreshFailed: string; errorLoadBody: string; errorLoadOffline: string; summary: Record<string, string>; payments: Record<string, string>; checkins: Record<string, string> } };
  const en = JSON.parse(source('locales/en.json')) as Catalogue;
  const fr = JSON.parse(source('locales/fr.json')) as Catalogue;
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

  it('the pure rules are pure: the status constants, the money and date formatters and two types, no React, theme, Intl or raw date call, and no session is ever read', () => {
    expect([...view.matchAll(/^import .*$/gm)].map((m) => m[0])).toEqual([
      "import { isPaymentStatus, PAYMENT_STATUS_COLORS, paymentStatusLabelKey } from '@/constants/payment-status';",
      "import { formatFcfa, formatMonthYear, formatShortDate, formatTime } from '@/lib/localeFormat';",
      "import { paymentMethodText } from '@/lib/paymentMethodText';",
      "import type { StatusRole } from '@/lib/themeResolve';",
      "import type { PaymentListRow } from '@/services/payments';",
    ]);
    expect(view).not.toMatch(/react|useTheme|toLocale|Intl\./);
    // One money formatter: the amount is formatFcfa, never an amount joined to a currency.
    expect(view).toContain('formatFcfa(row.amount, language)');
    expect(view).toContain('formatFcfa(last.amount, language)');
    expect(view).not.toMatch(/currency/);
    // Free sessions never appear in Payments: the list is built from payment rows only, and neither the screen nor the rules read a session.
    expect(`${screen}${view}`).not.toMatch(/sessionState|class_sessions|day_passes|from\('sessions/);
  });

  it('holds no old building block, hex literal (#F87171 is gone), raw date call, amount-and-currency join, label colon, flex weight or physical side', () => {
    expect(screen).not.toMatch(/StyleSheet\.create|ThemedText|ThemedView|<Pressable|<FlatList|ActivityIndicator|toLocaleString|toLocaleDateString|formatCheckInTimestamp|formatPaymentDate|badgeColors|flex: 1\.2/);
    expect(hexLiterals(source(file))).toEqual([]);
    expect(source(file)).not.toContain('#F87171');
    expect(physicalSides(source(file))).toEqual([]);
    expect(screen).not.toMatch(/\$\{item\.amount\}|item\.currency|\}: \{|Label'\)\}:/);
    for (const piece of HISTORY_PIECES) {
      expect(hexLiterals(source(piece)), piece).toEqual([]);
      expect(physicalSides(source(piece)), piece).toEqual([]);
      expect(stripComments(source(piece)), piece).not.toMatch(/ThemedText|ThemedView|MaterialIcons|textAlign/);
    }
  });

  it('components/history holds exactly the listed files, and they are prop-only', () => {
    expect(readdirSync(path('components/history')).sort()).toEqual(HISTORY_PIECES.map((piece) => piece.replace('components/history/', '')).sort());
    for (const piece of HISTORY_PIECES) expect(propOnlyViolations(source(piece)), piece).toEqual([]);
  });

  it('the screen composes the shared components: the segmented control keeps its order and its default', () => {
    expect(screen).toContain("import { SegmentedControl } from '@/components/ui/SegmentedControl';");
    expect(screen).toContain("useState<HistoryTab>('checkins')");
    expect(screen.indexOf("{ value: 'payments' as const, label: t('history.tabPayments') }")).toBeGreaterThan(-1);
    expect(screen.indexOf("{ value: 'payments' as const")).toBeLessThan(screen.indexOf("{ value: 'checkins' as const"));
    expect(screen).toContain('onChange={setActiveTab}');
    for (const piece of ['<HistoryHeader', '<SegmentedControl', '<HistoryList']) expect(screen).toContain(piece);
    expect(header).toContain('<AppHeader title={title} onBack={onBack} />');
    // Ladder cards (2026-12-06): "View Plan" is a tertiary text action under the hero card, and the card is the photo card with the check-ins numeral.
    expect(hero).toContain('variant="tertiary" size="compact" onPress={onPress}');
    expect(hero.indexOf('<PhotoCard')).toBeLessThan(hero.indexOf('<ViewPlanLink'));
    expect(hero).toContain('photo={PHOTOS.dumbbell}');
    expect(screen).toContain('onViewPlan={onViewPlan}');
    expect(screen).toContain("router.push('/plan')");
  });

  it('the title row, the summary row and the segmented control are outside the list and the skeleton, which holds no control', () => {
    expect(screen.indexOf('<HistoryHeader')).toBeLessThan(screen.indexOf('<SegmentedControl'));
    expect(screen.indexOf('<SegmentedControl')).toBeLessThan(screen.indexOf('<HistoryList'));
    expect(skeleton).not.toMatch(/AppHeader|BackControl|Button|SegmentedControl|Pressable|onPress|Banner|<Text\b/);
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
    expect(list).toContain("if (state === 'skeleton') return <HistorySkeleton />;");
    expect(list).not.toMatch(/SegmentedControl|BackControl/);
    // One list per segment, remounted by key, so the two never share an instance or a scroll offset.
    expect(screen).toContain('key="payments"');
    expect(screen).toContain('key="checkins"');
  });

  it('keeps the loaders, the cursors, the page size and the lazy Payments load as the same text, with only the added updatedAt line', () => {
    for (const line of [
      'const PAGE_SIZE = 20;',
      "'attendance_events'",
      ".select('id, checked_in_at, checked_out_at')",
      ".order('checked_in_at', { ascending: false })",
      '`checked_in_at.lt.${after.checkedInAt},and(checked_in_at.eq.${after.checkedInAt},id.lt.${after.id})`',
      'const rows = await loadPaymentsPage(id, after, PAGE_SIZE);',
      'return [...prev, ...rows.filter((row) => !seen.has(row.id))];',
      'setHasMore(rows.length === PAGE_SIZE);',
      'setPaymentsHasMore(rows.length === PAGE_SIZE);',
      ".is('deactivated_at', null)",
      "supabase.from('gyms').select('name').single(),",
      "if (activeTab === 'payments' && memberId && !paymentsLoaded) {",
      'if (!memberId || busy || !hasMore || initialLoading) return;',
      'if (!memberId || paymentsBusy || !paymentsHasMore || paymentsInitialLoading) return;',
      'void loadPaymentsPageInternal(memberId, null, true).finally(() => setPaymentsInitialLoading(false));',
      "router.push('/checkin')",
    ]) {
      expect(screen, line).toContain(line);
    }
    expect(screen.match(/setUpdatedAt\(Date\.now\(\)\)/g)).toHaveLength(1);
    expect(screen.match(/setPaymentsUpdatedAt\(Date\.now\(\)\)/g)).toHaveLength(1);
    // The refresh handlers keep their mutual-exclusion guards.
    for (const guard of ['if (!memberId || busy) return;', 'if (!memberId || paymentsBusy) return;']) expect(screen, guard).toContain(guard);
    // Nothing new is read: no count call and no second table.
    expect(screen).not.toMatch(/count:|head: true/);
    expect([...screen.matchAll(/\.from\('(\w+)'\)/g)].map((m) => m[1]).sort()).toEqual(['attendance_events', 'gyms', 'members']);
  });

  it('chooses its face per segment with the shared rule, shows the error face with the offline sentence, and keeps loaded pages on a failed refresh with a banner', () => {
    expect(screen.match(/screenStateOf\(/g)).toHaveLength(2);
    expect(screen).toContain("retrying: retryingTab === 'checkins'");
    expect(screen).toContain("retrying: retryingTab === 'payments'");
    expect(screen).toContain('errorBody={historyErrorBody(isConnected, t)}');
    expect(screen).toContain('<Banner tone="warning" message={t(\'history.refreshFailed\')} />');
    expect(screen).toContain('face.refreshFailed');
    expect(list).toContain('<ErrorFace title={errorTitle} body={errorBody} onRetry={onRetry} retrying={retrying} />');
    expect(list).toContain('<EmptyState icon={emptyIcon} title={emptyTitle} body={emptyBody} action={emptyAction} />');
    expect(screen).toContain("emptyAction={{ label: t('history.checkins.checkInButton'), onPress: () => router.push('/checkin') }}");
    // The Payments segment shows the error face when the member did not resolve, and its retry reloads the member.
    expect(screen).toContain('const paymentsMemberFailed = memberId === null && !initialLoading && loadError;');
    expect(screen).toContain("retryFromFace('payments', memberId ? handlePaymentsInitialRetry : loadInitial)");
  });

  it('the list is month sections of plain divided rows with pull to refresh, the next-page spinner or inline retry, and the Refresh row at the end; rows are memoised', () => {
    expect(list).toContain('<SectionList');
    expect(list).toContain('<SectionHeader title={section.title} />');
    expect(list).toContain('stickySectionHeadersEnabled={false}');
    expect(list).toContain('refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}');
    expect(list).toContain('<RefreshRow updatedAt={updatedAt} onRefresh={onRefresh} refreshing={refreshing} />');
    // 2026-12-04: History is a pushed route outside the tabs, so no tab bar inset.
    expect(list).toContain('paddingBottom: insets.bottom + spacingTokens');
    expect(list).toContain('const stacked = historyRowStacks(fontScale);');
    // Epic 36 review retarget: the error face and the inline retry row are LiveAlert with the alert role (Android live region, iOS announce()).
    expect(list.match(/<LiveAlert [^>]*role="alert"/g)).toHaveLength(2);
    expect(paymentRow).toContain('memo(HistoryPaymentRowBase)');
    expect(checkInRow).toContain('memo(HistoryCheckInRowBase)');
    expect(paymentRow).toContain('stackTrailing={stacked}');
    expect(paymentRow).toContain('accessibilityLabel={label}');
    expect(paymentRow).toContain('<StatusChip role={chipRole} label={chipLabel} />');
    // A check-in row has no detail: no press, no caret.
    expect(checkInRow).not.toMatch(/onPress|trailing|caret/);
    // A payment opens its receipt, as before.
    expect(screen).toContain('router.push(`/history/payment/${id}`)');
  });

  it('the payment chip reads Failed for a flagged session, the summary lines come from loaded rows through the formatters, and the row texts are catalogue messages', () => {
    expect(view).toContain("if (row.isSession && row.status === 'flagged') return { role: PAYMENT_STATUS_COLORS.flagged, label: t('payments.status.failed') };");
    expect(view).toContain("t('history.summary.lastPayment', { amount: formatFcfa(last.amount, language), date: formatShortDate(last.createdAt, language) })");
    expect(view).toContain("t('history.payments.meta', { when: whenText(row.createdAt, language, t), plan: planText(row, t), method })");
    expect(view).toContain("t('history.dateTime', { date: formatShortDate(value, language), time: formatTime(value, language) })");
    expect(view).not.toMatch(/\$\{t\(|\+ ['"`]/);
    // The hero card reads both sentences through `historyHero`, which reuses the two summary rules.
    expect(screen).toContain('historyHero(checkIns, hasMore, payments, i18n.language, t)');
    expect(view).toContain('checkInsSummary(checkIns, hasMore, t, now)');
    expect(view).toContain('paymentsSummary(payments, language, t)');
    expect(screen).toContain('hasData: checkIns.length > 0');
  });

  it('the new keys exist in English and French with the same placeholders, and the key with no reader left is gone', () => {
    const reads: [string, (c: Catalogue) => string | undefined][] = [
      ['history.dateTime', (c) => c.history.dateTime],
      ['history.refreshFailed', (c) => c.history.refreshFailed],
      ['history.errorLoadBody', (c) => c.history.errorLoadBody],
      ['history.errorLoadOffline', (c) => c.history.errorLoadOffline],
      ['summary.checkins_one', (c) => c.history.summary.checkins_one],
      ['summary.checkins_other', (c) => c.history.summary.checkins_other],
      ['summary.checkinsAtLeast', (c) => c.history.summary.checkinsAtLeast],
      ['summary.lastPayment', (c) => c.history.summary.lastPayment],
      ['checkins.checkedIn', (c) => c.history.checkins.checkedIn],
      ['checkins.meta', (c) => c.history.checkins.meta],
      ['checkins.errorLoadTitle', (c) => c.history.checkins.errorLoadTitle],
      ['checkins.emptyTitle', (c) => c.history.checkins.emptyTitle],
      ['payments.meta', (c) => c.history.payments.meta],
      ['payments.rowLabel', (c) => c.history.payments.rowLabel],
      ['payments.errorLoadTitle', (c) => c.history.payments.errorLoadTitle],
      ['payments.emptyTitle', (c) => c.history.payments.emptyTitle],
    ];
    for (const [name, read] of reads) {
      const english = read(en);
      const french = read(fr);
      expect(english, `en ${name}`).toBeTruthy();
      expect(french, `fr ${name}`).toBeTruthy();
      expect(holes(french as string), name).toEqual(holes(english as string));
    }
    expect(holes(en.history.payments.meta)).toEqual(['method', 'plan', 'when']);
    expect(holes(en.history.payments.rowLabel)).toEqual(['amount', 'meta', 'status']);
    expect(holes(en.history.summary.lastPayment)).toEqual(['amount', 'date']);
    for (const catalogue of [en, fr]) expect(catalogue.history.payments.loading, 'loading').toBeUndefined();
  });

  it('the screen left the hex allowlist (9 to 8) and the list only shrank', () => {
    const allowlist = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(allowlist).not.toContain('src/app/history/index.tsx');
    expect(allowlist.length).toBeLessThanOrEqual(8);
  });
});

describe('Renew and Pay for session: the amount block and the timeline (Story 36.11)', () => {
  type Node = { [key: string]: string | Node };
  const en = JSON.parse(source('locales/en.json')) as { renew: Node; paySession: Node; paymentTimeline: Node };
  const fr = JSON.parse(source('locales/fr.json')) as { renew: Node; paySession: Node; paymentTimeline: Node };
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
  const read = (tree: Node, key: string): unknown => key.split('.').reduce<unknown>((node, part) => (node as Node | undefined)?.[part], tree);
  const SCREENS = [
    { file: 'app/renew.tsx', ns: 'renew' },
    { file: 'app/pay-session.tsx', ns: 'paySession' },
  ] as const;

  describe.each(SCREENS)('$file', ({ file, ns }) => {
    const screen = stripComments(source(file));

    it('draws the title row (title at the start, Close at the end calling router.back()) outside the skeleton and the faces, then the frame with the pinned action', () => {
      expect(screen).toContain(`<AppHeader title={t('${ns}.title')} onClose={() => router.back()} />`);
      expect(screen.match(/<AppHeader\b/g)).toHaveLength(1);
      expect(screen.indexOf('<AppHeader')).toBeLessThan(screen.indexOf('<PaymentSkeleton'));
      expect(screen.indexOf('<AppHeader')).toBeLessThan(screen.indexOf('<FormFrame action={action}>'));
      expect(screen).toContain("<SafeAreaView style={paymentStyles.safeArea} edges={['top', 'left', 'right']}>");
      expect(screen).not.toMatch(/ActivityIndicator|<Pressable|←|ThemedText|ThemedView|StyleSheet/);
    });

    it('orders the frame: amount block, payer phone, timeline, then the calm line, the success text or the failure text', () => {
      const order = ['<PaymentAmountBlock', '<PaymentPayerPhone', '<Timeline ', '<PaymentPhaseMessage', '<PaymentSuccess', '<PaymentFailure'].map((tag) => screen.indexOf(tag, screen.indexOf('<FormFrame')));
      expect(order.every((at) => at > -1)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
    });

    it('shows the price through formatFcfa parts and one spoken sentence, never the plan price and currency as plain text', () => {
      expect(screen).toContain('amountParts(plan.planPrice, i18n.language)');
      expect(screen).toContain('spokenAmountFcfa(t, plan.planPrice, i18n.language)');
      expect(screen).not.toMatch(/\$\{plan\.planPrice\}|\{plan\.planCurrency\}|currency: plan/);
    });

    it('derives the timeline from the existing phase only, restarts the pulse by phase, and announces each phase change', () => {
      // Epic 36 review retarget: the timeline names the number THIS session sent the request to (`sentPhone`), not the typed or registered `payerPhone`.
      expect(screen).toContain('paymentTimelineSteps(phase, sentPhone, t)');
      expect(screen).toContain('<Timeline steps={timelineSteps} runKey={paymentPulseKey(phase)} />');
      expect(screen).toContain("useAnnounceOnChange(phase, announcementKey ? t(announcementKey) : '');");
      // No new payment state, effect or timer: the screen still has the one phase state, the realtime effect and the still-waiting timer.
      expect(screen.match(/useEffect\(/g)).toHaveLength(2);
      expect(screen.match(/setTimeout\(/g)).toHaveLength(1);
      expect(screen.match(/setInterval\(/g)).toHaveLength(1);
    });

    it('a refusal is one Banner above the button (neutral for a suspended gym, warning otherwise), never an inline red line', () => {
      expect(screen).toContain("tone={initiateError === t('common.gymSuspended') ? 'neutral' : 'warning'}");
      expect(screen.indexOf('<PaymentInitiateError')).toBeLessThan(screen.indexOf("loading={phase === 'sending'}"));
    });

    it('the not-approved and success phases pin their buttons: Try again, and Done or Scan now', () => {
      // Harmonise: the one primary of each phase is the Ladder pill, flush in the pinned footer.
      expect(screen).toContain("<PillButton flush label={t('common.tryAgain')} onPress={handleTryAgain} />");
      expect(screen).toContain(ns === 'renew' ? "<PillButton flush label={t('renew.success.doneButton')} onPress={handleDone} />" : "<PillButton flush label={t('paySession.success.scanButton')} onPress={handleScanNow} />");
    });
  });

  it('Renew shows no expiry date and no status (the screen does not read either)', () => {
    const screen = stripComments(source('app/renew.tsx'));
    expect(screen).not.toMatch(/expiry|expiresAt|planStatus|plan\.status|StatusChip|statusLabelKey/i);
  });

  it('Pay for session adds only the covers-the-day and lapse lines, under the plan line, and the pay button reads the amount through formatFcfa', () => {
    const screen = stripComments(source('app/pay-session.tsx'));
    expect(screen.indexOf("t('paySession.coversDay')")).toBeGreaterThan(screen.indexOf('<PaymentAmountBlock'));
    expect(screen.indexOf("t('home.sessions.lapseCaption'")).toBeGreaterThan(screen.indexOf("t('paySession.coversDay')"));
    expect(screen).toContain("t('paySession.confirmButton', { amount: plan ? formatFcfa(plan.planPrice, i18n.language) : '' })");
    expect(holes(en.paySession.confirmButton as string)).toEqual(['amount']);
    expect(holes(fr.paySession.confirmButton as string)).toEqual(['amount']);
  });

  it('the faces: warning with Back for a load failure and no plan, info "See the front desk" with Back and no retry for not available', () => {
    const renew = stripComments(source('app/renew.tsx'));
    const pay = stripComments(source('app/pay-session.tsx'));
    expect(renew.match(/tone="warning"/g)).toHaveLength(2);
    expect(renew).not.toContain('tone="info"');
    expect(pay.match(/tone="warning"/g)).toHaveLength(1);
    expect(pay.match(/tone="info"/g)).toHaveLength(1);
    expect(pay.slice(pay.indexOf('tone="info"') - 300, pay.indexOf('tone="info"'))).toContain("paySession.errors.notAvailableTitle");
    expect(pay.slice(pay.indexOf('tone="info"'), pay.indexOf('tone="info"') + 200)).not.toContain('onRetry');
    for (const screen of [renew, pay]) expect(screen.match(/backLabel=\{t\('common.back'\)\}/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it('the shared Timeline: 24-point nodes, the spec, one accessible element per step with title, state word and line, a finite pulse only on the active node, start-edge rail', () => {
    const timeline = stripComments(source('components/ui/Timeline.tsx'));
    expect(timeline).toContain("from '@/lib/ui/timelineSpec'");
    expect(timeline).toContain('useFinitePulse({ low: TIMELINE_PULSE_LOW, runKey })');
    expect(timeline).toContain('accessibilityLabel={line ? `${label}. ${line}` : label}');
    expect(timeline).toContain('{spec.pulses ? <PulsingNode state={state} runKey={runKey} /> : <NodeGlyph state={state} />}');
    expect(timeline).not.toMatch(/supabase|@\/services\/|expo-router|\bt\(|useTranslation/);
    const spec = stripComments(source('lib/ui/timelineSpec.ts'));
    expect(spec).not.toMatch(/react-native|from 'react'/);
    const table = stripComments(source('lib/paymentTimeline.ts'));
    expect(table).not.toMatch(/react-native|from 'react'|supabase|@\/services\//);
  });

  it('the pieces draw only from the shared components: the amount through AmountText with one label, the faces through ErrorFace, the refusal through Banner, the failure moves the focus', () => {
    expect(stripComments(source('components/payment/PaymentAmountBlock.tsx'))).toContain('<AmountText value={amount.value} unit={amount.unit} label={amountSpoken} />');
    expect(stripComments(source('components/payment/PaymentErrorFace.tsx'))).toContain('<ErrorFace title={title} body={body} tone={tone} onRetry={onRetry} />');
    expect(stripComments(source('components/payment/PaymentInitiateError.tsx'))).toContain('<Banner tone={tone} message={message} />');
    const failure = stripComments(source('components/payment/PaymentFailure.tsx'));
    expect(failure).toContain('focusElement(ref);');
    expect(failure).toContain('accessibilityRole="header"');
    expect(stripComments(source('components/payment/PaymentSkeleton.tsx'))).toContain('<SkeletonGroup');
  });

  it('AmountText derives its counts from the value, takes the unit width, carries one joined label and honours fits; the error face has an info tone', () => {
    const amount = stripComments(source('components/ui/AmountText.tsx'));
    expect(amount).toContain('amountCounts(value)');
    expect(amount).toContain('unitEm');
    expect(amount).toContain('accessibilityLabel={label ?? `${value} ${unit}`}');
    expect(amount).toContain("fit !== null && fit.fits && fit.unitPlacement === 'inline'");
    expect(amount).toMatch(/digits\?: number;\s*separators\?: number;/);
    expect(stripComments(source('components/ui/ErrorFace.tsx'))).toContain('errorFaceSpec(theme.colors, tone)');
  });

  it('the copy: no exclamation mark, the timeline texts in both languages with the same holes, and the keys nothing reads are gone', () => {
    for (const catalogue of [en, fr]) {
      expect(catalogue.renew.success && (catalogue.renew.success as Node).title).not.toMatch(/!/);
      expect(catalogue.renew.plan).toBeUndefined();
      expect(catalogue.renew.price).toBeUndefined();
      expect(catalogue.paySession.plan).toBeUndefined();
      expect(catalogue.paySession.price).toBeUndefined();
      expect((catalogue.renew.pending as Node).title).toBeUndefined();
      expect((catalogue.renew.pending as Node).description).toBeUndefined();
      expect((catalogue.paySession.pending as Node).title).toBeUndefined();
      expect((catalogue.paySession.pending as Node).description).toBeUndefined();
    }
    expect(read(en.renew, 'success.title')).toBe('Renewal complete');
    expect(read(en.paySession, 'success.title')).toBe('Paid session confirmed');
    expect(read(en.paymentTimeline, 'steps.sent')).toBe('Request sent');
    expect(read(en.paymentTimeline, 'steps.approve')).toBe('Approve on your phone');
    expect(read(en.paymentTimeline, 'steps.confirmed')).toBe('Confirmed');
    expect(read(en.paymentTimeline, 'lines.approve')).toBe('Confirm the payment in your mobile money prompt. You can leave this screen; the payment continues.');
    expect(read(en.renew, 'pending.stillWaiting')).toBe('Still waiting for confirmation. This can take a minute.');
    expect(read(en.paySession, 'pending.stillWaiting')).toBe('Still waiting for confirmation. This can take a minute.');
    const keys = ['steps.sent', 'steps.approve', 'steps.confirmed', 'lines.sending', 'lines.sendingNoPhone', 'lines.sent', 'lines.sentNoPhone', 'lines.approve', 'lines.notApproved', 'lines.received', 'states.done', 'states.inProgress', 'states.waiting', 'states.notYet', 'states.notApproved', 'stepLabel', 'announce.sent'];
    for (const key of keys) {
      const english = read(en.paymentTimeline, key);
      const french = read(fr.paymentTimeline, key);
      expect(typeof english, `en ${key}`).toBe('string');
      expect(typeof french, `fr ${key}`).toBe('string');
      expect(holes(french as string), key).toEqual(holes(english as string));
    }
    expect(holes(read(en.paymentTimeline, 'lines.sending') as string)).toEqual(['phone']);
    expect(holes(read(en.paymentTimeline, 'stepLabel') as string)).toEqual(['state', 'title']);
    expect(JSON.stringify(en.paymentTimeline)).not.toMatch(/Do not close/i);
  });

  it('every key the screens now read exists in both catalogues, and no key of these namespaces is left unread', () => {
    const screens = `${source('app/renew.tsx')}${source('app/pay-session.tsx')}${source('lib/paymentTimeline.ts')}`;
    const flat = (tree: Node, prefix: string): string[] =>
      Object.entries(tree).flatMap(([name, value]) => (typeof value === 'string' ? [`${prefix}.${name}`] : flat(value, `${prefix}.${name}`)));
    for (const key of [...flat(en.renew, 'renew'), ...flat(en.paySession, 'paySession'), ...flat(en.paymentTimeline, 'paymentTimeline')]) {
      expect(screens, key).toContain(key);
    }
  });

  it('the hex allowlist holds no payment file and only shrank (7 before, 6 now)', () => {
    const allowlist = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(allowlist).not.toContain('src/components/payment/paymentStyles.ts');
    expect(allowlist.length).toBeLessThanOrEqual(6);
  });
});

describe('Notifications (Story 36.12)', () => {
  const file = 'app/notifications.tsx';
  const screen = stripComments(source(file));
  const list = stripComments(source('components/notifications/NotificationsList.tsx'));
  const row = stripComments(source('components/notifications/NotificationRow.tsx'));
  const header = stripComments(source('components/notifications/NotificationsHeader.tsx'));
  const skeleton = stripComments(source('components/notifications/NotificationsSkeleton.tsx'));
  const icon = stripComments(source('components/NotificationIcon.tsx'));
  const view = stripComments(source('lib/notificationsView.ts'));
  const service = stripComments(source('services/notificationHistory.ts'));
  type Node = { [key: string]: string | Node };
  type Catalogue = { notifications: Node };
  const en = JSON.parse(source('locales/en.json')) as Catalogue;
  const fr = JSON.parse(source('locales/fr.json')) as Catalogue;
  const holes = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
  const flat = (tree: Node, prefix: string): string[] => Object.entries(tree).flatMap(([name, value]) => (typeof value === 'string' ? [`${prefix}.${name}`] : flat(value, `${prefix}.${name}`)));

  it('the pure rules are pure: the icon name type, the two locale formatters and a status type, no React, theme, service, Intl or raw date call', () => {
    expect([...view.matchAll(/^import .*$/gm)].map((m) => m[0])).toEqual([
      "import type { IconName } from '@/constants/icons';",
      "import { formatRelativeDay, formatTime } from '@/lib/localeFormat';",
      "import type { StatusRole } from '@/lib/themeResolve';",
    ]);
    expect(view).not.toMatch(/react|useTheme|toLocale|Intl\.|supabase/);
    // The icon and tint of a type are never the gym accent or a literal colour.
    expect(view).not.toMatch(/accent|#[0-9A-Fa-f]{3,8}\b/);
  });

  it('holds no old building block, hex literal (#F87171 is gone), raw date call, Material-style chip or physical side', () => {
    expect(screen).not.toMatch(/StyleSheet\.create|ThemedText|ThemedView|<Pressable|<Card\b|IconChip|ActivityIndicator|formatWithLocale|formatNotificationTimestamp|toLocale|NOTIFICATION_ICON_CHIP/);
    expect(hexLiterals(source(file))).toEqual([]);
    expect(source(file)).not.toContain('#F87171');
    expect(physicalSides(source(file))).toEqual([]);
    for (const piece of [...NOTIFICATION_PIECES, 'components/NotificationIcon.tsx']) {
      expect(hexLiterals(source(piece)), piece).toEqual([]);
      expect(physicalSides(source(piece)), piece).toEqual([]);
      expect(stripComments(source(piece)), piece).not.toMatch(/ThemedText|ThemedView|MaterialIcons|IconChip|textAlign|useGymAccentColor|accentFill/);
    }
  });

  it('components/notifications holds exactly the listed files, and they and the type icon are prop-only', () => {
    expect(readdirSync(path('components/notifications')).sort()).toEqual(NOTIFICATION_PIECES.map((piece) => piece.replace('components/notifications/', '')).sort());
    for (const piece of [...NOTIFICATION_PIECES, 'components/NotificationIcon.tsx']) expect(propOnlyViolations(source(piece)), piece).toEqual([]);
  });

  // UX-DR209, the acceptance criterion of the story: the rows are inside a scroll container below the title row.
  it('renders the rows inside one ScrollView that sits under the title row, so a history of 50 rows can be scrolled to its last row', () => {
    expect(list.match(/<ScrollView\b/g)).toHaveLength(1);
    expect(list.match(/<\/ScrollView>/g)).toHaveLength(1);
    const open = list.indexOf('<ScrollView');
    const close = list.indexOf('</ScrollView>');
    for (const piece of ['<NotificationRow', '<SectionHeader', 'capNote ? (']) {
      const at = list.indexOf(piece);
      expect(at, piece).toBeGreaterThan(open);
      expect(at, piece).toBeLessThan(close);
    }
    expect(list.match(/<NotificationRow\b/g)).toHaveLength(1);
    expect(list).toContain('sections.map((section) => (');
    // Ladder cards (2026-12-06): the hero card first, then each day's rows in one card; an empty history is the hero and the empty state in the same scroll container.
    expect(list.indexOf('<NotificationsHero')).toBeLessThan(list.indexOf('<SectionHeader'));
    expect(list.indexOf('<GroupCard>')).toBeLessThan(list.indexOf('<NotificationRow'));
    expect(list).toContain("{state === 'empty' ? (");
    // The skeleton and the error face take the place of the scroll container, and none of them holds a row.
    for (const state of ["if (state === 'skeleton') return <NotificationsSkeleton />;", "if (state === 'error') {"]) {
      expect(list.indexOf(state), state).toBeGreaterThan(-1);
      expect(list.indexOf(state), state).toBeLessThan(open);
    }
    // The screen composes the header and the list in that order, and never draws a row or a list of its own.
    expect(screen.indexOf('<NotificationsHeader')).toBeGreaterThan(-1);
    expect(screen.indexOf('<NotificationsHeader')).toBeLessThan(screen.indexOf('<NotificationsList'));
    expect(screen).not.toMatch(/<ScrollView|<FlatList|<SectionList|\.map\(\(item/);
    expect(header).not.toMatch(/ScrollView/);
  });

  it('keeps the load flow as the same text: session, member, history, each failure a load error, the finally', () => {
    for (const line of [
      'const { data: sessionData } = await supabase.auth.getSession();',
      'const userId = sessionData.session?.user.id;',
      'const current = await getCurrentMember(userId);',
      'if (!current) {',
      'const result = await getNotificationHistory(current.memberId);',
      'if (result === null) {',
      'setHistory(result);',
      '} catch {',
      '} finally {',
      'setLoading(false);',
      'void load();',
    ]) {
      expect(screen, line).toContain(line);
    }
    expect(screen.match(/setLoadError\(true\);/g)).toHaveLength(4);
    expect(screen.match(/getNotificationHistory\(/g)).toHaveLength(1);
    expect(screen.match(/getCurrentMember\(/g)).toHaveLength(1);
  });

  // The acceptance criterion: handleRowPress still calls markNotificationRead and still rolls back.
  it('handleRowPress marks read only: a read row returns, the optimistic flip, the write, and on false the rollback to unread and then the toast', () => {
    const body = screen.slice(screen.indexOf('const handleRowPress = useCallback('), screen.indexOf('// The rows call one function'));
    for (const line of [
      'if (item.readAt !== null) return;',
      'const optimisticReadAt = new Date().toISOString();',
      'setHistory((prev) => prev.map((row) => (row.id === item.id ? { ...row, readAt: optimisticReadAt } : row)));',
      'const ok = await markNotificationRead(item.id);',
      'if (!ok) {',
      'setHistory((prev) => prev.map((row) => (row.id === item.id ? { ...row, readAt: null } : row)));',
    ]) {
      expect(body, line).toContain(line);
    }
    expect(body.indexOf('const optimisticReadAt')).toBeLessThan(body.indexOf('await markNotificationRead(item.id)'));
    expect(body.indexOf('readAt: null')).toBeGreaterThan(body.indexOf('if (!ok) {'));
    expect(body.indexOf("toast.show(t('notifications.errorMarkReadFailed'), { kind: 'error' });")).toBeGreaterThan(body.indexOf('readAt: null'));
    expect(screen.match(/markNotificationRead\(/g)).toHaveLength(1);
    // A tap navigates nowhere: the only router call is Close.
    expect(screen.match(/router\.\w+\(/g)).toEqual(['router.back(']);
    expect(screen).not.toMatch(/router\.(push|replace|navigate)|Linking|expo-notifications/);
  });

  it('shows the failed-mark toast through the shared toast, hosted inside the modal, and never a Banner or an alert', () => {
    expect(screen).toContain("import { ToastHost, useToast } from '@/components/ui/Toast';");
    expect(screen).toContain('const toast = useToast();');
    expect(screen).toContain('<ToastHost>');
    expect(screen.indexOf('<ToastHost>')).toBeLessThan(screen.indexOf('<NotificationsContent />'));
    expect(screen).not.toMatch(/Banner|Alert|useFocusToast/);
  });

  it('the cap the screen notes is the service default', () => {
    expect(service).toContain('limit = 50,');
    expect(view).toContain('export const NOTIFICATION_LIMIT = 50;');
    expect(service).toContain('return !error && !!data && data.length === 1;');
  });

  it('the title row has the title at the start and Close at the end calling router.back, the summary is the hero card at the top of the list, and neither is in the skeleton', () => {
    expect(header).toContain('<AppHeader title={title} onClose={onClose} />');
    expect(screen).toContain('notificationsHero(history, t)');
    expect(screen).toContain('hero={hero}');
    expect(screen).toContain('const onClose = useCallback(() => router.back(), [router]);');
    expect(screen).toContain("edges={['top', 'left', 'right']}");
    expect(skeleton).not.toMatch(/AppHeader|BackControl|Button|Pressable|onPress|Banner|<Text\b/);
    expect(skeleton.match(/<SkeletonGroup>/g)).toHaveLength(1);
    // The list adds the bottom inset; the screen's SafeAreaView does not (the inset is added once).
    expect(list).toContain('insets.bottom');
  });

  it('draws the states with the shared faces: error face with Try again, empty state with a bell, the one-line cap note', () => {
    expect(list).toContain('<ErrorFace title={errorTitle} body={errorBody} onRetry={onRetry} retrying={retrying} />');
    expect(list).toContain('<EmptyState icon="bell" title={emptyTitle} body={emptyBody} />');
    expect(screen).toContain("t('notifications.capNote', { limit: NOTIFICATION_LIMIT })");
    expect(screen).toContain('screenStateOf({');
    expect(screen).toContain('retrying,');
  });

  it('a row is a memoised primitives-only element with the dot, the type icon, the weights, the two-line body and one accessible label', () => {
    expect(row).toContain('export const NotificationRow = memo(NotificationRowBase);');
    expect(row).toContain("<Text variant={unread ? 'body-strong' : 'body'} themeColor={unread ? undefined : 'textSecondary'}");
    expect(row).toContain("truncate={stacked ? 'none' : 'two-lines'}");
    expect(row).toContain('<NotificationIcon icon={icon} role={role} />');
    expect(row).toContain('backgroundColor: colors.textPrimary');
    expect(row).toContain('accessibilityLabel={label}');
    expect(row).toContain('accessible');
    expect(row.indexOf('styles.dotGutter')).toBeLessThan(row.indexOf('<NotificationIcon'));
    expect(row.indexOf('<NotificationIcon')).toBeLessThan(row.indexOf('styles.rowText'));
    expect(row).toContain('variant="body-small" themeColor="textSecondary" style={styles.rowTime}');
    // The unread state is the dot, the heavier title and the spoken word, not colour alone; a read row is not announced as a button.
    expect(row).toContain("accessibilityRole={unread ? 'button' : undefined}");
    expect(row).not.toMatch(/accessibilityElementsHidden|useState|useEffect|Date\b|toLocale/);
    // The one press handler is stable: the row builds its own from the id.
    expect(row).toContain('const press = useCallback(() => onOpen(id), [onOpen, id]);');
    expect(list).toContain('notificationRowStacks(fontScale)');
  });

  it('the type icon is a 36-point pill in the status tint of its role, with a 20-point glyph in the role text colour, hidden from assistive tech', () => {
    expect(icon).toContain('export const NOTIFICATION_ICON_SIZE = 36;');
    expect(icon).toContain('borderRadius: radiusTokens.pill');
    expect(icon).toContain('useTheme().colors.status[role]');
    expect(icon).toContain('backgroundColor: status.tint');
    expect(icon).toContain('<Icon name={icon} size="sm" tint={status.text} />');
    expect(icon).toContain('importantForAccessibility="no-hide-descendants"');
    expect(icon).toContain('export const NotificationIcon = memo(NotificationIconBase);');
  });

  it('the spoken label and the summary come from the pure rules, and the row key list and handler are stable', () => {
    expect(view).toContain("t(key, { type: notificationTypeName(type, t), title, body, when })");
    expect(view).toContain("t('notifications.summary.unread', { count })");
    expect(screen).toContain('const sections = useMemo(() => buildNotificationSections(history, i18n.language, t), [history, i18n.language, t]);');
    expect(screen).toContain('const onOpen = useCallback(');
    expect(list).toContain('key={item.id}');
    expect(list).toContain('onOpen={onOpen}');
  });

  it('the catalogue has key parity with the same placeholders, the pluralised summary in both languages, the two-sentence empty copy and no exclamation mark', () => {
    const keys = flat(en.notifications, 'notifications');
    expect(flat(fr.notifications, 'notifications').sort()).toEqual(keys.slice().sort());
    const read = (tree: Node, key: string) => key.split('.').slice(1).reduce<string | Node>((node, name) => (node as Node)[name], tree);
    for (const key of keys) expect(holes(read(fr.notifications, key) as string), key).toEqual(holes(read(en.notifications, key) as string));
    expect(read(en.notifications, 'notifications.summary.unread_one')).toBe('{{count}} unread');
    expect(read(en.notifications, 'notifications.summary.allRead')).toBe("You're all caught up");
    expect(read(en.notifications, 'notifications.emptyTitle')).toBe('No notifications yet.');
    expect(read(en.notifications, 'notifications.empty')).toBe('Class reminders and payment updates appear here.');
    expect(JSON.stringify(en.notifications)).not.toContain('!');
    expect(JSON.stringify(fr.notifications)).not.toMatch(/!/);
    // Eight type names plus the fallback.
    expect(Object.keys(en.notifications.type as Node)).toEqual(['n01', 'n02', 'n03', 'n04', 'n05', 'n06', 'n07', 'n08', 'unknown']);
  });

  it('every key of the namespace is read by the screen or the pure rules, and none is left unread', () => {
    const reads = `${screen}${view}`;
    const typeKeys = new Set(flat(en.notifications.type as Node, 'notifications.type'));
    for (const key of flat(en.notifications, 'notifications')) {
      if (typeKeys.has(key)) continue;
      const base = key.replace(/_(one|other)$/, '');
      expect(reads, key).toContain(base);
    }
    for (const key of typeKeys) expect(view, key).toContain(key);
  });

  it('the hex allowlist no longer holds the screen, and only shrank (6 before, 5 now)', () => {
    const allowlist = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(allowlist).not.toContain('src/app/notifications.tsx');
    expect(allowlist.length).toBeLessThanOrEqual(5);
  });
});

describe('the Epic 36 code review fixes', () => {
  const screens = [
    { file: 'app/renew.tsx', service: 'initiateMemberPayment' },
    { file: 'app/pay-session.tsx', service: 'initiateSessionPayment' },
  ] as const;

  describe.each(screens)('the timeline names the number this session sent to ($file)', ({ file }) => {
    const code = stripComments(source(file));

    it('keeps a sentPhone state that only handleConfirm sets, right after the phase becomes sending, and the timeline reads it', () => {
      expect(code).toContain('const [sentPhone, setSentPhone] = useState<string | null>(null);');
      expect(code.match(/setSentPhone\(/g)).toHaveLength(1);
      expect(code).toMatch(/setPhase\('sending'\);\s*setSentPhone\(phoneCheck\.data\);/);
      expect(code).toContain('paymentTimelineSteps(phase, sentPhone, t)');
      expect(code).not.toMatch(/paymentTimelineSteps\(phase, payerPhone/);
    });

    it('a resumed pending payment never sets it (the load flow stays the same text)', () => {
      expect(code).toMatch(/if \(pending\) \{\s*setInitiatedPaymentId\(pending\.paymentId\);\s*setPhase\('pending'\);\s*\}/);
    });
  });

  it('the bottom inset is always applied: FormFrame adds it to the scroll content when there is no pinned action, and does not double it when there is one', () => {
    const frame = stripComments(source('components/ui/FormFrame.tsx'));
    expect(frame).toContain("scrollContentBottomInset(Boolean(action), insets.bottom, keyboardShown)");
    expect(frame).toContain('pinnedBottomPadding(spacingTokens[\'3\'], insets.bottom, keyboardShown)');
  });

  const ANNOUNCED = [
    'components/payment/PaymentPayerPhone.tsx',
    'components/payment/PaymentErrorFace.tsx',
    'components/history/HistoryList.tsx',
    'components/notifications/NotificationsList.tsx',
    'components/profile/ProfileIdentity.tsx',
    'components/progress/ProgressPhotoFrame.tsx',
    'app/plan.tsx',
    'app/history/payment/[id].tsx',
    'app/progress/photo/[id].tsx',
    'app/progress/index.tsx',
    'app/progress/entries.tsx',
    'app/workout-plan.tsx',
  ] as const;

  it('no error or retry row uses a bare accessibilityLiveRegion (iOS ignores it): each goes through LiveAlert, which uses liveRegionProps on Android and announce() elsewhere', () => {
    for (const file of ANNOUNCED) {
      const code = stripComments(source(file));
      expect(code, file).not.toContain('accessibilityLiveRegion');
      expect(code, file).toContain('<LiveAlert');
    }
    const alert = stripComments(source('components/ui/LiveAlert.tsx'));
    expect(alert).toContain("liveRegionProps('polite', Platform.OS)");
    expect(alert).toMatch(/if \(Platform\.OS !== 'android'\) announce\(spoken\);/);
    expect(alert).toMatch(/\}, \[spoken\]\);/);
  });

  it('the payer phone field has an accessible name and reads its hint and error, and the phone input is never disabled by opacity alone', () => {
    const payer = stripComments(source('components/payment/PaymentPayerPhone.tsx'));
    expect(payer).toContain('accessibilityLabel={label}');
    expect(payer).toContain('accessibilityHint={error ? `${error} ${hint}` : hint}');
    const input = stripComments(source('components/ui/PhoneInput.tsx'));
    expect(input).toContain('accessibilityLabel={accessibilityLabel}');
    // Story 37.1 retarget (equal or stricter): the field's hint is the caller's hint (the error first) followed by the example line while that shows, and the disabled look comes
    // from the shared `inputSpec` (the raised fill and the tertiary text, never opacity), called with the real disabled flag.
    expect(input).toContain("const fieldHint = [accessibilityHint, exampleLine].filter(Boolean).join(' ') || undefined;");
    expect(input).toContain('accessibilityHint={fieldHint}');
    expect(input).not.toMatch(/opacity/);
    expect(input).toContain('disabled: Boolean(disabled)');
    const spec = stripComments(source('lib/ui/inputSpec.ts'));
    expect(spec).toContain("background: disabled ? colors.surfaceRaised : colors.surface,");
    expect(spec).toContain("textColor: disabled ? colors.textTertiary : colors.textPrimary,");
  });

  it('Progress asks for a signed photo URL once per reload: a failed or unsignable photo is skipped, and the URL state is returned unchanged when nothing was added', () => {
    const screen = stripComments(source('app/progress/index.tsx'));
    expect(screen).toContain('!(photo.id in photoSignedUrls) && !failedPhotoIds.has(photo.id)');
    expect(screen).toContain('if (!resolved.some(([, url]) => url)) return prev;');
    expect(screen).toContain('}, [screenData, photoSignedUrls, failedPhotoIds]);');
    expect(screen).toMatch(/setSelectedPointIndex\(null\);\s*setFailedPhotoIds\(new Set\(\)\);/);
    expect(screen.match(/getProgressPhotoSignedUrl\(/g)).toHaveLength(1);
  });

  it('Profile keeps the first Save or Cancel tap working with the keyboard up, and keeps Log out under the load-error face', () => {
    const screen = stripComments(source('app/(tabs)/profile.tsx'));
    expect(screen).toContain('<ScrollView keyboardShouldPersistTaps="handled"');
    expect(screen.match(/<ProfileLogOutRow/g)).toHaveLength(1);
    expect(screen).toContain('{!profile.loading && <ProfileLogOutRow onLogOut={profile.handleLogOut} />}');
    expect(screen).toContain('{ready && <ProfileVersionLine version={profile.version} />}');
    // Log out sits after the ready groups, so it is under the error face when they are not drawn.
    expect(screen.indexOf('<ProfileNotifications')).toBeLessThan(screen.indexOf('<ProfileLogOutRow'));
  });

  it('a measurement row speaks the value first and the change after, through the pure rule, in both languages', () => {
    const rows = stripComments(source('components/progress/ProgressMeasurements.tsx'));
    expect(rows).toContain('accessibilityLabel={row.spoken}');
    expect(stripComments(source('app/progress/index.tsx'))).toContain('spoken: measurementRowLabel(row.label, value, delta, t)');
    for (const file of ['locales/en.json', 'locales/fr.json']) {
      const screenKeys = (JSON.parse(source(file)) as { progress: { screen: Record<string, string> } }).progress.screen;
      expect(screenKeys.measurementRowLabel).toContain('{{delta}}');
      expect(screenKeys.measurementRowLabelNoChange).not.toContain('{{delta}}');
    }
  });

  it('the chart tooltip strip grows with the font scale and the gutter margin uses the same value', () => {
    const chart = stripComments(source('components/WeightChart.tsx'));
    expect(chart).toContain('tooltipStripHeight(useWindowDimensions().fontScale)');
    expect(chart).toContain('{ marginTop: strip }');
    expect(chart).toContain('{ height: strip }');
    expect(chart).not.toMatch(/TOOLTIP_STRIP\b/);
  });
});
