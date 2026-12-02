import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 32.10 AC 1 to 6: source-reading pins (the mobile suite has no component renderer) for the nine feedback components, the skeleton's one animated value
// and native driver, the toast's single timer, the design check section and the strings.

const SRC = fileURLToPath(new URL('../..', import.meta.url));
const ROOT = join(SRC, '../../..');
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

const COMPONENTS = ['Banner', 'Toast', 'StatusChip', 'ErrorFace', 'EmptyState', 'Skeleton', 'NoticeCard', 'PermissionNotice', 'RefreshRow'] as const;
const source = (name: (typeof COMPONENTS)[number]) => read(`components/ui/${name}.tsx`);

/** Source with comments removed, so a pin on code is not fooled by prose about it. */
function code(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.ts$/.test(name)) out.push(path);
  }
  return out;
}

describe('the nine components and their pure files exist (the story file list)', () => {
  it('has every file the story names', () => {
    for (const name of COMPONENTS) expect(existsSync(join(SRC, `components/ui/${name}.tsx`)), name).toBe(true);
    for (const file of ['lib/screenState.ts', 'lib/toastTiming.ts', 'lib/voiceRules.test.ts', 'lib/ui/feedbackSpec.ts']) expect(existsSync(join(SRC, file)), file).toBe(true);
  });
});

