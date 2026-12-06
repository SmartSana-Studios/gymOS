import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 35.1: the mobile Vitest has no renderer (node environment), so the split of the Classes screen is pinned on the source. The two list components take rows,
// flags and callbacks as props: they import nothing from `@/services/*`, `@/lib/supabase` or `expo-router`, call no fetch or supabase, and never raise an
// Alert (the cancel confirm lives in the hook). The files are listed by name so the test fails if one is renamed or removed. The rules of the rows are in
// classBookings.test.ts and the loading and booking behaviour is unchanged from the screen they were moved out of.

function source(path: string): string {
  return readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8');
}

function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const FORBIDDEN_IMPORT = /from\s+['"](@\/services\/[^'"]*|@\/lib\/supabase|expo-router[^'"]*)['"]/;
const FORBIDDEN_CALL = /\bfetch\s*\(|\bsupabase\b|\bAlert\b/;

/** The reasons a presentation file is not prop-only: a forbidden import, or a fetch, supabase or Alert use. */
function violations(code: string): string[] {
  const body = stripComments(code);
  const found: string[] = [];
  if (FORBIDDEN_IMPORT.test(body)) found.push('forbidden import');
  if (FORBIDDEN_CALL.test(body)) found.push('forbidden call');
  return found;
}

// Story 35.2: the new presentation files are prop-only too (the day strip, the day header, the skeleton, the toast, the empty-image slot and the styles).
const COMPONENTS = [
  'components/ClassesAvailableList.tsx',
  'components/ClassesBookingsList.tsx',
  'components/DayStrip.tsx',
  'components/ClassesDayHeader.tsx',
  'components/ClassesSkeleton.tsx',
  'components/ClassesToast.tsx',
  'components/classesEmptyImage.ts',
  'components/classesStyles.ts',
] as const;

describe('the Classes list components are prop-only (Story 35.1)', () => {
  it.each(COMPONENTS)('%s exists and imports no service, supabase or router, and fetches nothing', (path) => {
    expect(existsSync(fileURLToPath(new URL(`../${path}`, import.meta.url)))).toBe(true);
    expect(violations(source(path))).toEqual([]);
  });

  it('the scanner can see a forbidden import and call (positive control)', () => {
    expect(violations(`import { listBookableClassSessions } from '@/services/classes';`)).toEqual(['forbidden import']);
    expect(violations(`import { supabase } from '@/lib/supabase';`)).toEqual(['forbidden import', 'forbidden call']);
    expect(violations(`import { useRouter } from "expo-router";`)).toEqual(['forbidden import']);
    expect(violations(`const r = await fetch(url);`)).toEqual(['forbidden call']);
    expect(violations(`Alert.alert('x');`)).toEqual(['forbidden call']);
    expect(violations(`import type { AvailableRow } from '@/lib/classBookings'; // see @/services/classes`)).toEqual([]);
  });

  it('the row types come through lib/classBookings.ts', () => {
    expect(source('components/ClassesAvailableList.tsx')).toContain("from '@/lib/classBookings'");
    expect(source('components/ClassesBookingsList.tsx')).toContain("from '@/lib/classBookings'");
  });

  it('Story 35.2: the date work (grouping, week, jump, which section is at the top) comes through lib/classDayStrip.ts', () => {
    expect(source('components/ClassesAvailableList.tsx')).toContain("from '@/lib/classDayStrip'");
    expect(source('components/ClassesBookingsList.tsx')).toContain("from '@/lib/classDayStrip'");
    expect(source('components/DayStrip.tsx')).toContain("from '@/lib/classDayStrip'");
    // The day header's words are built by `dayHeaderTitle` (lib/classesHero.ts), which the hero card shares and which itself reads classDayStrip.
    expect(source('components/ClassesDayHeader.tsx')).toContain("from '@/lib/classesHero'");
    expect(source('lib/classesHero.ts')).toContain("from '@/lib/classDayStrip'");
    expect(source('components/ClassesAvailableList.tsx')).toContain("from '@/lib/classesHero'");
  });
});

describe('the logic lives in the hook, the screen only composes (Story 35.1)', () => {
  const hook = stripComments(source('hooks/use-classes.ts'));
  const screen = stripComments(source('app/(tabs)/classes/index.tsx'));

  it('the hook owns the services, the confirm, the route param, the two request guards and the toast timer', () => {
    expect(hook).toContain("from '@/services/classes'");
    expect(hook).toContain('Alert.alert(');
    expect(hook).toContain('useLocalSearchParams');
    expect(hook).toContain('availableRequestIdRef');
    expect(hook).toContain('bookingsRequestIdRef');
    expect(hook).toContain('setTimeout(() => setToast(null), 3000)');
  });

  it('the screen is at most 200 lines and holds no service, router or booking rule', () => {
    expect(source('app/(tabs)/classes/index.tsx').split('\n').length).toBeLessThanOrEqual(200);
    expect(screen).not.toMatch(FORBIDDEN_IMPORT);
    expect(screen).not.toMatch(/\bAlert\b|bookRowState|bookingRowState/);
  });

  it('no presentation file holds a toLocale call (the date formats live in lib/localeFormat.ts)', () => {
    for (const path of [...COMPONENTS, 'app/(tabs)/classes/index.tsx']) {
      expect(stripComments(source(path)), path).not.toMatch(/toLocale\w*\(/);
    }
  });
});
