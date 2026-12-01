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
  it('there are the eleven the story names less the two the hero replaced, plus the hero, the sessions row, the bell badge and the front-desk sheet, and no other kind of file beside them', () => {
    expect(components()).toEqual(
      [
        'BellBadge',
        'FrontDeskSheet',
        'HomeDenialNotice',
        'HomeHeader',
        'HomeHero',
        'HomeLoadError',
        'HomeOccupancyPill',
        'HomeOfflineBanner',
        'HomeRecentActivity',
        'HomeSessionsRow',
        'HomeToast',
        'HomeUpcomingClasses',
        'HomeWorkoutSection',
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
