import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Story 32.6 AC 3, 4 and 5: the wiring, pinned by source (the suite has no
// component renderer).

const SRC = (rel: string) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
const read = (rel: string) => readFileSync(SRC(rel), 'utf8');
const stripped = (rel: string) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('the provider (AC 3)', () => {
  const hook = stripped('hooks/use-gym-accent-color.tsx');

  it('holds the gym branding (raw hex, name, logo address) in context and keeps no un-keyed module variable', () => {
    expect(hook).toContain('createContext<GymBranding>(PLATFORM_BRANDING)');
    expect(hook).not.toMatch(/let cachedAccent/);
    expect(hook).not.toMatch(/inFlightFetch/);
    expect(hook).toContain('createGymAccentCache(');
  });

  it('keys the cache by the session gym id and clears it when the session ends', () => {
    expect(hook).toContain('const { session, gymId } = useSession();');
    expect(hook).toMatch(/if \(signedOut\) gymAccentCache\.clear\(\);/);
    expect(hook).toContain('selectGymBranding(activeGymId, cached, fetched, gymAccentCache.generation())');
    expect(hook).toMatch(/gymAccentCache\.peek\(activeGymId\)/);
    expect(hook).toMatch(/gymAccentCache\.load\(activeGymId\)/);
  });

  it('is disabled by `enabled` false: the platform accent and no fetch', () => {
    expect(hook).toContain('enabled = true');
    expect(hook).toContain('enabled && session ? gymId : null');
    expect(hook).toMatch(/if \(!activeGymId \|\| gymAccentCache\.peek\(activeGymId\) !== undefined\) return;/);
  });

  it('useGymAccentColor() still returns the string fill and useAccent() returns the four roles', () => {
    expect(hook).toMatch(/export function useGymAccentColor\(\): string \{\s*return useAccent\(\)\.fill;/);
    expect(hook).toMatch(/export function useAccent\(\): AccentColors \{\s*return resolveAccent\(useContext\(GymBrandingContext\)\.hex, useScheme\(\)\);/);
  });

  it('reads the one gyms row for the colour, the name and the logo (Story 34.5), and retries a failed read when the app returns to the foreground', () => {
    expect(hook).toContain(".select('primary_color, name, logo_url')");
    expect((hook.match(/\.from\('gyms'\)/g) ?? []).length).toBe(1);
    expect(hook).toContain('useOnForeground(');
    expect(hook).toMatch(/\}, \[activeGymId, foregrounds\]\);/);
    expect(hook).toContain('export function useGymBranding(): GymBranding');
  });

  it('adds no persisted cache and no timer (UX-DR190)', () => {
    for (const rel of ['hooks/use-gym-accent-color.tsx', 'lib/gymAccentCache.ts', 'lib/accent.ts']) {
      expect(stripped(rel), rel).not.toMatch(/AsyncStorage|SecureStore|setTimeout|setInterval|localStorage/);
    }
  });
});

describe('where the gym accent applies (AC 4)', () => {
  const layout = read('app/_layout.tsx');

  it('the root navigator wraps its Stack in the provider, enabled only when fully onboarded', () => {
    const open = layout.indexOf('<GymAccentColorProvider enabled={isFullyOnboarded}>');
    const stack = layout.indexOf('<Stack screenOptions={{ headerShown: false');
    const close = layout.indexOf('</GymAccentColorProvider>');
    expect(open).toBeGreaterThan(0);
    expect(stack).toBeGreaterThan(open);
    expect(close).toBeGreaterThan(layout.indexOf('</Stack>'));
  });

  it('onboarding, the lockout and the two gates sit in the same Stack but the provider is off for them', () => {
    expect(layout).toContain('const isFullyOnboarded = !!session && isOnboarded && !isSuspended && !showAwaiting;');
  });

  it('the per-route wrappers stay (they read the same cache) and the three routes with none get the root one', () => {
    expect(read('app/(tabs)/_layout.tsx')).toContain('<GymAccentColorProvider>');
    for (const rel of ['app/notifications.tsx', 'app/progress/entries.tsx', 'app/progress/photo/[id].tsx']) {
      expect(read(rel), rel).not.toContain('GymAccentColorProvider');
    }
  });
});

describe('the three roles only (AC 5)', () => {
  // Status lookups and the status-bearing components that exist at this point,
  // and the ones later stories add (checked when the file exists).
  const STATUS_FILES = [
    'constants/status-roles.ts',
    'constants/subscription-status.ts',
    'constants/payment-status.ts',
    'constants/info-status.ts',
    'lib/themeResolve.ts',
    'lib/navTheme.ts',
    'components/ui/StatusChip.tsx',
    'components/ui/Banner.tsx',
    'components/ui/Toast.tsx',
    'components/ui/ErrorFace.tsx',
    'components/ui/EmptyState.tsx',
    'components/ui/NoticeCard.tsx',
    'components/ui/PermissionNotice.tsx',
    'components/ui/Skeleton.tsx',
    'components/ui/ListRow.tsx',
    'components/ui/SectionHeader.tsx',
    'components/ui/Avatar.tsx',
    'components/ui/GymLogo.tsx',
    'components/ui/BackControl.tsx',
    'components/ui/BottomSheet.tsx',
    'components/ui/Card.tsx',
    'components/ui/Text.tsx',
    'components/ui/AmountText.tsx',
  ];

  it('none of them imports the gym accent', () => {
    for (const rel of STATUS_FILES) {
      if (!existsSync(SRC(rel))) continue;
      expect(stripped(rel), rel).not.toMatch(/use-gym-accent-color|useGymAccentColor|useAccent|lib\/accent/);
    }
  });

  it('the list is not empty: the lookups and Card exist', () => {
    expect(STATUS_FILES.filter((rel) => existsSync(SRC(rel))).length).toBeGreaterThanOrEqual(8);
  });

  it('IconChip reads the gym accent only for the accent tint (the earned badge, streak flame and ring chip); every status tint is from the roles', () => {
    const chip = stripped('components/ui/IconChip.tsx');
    expect(chip).toContain("if (tint === 'accent') {");
    const accentBranch = chip.slice(chip.indexOf("if (tint === 'accent') {"), chip.indexOf('} else {'));
    expect(accentBranch).toContain('gymAccent');
    const elseBranch = chip.slice(chip.indexOf('} else {'), chip.indexOf('return ('));
    expect(elseBranch).not.toContain('gymAccent');
    expect(elseBranch).toContain('chipColors(tint, theme.colors)');
  });
});
