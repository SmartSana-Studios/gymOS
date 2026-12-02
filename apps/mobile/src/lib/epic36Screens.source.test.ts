import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 36.1 (NFR-030, DoD-S6): the mobile Vitest has no renderer, so the split of the Profile screen is pinned on the source, in the style of
// `classesScreen.source.test.ts` and `epic35Screens.source.test.ts`. The pieces under `components/profile` are prop-only (no service, no supabase, no router, no data hook),
// the screen only composes, and the hook holds every item of the "must not break" list of EXPERIENCE MA-12 as the same text. Each later story of the epic adds its files
// to EPIC_36_FILES, so the list stays exact; a file that is renamed or removed fails the first test. Story 36.2 restyles Profile and adds the start/end and hex scans to its
// files (this story keeps the old look, so the old physical `left` and `right` of the toast and the three colour literals still live in `profileStyles.ts`).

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

const FORBIDDEN_IMPORT = /from\s+['"](@\/services\/[^'"]*|@\/lib\/supabase|expo-router[^'"]*|@\/lib\/offline-sync-context|@\/hooks\/use-(?!theme['"])[^'"]*)['"]/;
const FORBIDDEN_CALL = /\bfetch\s*\(|\bsupabase\b|\bAlert\b|\buseFocusEffect\b|\buseRouter\b|\buseLocalSearchParams\b/;

/** The reasons a presentation file is not prop-only: a service, supabase, router, offline-context or data-hook import (only `use-theme` is allowed), or a fetch, supabase,
 * Alert, focus-effect or router-hook use. */
export function propOnlyViolations(code: string): string[] {
  const body = stripComments(code);
  const found: string[] = [];
  if (FORBIDDEN_IMPORT.test(body)) found.push('forbidden import');
  if (FORBIDDEN_CALL.test(body)) found.push('forbidden call');
  return found;
}

/** The Profile pieces (Story 36.1), all prop-only. */
const PROFILE_PIECES = [
  'components/profile/ProfileAccountRows.tsx',
  'components/profile/ProfileBodyRows.tsx',
  'components/profile/ProfileEditSection.tsx',
  'components/profile/ProfileIdentity.tsx',
  'components/profile/ProfileLogOutRow.tsx',
  'components/profile/ProfileNoticeModal.tsx',
  'components/profile/ProfileNotifications.tsx',
  'components/profile/ProfilePreferences.tsx',
  'components/profile/ProfileToast.tsx',
  'components/profile/ProfileTrainingRows.tsx',
  'components/profile/profileStyles.ts',
] as const;

/** The Epic 36 screen files, by story. */
const EPIC_36_FILES = [
  // Story 36.1: Profile (the screen composes, the hook holds the logic, the pieces are prop-only, the edit dirty check is pure).
  'app/(tabs)/profile.tsx',
  'hooks/use-profile.ts',
  'lib/profileEdit.ts',
  ...PROFILE_PIECES,
] as const;

describe('the Epic 36 screen files', () => {
  it.each(EPIC_36_FILES)('%s exists', (file) => {
    expect(existsSync(path(file))).toBe(true);
  });

  it.each(EPIC_36_FILES)('%s has no literal sentence', (file) => {
    expect(literalSentences(source(file))).toEqual([]);
  });

  it.each(EPIC_36_FILES)('%s imports no MaterialIcons', (file) => {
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

describe('the Profile pieces are prop-only (Story 36.1)', () => {
  it('components/profile holds exactly the listed files, so a new piece cannot skip the scans', () => {
    const files = readdirSync(path('components/profile')).sort();
    expect(files).toEqual(PROFILE_PIECES.map((file) => file.replace('components/profile/', '')).sort());
  });

  it.each(PROFILE_PIECES)('%s imports no service, supabase, router or data hook and fetches nothing', (file) => {
    expect(propOnlyViolations(source(file))).toEqual([]);
  });

  it('only profileStyles.ts holds a colour literal (the three the old screen held) or a physical side (the toast offsets)', () => {
    expect(hexLiterals(source('components/profile/profileStyles.ts')).sort()).toEqual(['#1F2937', '#F87171', '#F9FAFB']);
    expect(physicalSides(source('components/profile/profileStyles.ts')).sort()).toEqual(['left:', 'right:']);
    for (const file of PROFILE_PIECES.filter((piece) => !piece.endsWith('profileStyles.ts'))) {
      expect(hexLiterals(source(file)), file).toEqual([]);
      expect(physicalSides(source(file)), file).toEqual([]);
    }
    for (const file of ['app/(tabs)/profile.tsx', 'hooks/use-profile.ts', 'lib/profileEdit.ts']) {
      expect(hexLiterals(source(file)), file).toEqual([]);
    }
  });

  it('the hex allowlist swapped Profile for the styles file and did not grow', () => {
    const list = (JSON.parse(readFileSync(fileURLToPath(new URL('../../eslint/hex-allowlist.json', import.meta.url)), 'utf8')) as { files: string[] }).files;
    expect(list).not.toContain('src/app/(tabs)/profile.tsx');
    expect(list).toContain('src/components/profile/profileStyles.ts');
    expect(list.filter((file) => file.includes('components/profile/'))).toEqual(['src/components/profile/profileStyles.ts']);
    expect(list.length).toBeLessThanOrEqual(17);
  });

  it('each piece is a named export that the screen renders, and the first card is the account rows then the preferences', () => {
    const screen = stripComments(source('app/(tabs)/profile.tsx'));
    for (const name of ['ProfileAccountRows', 'ProfileBodyRows', 'ProfileIdentity', 'ProfileLogOutRow', 'ProfileNoticeModal', 'ProfileNotifications', 'ProfilePreferences', 'ProfileToast', 'ProfileTrainingRows']) {
      expect(screen.match(new RegExp(`<${name}\\b`, 'g')), name).toHaveLength(1);
      expect(source(`components/profile/${name}.tsx`)).toContain(`export function ${name}(`);
    }
    expect(screen.indexOf('<ProfileAccountRows')).toBeLessThan(screen.indexOf('<ProfilePreferences'));
    expect(screen).toMatch(/<Card variant="flat">\s*<ProfileAccountRows[\s\S]*?<ProfilePreferences[\s\S]*?<\/Card>/);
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
    expect(screen).toContain('useGymAccentColor()');
    for (const route of ['/history', '/goal', '/calendar', '/badges', '/leaderboard', '/progress']) {
      expect(screen.match(new RegExp(`router\\.push\\('${route}'\\)`, 'g')), route).toHaveLength(1);
    }
    expect(screen).toMatch(/router\.push\(\{ pathname: '\/onboarding\/body-profile', params: \{ from: 'profile' \} \}\)/);
  });

  it('hosts LogEntrySheet (it owns a service) and the first-open notice only while the settings are read', () => {
    expect(screen).toContain('<LogEntrySheet visible={profile.logEntrySheetVisible}');
    expect(screen).toMatch(/\{profile\.noticeView && \(\s*<ProfileNoticeModal/);
    expect(screen).toMatch(/\{profile\.memberId && \(\s*<ProfileNotifications/);
  });

  it('shows everything below the identity only once loaded without an error, in the old order', () => {
    expect(screen).toContain('const ready = !profile.loading && !profile.loadError;');
    const order = ['<ProfileIdentity', '<ProfileAccountRows', '<ProfilePreferences', '<ProfileTrainingRows', '<ProfileBodyRows', '<ProfileNotifications', '<ProfileLogOutRow'].map((tag) => screen.indexOf(tag));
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
    expect(piece).toContain('checked: !quietGymAlertsOptedOut');
    expect(piece).toContain('checked: !classReminderOptedOut');
  });

  it('the load: the member row tie-break, the PGRST116 no-plan state, the unmount guard', () => {
    expect(hook).toContain("memberResult.error?.code === 'PGRST116'");
    expect(hook).toContain("subscriptionResult.error?.code === 'PGRST116'");
    expect(hook).toMatch(/\.order\('created_at', \{ ascending: false \}\)\s*\.order\('id', \{ ascending: false \}\)/);
    expect(hook).toContain('mountedRef.current = false;');
  });
});

describe('the frozen files are untouched (Story 36.1)', () => {
  it('the services and the pure modules the hook reads are byte-identical to HEAD', () => {
    const files = [
      'src/services/leaderboard.ts',
      'src/services/engagement.ts',
      'src/services/notificationPreferences.ts',
      'src/services/weeklyGoal.ts',
      'src/lib/leaderboardView.ts',
      'src/lib/streakReminder.ts',
      'src/lib/weeklyGoalSheet.ts',
      'src/lib/badgesView.ts',
      'src/components/LogEntrySheet.tsx',
      'src/components/AppearanceControl.tsx',
      'src/components/LeaderboardNotice.tsx',
    ];
    const result = spawnSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], { cwd: fileURLToPath(new URL('../..', import.meta.url)) });
    expect(result.status).toBe(0);
  });
});
