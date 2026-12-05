import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 34.3: the mobile Vitest has no renderer, so "the Home components take props only" is pinned on the source. It enumerates components/home/, so a
// twelfth component is covered the day it is added. The rules (status, dates, strings) live in lib/homeView.ts; the loading lives in hooks/use-home-data.ts.

const HOME_DIR = fileURLToPath(new URL('../components/home/', import.meta.url));

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const FORBIDDEN_IMPORT = /from\s+['"][^'"]*(?:\/supabase|services\/|offline-sync-context|use-home-data|use-home-engagement|use-home-celebration)[^'"]*['"]|\buseOfflineSync\b|\buseFocusEffect\b/;
const FORBIDDEN_CALL = /\bnew Date\b|\bDate\.|\.toLocale\w*\(|\bIntl\./;

/** The reasons a component's source breaks the rule; empty when it is clean. */
function violations(code: string): string[] {
  const body = stripComments(code);
  const found: string[] = [];
  if (FORBIDDEN_IMPORT.test(body)) found.push('imports data, sync or focus code');
  if (/\bsupabase\b/.test(body)) found.push('mentions supabase');
  if (FORBIDDEN_CALL.test(body)) found.push('builds or formats a date');
  return found;
}

function components(): string[] {
  return readdirSync(HOME_DIR).filter((name) => /\.tsx$/.test(name)).sort();
}

describe('the Home components take props only (Story 34.3)', () => {
  it('there are the eleven the story names less the two the hero replaced and the header the Ladder bar replaced, plus the hero, the sessions row, the bell badge and the front-desk sheet (34.5), the occupancy meter, session chip, loyalty progress and skeleton (34.6), and no other kind of file beside them', () => {
    expect(components()).toEqual(
      [
        'BellBadge',
        'FrontDeskSheet',
        'HomeDenialNotice',
        'HomeHero',
        'HomeLoadError',
        'HomeOccupancy',
        'HomeOfflineBanner',
        'HomeRecentActivity',
        'HomeSessionsRow',
        'HomeSkeleton',
        'HomeToast',
        'HomeUpcomingClasses',
        'HomeWorkoutSection',
        'LoyaltyProgress',
        'OccupancyMeter',
        'SessionChip',
      ].map((name) => `${name}.tsx`),
    );
    expect(readdirSync(HOME_DIR).filter((name) => !/\.tsx$/.test(name))).toEqual([]);
  });

  it.each(components())('%s imports no supabase, service, sync or focus code and builds no date', (name) => {
    expect(violations(readFileSync(`${HOME_DIR}${name}`, 'utf8'))).toEqual([]);
  });

  it('the scan can see a violation (positive control: a component that imports supabase fails)', () => {
    expect(violations(`import { supabase } from '@/lib/supabase';\nexport function X() { return null; }`).length).toBeGreaterThan(0);
    expect(violations(`import { getRecentCheckIns } from '@/services/checkin';`)).toContain('imports data, sync or focus code');
    expect(violations(`import { useOfflineSync } from '@/lib/offline-sync-context';`)).toContain('imports data, sync or focus code');
    expect(violations(`import { useFocusEffect } from 'expo-router';`)).toContain('imports data, sync or focus code');
    expect(violations(`const label = new Date(value).toLocaleDateString('en');`)).toContain('builds or formats a date');
    // Clean code, including the two hooks the story allows.
    expect(violations(`import { useTranslation } from 'react-i18next';\nimport { useTheme } from '@/hooks/use-theme';`)).toEqual([]);
  });
});

describe('Home is composed from its pieces (Story 34.3)', () => {
  const screen = stripComments(readFileSync(fileURLToPath(new URL('../app/(tabs)/index.tsx', import.meta.url)), 'utf8'));
  const hook = stripComments(readFileSync(fileURLToPath(new URL('../hooks/use-home-data.ts', import.meta.url)), 'utf8'));

  it('the screen loads nothing itself and stays small', () => {
    expect(screen).not.toMatch(/supabase|services\/|useOfflineSync|useFocusEffect|new Date|toLocale/);
    expect(screen).toContain('useHomeData()');
    expect(screen.split('\n').length).toBeLessThan(250);
  });

  it('the data hook keeps the subscription read unfiltered by status', () => {
    expect(hook).toContain('getOwnSubscriptionWithPlan(');
    expect(hook).not.toMatch(/\.eq\('status'/);
  });
});

// Story 34.6: the stack below the hero, every state, and the carried closure items, pinned on the source (the suite has no renderer).
describe('Home below the hero (Story 34.6)', () => {
  const read = (path: string) => stripComments(readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8'));
  const screen = read('app/(tabs)/index.tsx');
  const hook = read('hooks/use-home-data.ts');

  it('the screen draws the four faces through screenStateOf: a skeleton instead of a spinner, the error face, the content, and the inline Refresh row', () => {
    expect(screen).toContain('screenStateOf(');
    expect(screen).toContain('<HomeSkeleton');
    expect(screen).toContain('<HomeLoadError');
    expect(screen).toContain('<RefreshRow');
    expect(screen).not.toContain('ActivityIndicator');
    expect(screen).not.toMatch(/<Card\b|from '@\/components\/ui\/Card'/);
  });

  it('the Refresh row and the scroll view call the one handleRefresh, and the scroll view exposes a Refresh action', () => {
    expect(screen).toContain('accessibilityActions={refreshActions}');
    expect(screen).toContain("name: 'refresh'");
    expect(screen).toContain("t('common.refresh')");
    expect(screen.match(/home\.handleRefresh\(\)/g)?.length).toBe(3); // the pull, the Refresh row, the accessibility action
    expect(screen).toContain('<RefreshControl');
  });

  it('the Refresh row adds no request: lastUpdatedAt is set once, on the success path of the load already there, and never stored', () => {
    expect(hook.match(/setLastUpdatedAt\(/g)).toHaveLength(1);
    expect(hook.indexOf('setLastUpdatedAt(Date.now())')).toBeGreaterThan(hook.indexOf('getUnreadNotificationCount(memberResult.data.id)'));
    expect(hook.indexOf('setLastUpdatedAt(Date.now())')).toBeLessThan(hook.indexOf('if (isCurrent() && !hasLoadedOnceRef.current) setLoadError(true);'));
    expect(hook).not.toMatch(/AsyncStorage|SecureStore|localStorage/);
    // The request guard and the first-load flag are as they were.
    expect(hook).toContain('const requestId = ++requestIdRef.current;');
    expect(hook).toContain('if (!hasLoadedOnceRef.current) setLoading(true);');
    expect(hook).toContain('if (isCurrent() && !hasLoadedOnceRef.current) setLoadError(true);');
  });

  it('nothing under the hero is a card or an icon chip, and no list row is the old ListItem (the hero is the one module with chrome)', () => {
    for (const name of components().filter((file) => file !== 'HomeHero.tsx')) {
      const body = stripComments(readFileSync(`${HOME_DIR}${name}`, 'utf8'));
      expect(body, name).not.toMatch(/components\/ui\/(Card|ListItem|IconChip)'/);
    }
    const rewards = read('components/RewardsCard.tsx');
    expect(rewards).not.toMatch(/components\/ui\/(Card|ListItem|IconChip)'|<Card\b|<IconChip\b/);
    expect(rewards).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('the RewardsCard effects are not moved or edited (Story 20.6): the same reads, the record-then-show latch and the view builder', () => {
    const rewards = read('components/RewardsCard.tsx');
    expect(rewards).toContain('void readSeenGrants(scope).then((ids) => {');
    expect(rewards).toContain('void recordSeenGrants(scope, pending.grantIds).then((ok) => {');
    expect(rewards).toContain('const view = useMemo(() => buildRewardsView(data, planType, seen), [data, planType, seen]);');
    expect(rewards).toContain('setShown({ data, headline: pending });');
    expect(rewards).toContain("setSeenState((prev) => (prev && prev.scope === scope ? { scope, ids: new Set([...prev.ids, ...pending.grantIds]) } : prev));");
    expect(rewards).toContain('}, [data, pending, scope]);');
  });

  it('the toast is the shared Toast with no timer of its own, and the error face is the shared ErrorFace', () => {
    const toast = read('components/home/HomeToast.tsx');
    expect(toast).toContain("from '@/components/ui/Toast'");
    expect(toast).not.toMatch(/setTimeout|setInterval|#[0-9a-fA-F]{3,8}\b/);
    expect(read('components/home/HomeLoadError.tsx')).toContain('<ErrorFace');
  });

  it('the loyalty block is one accessibility element, the occupancy meter is labelled by its word, and the segments are hidden from assistive technology', () => {
    const loyalty = read('components/home/LoyaltyProgress.tsx');
    expect(loyalty.match(/\baccessible\b/g)).toHaveLength(1);
    expect(loyalty).toContain('accessibilityElementsHidden');
    expect(loyalty).toContain('accessibilityLabel={label}');
    const meter = read('components/home/OccupancyMeter.tsx');
    expect(meter).toContain('accessibilityLabel={word}');
    expect(meter).toContain('accessibilityElementsHidden');
    expect(meter).not.toMatch(/useAccent|useGymAccentColor|status\./);
  });

  it('Home has no hex literal left in any file it draws with, including the old occupancy colours', () => {
    for (const path of ['app/(tabs)/index.tsx', 'components/RewardsCard.tsx', 'components/StampSegments.tsx', 'components/HomeStreakLine.tsx', 'lib/homeStackSpec.ts', ...components().map((name) => `components/home/${name}`)]) {
      expect(read(path), path).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    }
    expect(read('app/(tabs)/index.tsx')).not.toContain('OCCUPANCY_COLORS');
  });

  it('the generic error says nothing about a connection or billing, in either language; the offline sentence is the check-in one', () => {
    for (const locale of ['en', 'fr']) {
      const home = JSON.parse(readFileSync(fileURLToPath(new URL(`../locales/${locale}.json`, import.meta.url)), 'utf8')).home;
      for (const key of ['errorLoadFailed', 'errorLoadBody']) {
        expect(home[key], `${locale} ${key}`).not.toMatch(/connection|connexion|billing|invoice|paiement|payment|facture|subscription|abonnement/i);
        expect(home[key]).not.toContain('!');
      }
      expect(home.errorOffline).not.toContain('!');
      expect(home.recentActivityEmpty).not.toContain('!');
    }
    const en = JSON.parse(readFileSync(fileURLToPath(new URL('../locales/en.json', import.meta.url)), 'utf8'));
    expect(en.home.errorOffline).toBe("You're offline. Check-in still works.");
    expect(en.home.recentActivityEmpty).toBe('No recent activity');
  });
});
