import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 32.3 AC 4 and 5: source-reading pins (the mobile suite has no component
// renderer). The design check page is dev-only; Text and ThemedText keep the
// shape the story fixes.

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

describe('design check page is dev-only (UX-DR, AC 5)', () => {
  const layout = read('app/_layout.tsx');
  const screen = read('dev/DesignCheck.tsx');

  it('the screen file returns null outside __DEV__', () => {
    expect(screen).toMatch(/if \(!__DEV__\) return null;/);
  });

  it('the route is registered once, behind __DEV__', () => {
    const registrations = layout.match(/<Stack\.Screen name="dev\/design-check"/g) ?? [];
    expect(registrations).toHaveLength(1);
    expect(layout).toMatch(/\{__DEV__ \? <Stack\.Screen name="dev\/design-check" \/> : null\}/);
  });

  it('the route sits inside no Stack.Protected group, so it is in no production group', () => {
    const at = layout.indexOf('name="dev/design-check"');
    expect(at).toBeGreaterThan(0);
    const before = layout.slice(0, at);
    const opens = (before.match(/<Stack\.Protected\b/g) ?? []).length;
    const closes = (before.match(/<\/Stack\.Protected>/g) ?? []).length;
    expect(opens - closes).toBe(0);
  });

  it('shows the Type section with both spine amounts', () => {
    expect(screen).toContain('Type');
    expect(screen).toContain('value="120,000"');
    expect(screen).toContain('value="25,000"');
    expect(screen).toContain('useBoldText()');
    expect(screen).toContain('fontScale');
  });
});

describe('Text and the old component (AC 4)', () => {
  it('ThemedText no longer has the linkPrimary type or its literal', () => {
    const themed = read('components/themed-text.tsx');
    expect(themed).not.toContain('linkPrimary');
    expect(themed).not.toContain('#3c87f7');
    // Look and API kept: the other types are still there (the starter `code` type went in Story 32.12).
    for (const type of ['default', 'title', 'small', 'smallBold', 'subtitle', 'link', 'statNumeral']) {
      expect(themed).toContain(`'${type}'`);
    }
  });

  it('Text reads Bold Text, themes by token name and defaults to no truncation', () => {
    const text = read('components/ui/Text.tsx');
    expect(text).toContain('useBoldText()');
    expect(text).toContain("truncate = 'none'");
    expect(text).toContain("themeColor = 'textPrimary'");
    expect(text).toContain("variant = 'body'");
  });
});

describe('design check page, Story 32.4 sections', () => {
  const screen = read('dev/DesignCheck.tsx');

  it('has the theme toggle through ThemeScope and never touches a stored preference', () => {
    expect(screen).toContain("const MODES: readonly Mode[] = ['device', 'dark', 'light']");
    expect(screen).toContain('<ThemeScope scheme={mode}>');
    // Story 32.5: the page now reads the stored choice (to show it) and renders the real Appearance control, so the pin is that the page's own toggle never WRITES one.
    expect(screen).not.toMatch(/AsyncStorage|setColorScheme|setThemePreference/);
  });

  it('shows Colour, Status and Elevation in both themes side by side', () => {
    for (const heading of ['Colour', 'Status', 'Elevation']) {
      expect(screen).toMatch(new RegExp(`\\n\\s+${heading}\\n`));
    }
    expect(screen).toContain("const SCHEMES: readonly Scheme[] = ['dark', 'light']");
    expect(screen).toContain('contrastRatio(');
    expect(screen).toContain('STATUS_ROLES.map');
    expect(screen).toContain('<Card variant="raised"');
  });
});

describe('design check page stays out of the release bundle (Epic 32 review)', () => {
  const route = read('app/dev/design-check.tsx');

  it('the route file picks the page with __DEV__ and a require, never a top-level import', () => {
    expect(route).toMatch(/__DEV__\s*\?/);
    expect(route).toMatch(/require\('@\/dev\/DesignCheck'\)\.default/);
    expect(route).not.toMatch(/^\s*import[^;]*from\s+['"]@\/dev\/DesignCheck['"]/m);
  });

  it('the fallback outside development redirects home', () => {
    expect(route).toContain("import { Redirect } from 'expo-router';");
    expect(route).toContain('<Redirect href="/" />');
  });

  it('nothing under src/app imports from src/dev', () => {
    const SRC_APP = fileURLToPath(new URL('../app', import.meta.url));
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(name)) {
          const text = readFileSync(full, 'utf8');
          // A static import or re-export from the dev folder (the route file's guarded require is the one allowed reference).
          if (/^\s*(import|export)\b[^;]*from\s+['"](@\/dev\/|(\.\.?\/)+dev\/)/m.test(text)) offenders.push(full);
        }
      }
    };
    walk(SRC_APP);
    expect(offenders).toEqual([]);
  });

  it('the page itself lives outside the router tree', () => {
    expect(() => read('dev/DesignCheck.tsx')).not.toThrow();
    expect(read('dev/DesignCheck.tsx')).toMatch(/export default function DesignCheckScreen\(\)/);
  });
});