describe('every component (DoD-S1, S4, S5)', () => {
  it.each(COMPONENTS)('%s: no colour literal, no left or right, no shadow, no hard-coded font', (name) => {
    const text = code(source(name));
    expect(text).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(text).not.toMatch(/rgba?\(/);
    expect(text).not.toMatch(/\b(margin|padding|border)(Left|Right)\b|\b(left|right):|textAlign:\s*['"](left|right)['"]/);
    expect(text).not.toMatch(/shadow|elevation/i);
    expect(text).not.toMatch(/fontFamily|fontSize/);
  });

  it.each(['Banner', 'StatusChip', 'ErrorFace', 'EmptyState', 'Skeleton', 'NoticeCard', 'PermissionNotice', 'RefreshRow'] as const)(
    '%s is memoised and builds its styles at module level',
    (name) => {
      const text = code(source(name));
      expect(text).toMatch(/export const \w+ = memo\(/);
      expect(text).toContain('StyleSheet.create(');
    },
  );

  it('reads colours from the theme through the spec, never a gym accent for status', () => {
    for (const name of ['Banner', 'StatusChip', 'NoticeCard', 'ErrorFace', 'EmptyState', 'Toast'] as const) {
      expect(code(source(name)), name).toContain('useTheme()');
      expect(code(source(name)), name).not.toMatch(/useAccent|useGymAccentColor|accentFill|accentText/);
    }
  });
});

describe('Banner (AC 1)', () => {
  const banner = code(source('Banner'));

  it('has no danger tone and takes any string', () => {
    expect(banner).not.toMatch(/danger/i);
    expect(banner).toContain('message: string;');
    expect(banner).toContain("from '@/lib/ui/feedbackSpec'");
  });

  it('is announced politely: a live region on Android, announce() elsewhere, never both and never assertive', () => {
    expect(banner).toContain("liveRegionProps('polite', Platform.OS)");
    expect(banner).toContain("Platform.OS !== 'android'");
    expect(banner).toContain('announce(message)');
    expect(banner).not.toMatch(/assertive|accessibilityRole="alert"|role="alert"/);
  });

  it('shows "Got it" from common.gotIt only when asked, as a tertiary-looking text action with a 44 target', () => {
    expect(banner).toContain("t('common.gotIt')");
    expect(banner).toContain('onDismiss ?');
    expect(banner).toContain('TOUCH_MIN.ios');
    expect(banner).toContain('hitSlopFor(');
  });

  it('"Got it" follows the tertiary rule: underline only under Increase Contrast, and press feedback (Story 34.5)', () => {
    expect(banner).toContain('useHighContrast()');
    expect(banner).toContain('highContrast && styles.underline');
    expect(banner).not.toMatch(/\[styles\.underline,/);
    expect(banner).toContain('textActionLook(pressed, highContrast, reduceMotion)');
  });
});

describe('Toast (AC 2)', () => {
  const toast = code(source('Toast'));

  it('keeps no timer of its own (Story 34.5: the state machine is createToastTimer in the timing file), reads the Android recommended timeout and uses the native driver', () => {
    expect(toast).not.toMatch(/setTimeout\(|clearTimeout\(/);
    expect(toast).toContain('createToastTimer(');
    expect(toast).toContain('timer.cancel()');
    expect(toast).toContain("from '@/lib/toastTiming'");
    expect(toast).toContain('toastDurationMs(');
    expect(toast).toContain('AccessibilityInfo.getRecommendedTimeoutMillis(');
    expect(toast).toContain("Platform.OS === 'android'");
    expect(toast).toContain('useNativeDriver: true');
    expect(toast).not.toContain('useNativeDriver: false');
    expect(toast).not.toContain('setInterval');
  });

  it('sits above the tab bar, pauses while touched and shows one at a time through the reducer', () => {
    expect(toast).toContain('BottomTabInset');
    expect(toast).toContain('onTouchStart={pause}');
    expect(toast).toContain('onTouchEnd={resume}');
    expect(toast).toContain('onTouchCancel={resume}');
    expect(toast).toContain('toastReducer');
    expect(toast).toContain('key={state.current.id}');
  });

  it('has no status colour: the error toast is a leading warning-circle in inverse-text', () => {
    expect(toast).toContain('spec.errorIcon');
    expect(toast).toContain('color="inverse-text"');
    expect(toast).not.toMatch(/status\./);
  });

  it('is announced politely and honours Reduce Motion (fade only)', () => {
    expect(toast).toContain("liveRegionProps('polite', Platform.OS)");
    expect(toast).toContain('announce(item.message)');
    expect(toast).toContain('useReduceMotion()');
    expect(toast).toContain('reduceMotion ? undefined');
  });

  it('outside a ToastHost show() is reported once through Sentry in production and warns in development (Story 34.5)', () => {
    expect(toast).toContain('createMissingHostReporter(');
    expect(toast).toContain('Sentry.captureException(');
    expect(toast).toContain('if (__DEV__) console.warn(MISSING_HOST_MESSAGE);');
  });

  it('exports a host and a hook, and the four hand-rolled toasts and use-focus-toast are left alone', () => {
    expect(toast).toContain('export function ToastHost');
    expect(toast).toContain('export function useToast');
    expect(read('hooks/use-focus-toast.ts')).toContain('export const TOAST_MS = 3000;');
    for (const file of ['app/(tabs)/index.tsx', 'app/(tabs)/classes/index.tsx', 'app/(tabs)/streak/index.tsx', 'app/(tabs)/profile.tsx']) {
      expect(read(file), file).not.toContain('@/components/ui/Toast');
    }
  });
});

describe('ErrorFace, EmptyState, PermissionNotice (AC 3)', () => {
  it('the error face is never red, never says Network error, and reuses common.tryAgain on a secondary button', () => {
    const face = code(source('ErrorFace'));
    expect(face).not.toMatch(/danger|Network error/i);
    expect(face).toContain("t('common.tryAgain')");
    expect(face).toContain('variant="secondary"');
    expect(face).toContain('errorFaceSpec(');
  });

  it('the empty state is start-aligned, never centred, with at most one secondary action and an image slot', () => {
    const empty = code(source('EmptyState'));
    expect(empty).toContain("alignItems: 'flex-start'");
    expect(empty).not.toMatch(/alignItems:\s*'center'|justifyContent:\s*'center'|textAlign:\s*'center'/);
    expect(empty.match(/<Button\b/g) ?? []).toHaveLength(1);
    expect(empty).toContain('variant="secondary"');
    expect(empty).toContain('image?: ReactNode;');
    expect(empty).toContain('paddingTop: spec.topSpace');
  });

  it('the permission notice is one line plus Open settings, reusing checkin.openSettings', () => {
    const notice = code(source('PermissionNotice'));
    expect(notice).toContain("t('checkin.openSettings')");
    expect(notice).toContain('lock-simple');
    expect(notice).toContain('Linking.openSettings()');
    expect(notice.match(/<Button\b/g) ?? []).toHaveLength(1);
  });
});

describe('Skeleton, NoticeCard, RefreshRow (AC 4)', () => {
  const skeleton = code(source('Skeleton'));

  it('one animated value per group, not per block, on the native driver, finite and static under Reduce Motion', () => {
    expect(skeleton.match(/new Animated\.Value\(/g) ?? []).toHaveLength(1);
    expect(skeleton.match(/Animated\.timing\(/g) ?? []).toHaveLength(1);
    expect(skeleton).toContain('useNativeDriver: true');
    expect(skeleton).not.toContain('useNativeDriver: false');
    expect(skeleton).not.toContain('Animated.loop');
    expect(skeleton).toContain('toValue: SKELETON_PLAN.cycles');
    expect(skeleton).toContain('duration: SKELETON_PLAN.totalMs');
    expect(skeleton).toContain('if (reduceMotion || SKELETON_PLAN.cycles === 0) return;');
    expect(skeleton).toContain('useReduceMotion()');
  });

  it('the block reads the group value from context and starts no animation of its own', () => {
    const block = skeleton.slice(skeleton.indexOf('function SkeletonBase'));
    expect(block).toContain('useContext(SkeletonContext)');
    expect(block).not.toMatch(/Animated\.(Value|timing|loop|spring)\(/);
    expect(block).not.toContain('useEffect');
  });

  // Story 34.6, Epic 32 closure item 2.
  it('the group takes its accessibility label from the catalogue unless given one, and an empty label hides it', () => {
    expect(skeleton).toContain("t('common.loading')");
    expect(skeleton).toContain('label ?? t(');
    expect(skeleton).toContain("const labelled = text !== '';");
    expect(skeleton).toContain('accessibilityElementsHidden={!labelled}');
    expect(JSON.parse(read('locales/en.json')).common.loading).toBe('Loading');
    expect(JSON.parse(read('locales/fr.json')).common.loading).toBe('Chargement');
  });

  it('a pulse, not a travelling shimmer: no translate, no gradient, opacity only', () => {
    expect(skeleton).not.toMatch(/translate|LinearGradient|shimmer/i);
    expect(skeleton).toContain('opacity');
  });

  it('the notice card has one tertiary action and no shadow', () => {
    const card = code(source('NoticeCard'));
    expect(card.match(/<Button\b/g) ?? []).toHaveLength(1);
    expect(card).toContain('variant="tertiary"');
    expect(card).toContain('noticeCardSpec(');
  });

  it('the notice card (Story 35.5) takes children, an accessibility label that makes it one element, and an optional body', () => {
    const card = code(source('NoticeCard'));
    expect(card).toContain('body?: string;');
    expect(card).toContain('children?: ReactNode;');
    expect(card).toContain('accessibilityLabel?: string;');
    expect(card).toContain('{children}');
    expect(card).toMatch(/accessibilityLabel \? \{ accessible: true, accessibilityLabel \} : null/);
    expect(card).toMatch(/accessibilityLabel \? HIDDEN : null/);
    expect(card).toContain("accessibilityRole={accessibilityLabel ? undefined : 'header'}");
  });

  it('the refresh row reuses engage.updatedAt and formatClockTime, and exposes a Refresh accessibility action', () => {
    const row = code(source('RefreshRow'));
    expect(row).toContain("t('engage.updatedAt', { time })");
    expect(row).toContain('formatClockTime(');
    expect(row).toContain("t('common.refresh')");
    expect(row).toContain('accessibilityActions={actions}');
    expect(row).toContain("{ name: 'refresh', label }");
    expect(row).toContain('variant="tertiary"');
  });
});

describe('no screen adopts the new components in this story (AC 2, AC 4)', () => {
  // Story 34.4: Home's hero is the first screen piece to adopt one (StatusChip). Story 34.5: the two Home notices adopt Banner. Each later screen story that adopts one adds its file here, so the list stays exact.
  // Story 34.6: the screen (RefreshRow) and four pieces under it (ErrorFace, Skeleton, Toast) adopt the rest.
  // Story 34.8: Check In adopts Banner for its offline notice.
  // Story 35.2: Classes (Banner on the screen; the shared faces, chips and Refresh row in the two lists; the skeleton and the toast in their own files).
  // Story 35.3: Calendar (the Refresh row on the screen; the banner, the error face and the skeleton in the panel; the skeleton in the grid).
  // Story 35.4: Streak (the skeleton in the hero file, the toast in its own file, the error face in the ring section).
  // Story 35.6: Streak (the Refresh row on the screen; the skeleton and the error face in the standing row).
  // Story 35.7: Leaderboard (the banner, empty state, error face, skeleton and Refresh row on the screen; the warning banner in the notice).
  // Story 35.8: Goal sheet (the error face and the skeleton).
  // Story 35.9: Badges (the banner, error face and Refresh row on the screen; the skeleton in the tile file).
  const ADOPTERS = [
    'app/(tabs)/checkin.tsx',
    'app/(tabs)/classes/index.tsx',
    // Story 36.9: History (the warning banner on the screen; the empty state, error face and Refresh row in the list; the skeleton and the status chip in their own files).
    'app/(tabs)/history/index.tsx',
    // Story 36.8: the receipt (the error face; the skeleton and the status chip in their own files).
    'app/(tabs)/history/payment/[id].tsx',
    'app/(tabs)/index.tsx',
    'app/(tabs)/streak/index.tsx',
    // Story 36.3: the one ToastHost, mounted at the root.
    'app/_layout.tsx',
    'app/badges.tsx',
    'app/calendar.tsx',
    'app/goal.tsx',
    'app/leaderboard.tsx',
    // Story 36.12: Notifications (the shared toast on the screen; the empty state and error face in the list, the skeleton in its own file).
    'app/notifications.tsx',
    // Story 37.7: the plan step (the error face and the neutral no-plan banner; the skeleton in its own file).
    'app/onboarding/plan.tsx',
    // Story 37.5: the profile step (the neutral permission notice for a denied photo permission).
    'app/onboarding/profile.tsx',
    // Story 36.8: the membership plan (the error face and the neutral no-subscription banner; the skeleton and the status chip in their own files).
    'app/plan.tsx',
    // Story 36.6: the entries list (the connectivity banner, error face, empty state and Refresh row; the skeleton in its own file).
    'app/progress/entries.tsx',
    // Story 36.5: Progress (the banners, error face, empty state and Refresh row on the screen; the skeleton in its own file).
    'app/progress/index.tsx',
    // Story 36.7: the workout plan (the cached, failed-save and neutral suspended banners, error face, empty state and Refresh row on the screen; the skeleton in its own file).
    'app/workout-plan.tsx',
    'components/BadgeTile.tsx',
    'components/CalendarGrid.tsx',
    'components/CalendarPanel.tsx',
    'components/ClassesAvailableList.tsx',
    'components/ClassesBookingsList.tsx',
    'components/ClassesSkeleton.tsx',
    'components/ClassesToast.tsx',
    'components/ComebackCard.tsx',
    'components/LeaderboardHomeCard.tsx',
    'components/LeaderboardNotice.tsx',
    // Story 36.3: the Log entry sheet (a warning banner, the toast, the permission notice) and its photo field.
    'components/LogEntryPhotoField.tsx',
    'components/LogEntrySheet.tsx',
    'components/ShieldNoticeRow.tsx',
    'components/StreakHero.tsx',
    'components/StreakToast.tsx',
    'components/WeeklyRingCard.tsx',
    'components/history/HistoryList.tsx',
    'components/history/HistoryPaymentRow.tsx',
    'components/history/HistorySkeleton.tsx',
    'components/home/HomeDenialNotice.tsx',
    'components/home/HomeHero.tsx',
    'components/home/HomeLoadError.tsx',
    'components/home/HomeOfflineBanner.tsx',
    'components/home/HomeSkeleton.tsx',
    'components/home/HomeToast.tsx',
    'components/notifications/NotificationsList.tsx',
    'components/notifications/NotificationsSkeleton.tsx',
    // Story 36.11: Renew and Pay for session (the error face, the refusal banner and the skeleton, each in its own prop-only piece).
    'components/payment/PaymentErrorFace.tsx',
    'components/payment/PaymentInitiateError.tsx',
    'components/payment/PaymentSkeleton.tsx',
    // Story 36.8: the plan's summary (the status chip) and skeleton; the receipt's summary (the status chip) and skeleton are listed below, after Progress.
    // Story 37.7: the onboarding plan step's skeleton.
    'components/plan/OnboardingPlanSkeleton.tsx',
    'components/plan/PlanSkeleton.tsx',
    'components/plan/PlanSummary.tsx',
    // Story 36.2: Profile's error face, skeleton, toast and photo-permission notice.
    'components/profile/ProfileEditSection.tsx',
    'components/profile/ProfileIdentity.tsx',
    'components/profile/ProfileSkeleton.tsx',
    'components/profile/ProfileToast.tsx',
    'components/progress/ProgressEntriesSkeleton.tsx',
    'components/progress/ProgressSkeleton.tsx',
    'components/receipt/ReceiptSkeleton.tsx',
    'components/receipt/ReceiptSummary.tsx',
    'components/workout/WorkoutPlanSkeleton.tsx',
  ];

  it('nothing outside components/ui and the design check page imports them, except the screen pieces listed', () => {
    const adopters = sourceFiles(SRC)
      .filter((file) => !file.includes(`${join(SRC, 'components/ui')}/`) && !file.endsWith('dev/DesignCheck.tsx'))
      .filter((file) => /@\/components\/ui\/(Banner|Toast|StatusChip|ErrorFace|EmptyState|Skeleton|NoticeCard|PermissionNotice|RefreshRow)['"]/.test(readFileSync(file, 'utf8')))
      .map((file) => file.slice(SRC.length));
    expect(adopters).toEqual(ADOPTERS);
  });

  it('the screen-state rule is called by Home (Story 34.6), the two Classes lists (Story 35.2) and Progress (Story 36.5); each later screen story adds its screen here', () => {
    const adopters = sourceFiles(SRC)
      .filter((file) => !file.endsWith('lib/screenState.ts'))
      .filter((file) => /from '@\/lib\/screenState'/.test(readFileSync(file, 'utf8')))
      .map((file) => file.slice(SRC.length));
    // Story 36.5: Progress adds its screen (first load, error, empty and kept-on-refresh through `screenStateOf`).
    // Story 36.6: the entries list adds its screen.
    // Story 36.7: the workout plan adds its screen.
    // Story 36.8: the plan and the receipt add their screens.
    // Story 36.9: History adds its screen and its list (the list reads the face type).
    // Story 36.12: Notifications adds its screen and its list.
    // Story 37.7: the onboarding plan step adds its screen.
    expect(adopters).toEqual(['app/(tabs)/history/index.tsx', 'app/(tabs)/history/payment/[id].tsx', 'app/(tabs)/index.tsx', 'app/notifications.tsx', 'app/onboarding/plan.tsx', 'app/plan.tsx', 'app/progress/entries.tsx', 'app/progress/index.tsx', 'app/workout-plan.tsx', 'components/ClassesAvailableList.tsx', 'components/ClassesBookingsList.tsx', 'components/history/HistoryList.tsx', 'components/notifications/NotificationsList.tsx']);
  });
});

describe('the design check page (AC 6)', () => {
  const page = read('dev/DesignCheck.tsx');

  it('has a Feedback section that shows every component, in both themes', () => {
    expect(page).toMatch(/\n\s+Feedback\n/);
    for (const tag of ['<Banner tone="warning"', '<Banner tone="info"', '<Banner tone="neutral"', '<StatusChip', '<ErrorFace', '<EmptyState', '<PermissionNotice', '<NoticeCard', '<SkeletonGroup', '<RefreshRow', 'toast.show(']) {
      expect(page, tag).toContain(tag);
    }
    expect(page).toContain('<ToastHost>');
    expect(page).toContain('<FeedbackRows />');
    expect(page).toMatch(/SCHEMES\.map\(\(scheme\) => \(\s*<SchemeColumn key=\{scheme\} scheme=\{scheme\}>\s*<FeedbackRows \/>/);
  });

  it('can replay the skeleton and shows a toast, an error toast and two at once', () => {
    expect(page).toContain('setSkeletonRun');
    expect(page).toContain("{ kind: 'error' }");
    expect(page).toContain("toast.show('Second message waits')");
  });
});

describe('strings (AC 1, AC 3, AC 4)', () => {
  const en = JSON.parse(read('locales/en.json'));
  const fr = JSON.parse(read('locales/fr.json'));

  it('Got it and Refresh exist in both languages; the reused keys are still there', () => {
    expect(en.common.gotIt).toBe('Got it');
    expect(fr.common.gotIt).toBe('Compris');
    expect(en.common.refresh).toBe('Refresh');
    expect(fr.common.refresh).toBe('Actualiser');
    for (const catalogue of [en, fr]) {
      expect(typeof catalogue.common.tryAgain).toBe('string');
      expect(typeof catalogue.checkin.openSettings).toBe('string');
      expect(typeof catalogue.engage.updatedAt).toBe('string');
    }
  });

  it('the written decision is in docs/decisions.md', () => {
    expect(readFileSync(join(ROOT, 'docs/decisions.md'), 'utf8')).toContain('Feedback and state components');
  });
});
