import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

import { PROFILE_GROUPS, type ProfileGroup } from './profileLayout';

// Story 36.2 (UX-DR124, UX-DR42): the mobile Vitest has no renderer, so the group order of the Profile screen and the gate of its stat strip are pinned on the source.
// `lib/a11y.ts` (imported by `profileLayout.ts`) imports react-native, which is mocked as in the other layout tests.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));

function source(rel: string): string {
  return readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

const screen = source('app/(tabs)/profile.tsx');

/** The piece that draws each group, and the catalogue key of its section header. */
const GROUP_PIECES: Record<ProfileGroup, { piece: string; headerKey: string }> = {
  account: { piece: 'ProfileAccountRows', headerKey: 'profile.sections.account' },
  training: { piece: 'ProfileTrainingRows', headerKey: 'engage.profile.section' },
  preferences: { piece: 'ProfilePreferences', headerKey: 'profile.sections.preferences' },
  notifications: { piece: 'ProfileNotifications', headerKey: 'profile.notifications.title' },
};

describe('the Profile group order (Account, Training, Preferences, Notifications)', () => {
  it('the screen renders the group pieces in PROFILE_GROUPS order', () => {
    const positions = PROFILE_GROUPS.map((group) => screen.indexOf(`<${GROUP_PIECES[group].piece}`));
    expect(positions.every((at) => at > -1)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it('each group piece opens with its own section header, so the headers read in the same order', () => {
    for (const group of PROFILE_GROUPS) {
      const { piece, headerKey } = GROUP_PIECES[group];
      expect(source(`components/profile/${piece}.tsx`), group).toContain(`<ProfileMenu title={t('${headerKey}')}>`);
    }
    // The menu card opens with the section header, drawn from that title.
    expect(source('components/profile/ProfileMenu.tsx')).toMatch(/<SectionHeader title=\{title\} \/>\s*<Card/);
  });

  it('the identity and the stat strip come first, Log out and the version line last', () => {
    const at = (tag: string) => screen.indexOf(`<${tag}`);
    expect(at('ProfileIdentity')).toBeLessThan(at('ProfileStatStrip'));
    expect(at('ProfileStatStrip')).toBeLessThan(at('ProfileAccountRows'));
    expect(at('ProfileNotifications')).toBeLessThan(at('ProfileLogOutRow'));
    expect(at('ProfileLogOutRow')).toBeLessThan(at('ProfileVersionLine'));
  });

  it('the Training rows are in the specified order: goal, My visits, Badges, Anonymous, Progress, Body profile, Log progress entry', () => {
    const rows = source('components/profile/ProfileTrainingRows.tsx');
    const order = ['onPress={onOpenGoal}', 'onPress={onOpenCalendar}', 'onPress={onOpenBadges}', 'engagementEnabled && renderAnonymousRow()', 'onPress={onOpenProgress}', 'onPress={onOpenBodyProfile}', 'onPress={onLogEntry}'].map((needle) => rows.indexOf(needle));
    expect(order.every((at) => at > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('the Account rows are Edit profile (or the edit section) then History', () => {
    const rows = source('components/profile/ProfileAccountRows.tsx');
    expect(rows.indexOf("t('profile.editProfile')")).toBeLessThan(rows.indexOf("t('profile.history')"));
  });
});

describe('the stat strip is gated on the engagement area', () => {
  it('the hook passes engagementEnabled to the pure strip, which is empty without it, and the strip draws nothing when empty', () => {
    const hook = source('hooks/use-profile.ts');
    expect(hook).toMatch(/profileStats\(\{\s*engagementEnabled,/);
    expect(source('lib/profileStats.ts')).toContain('if (!engagementEnabled) return [];');
    expect(source('components/profile/ProfileStatStrip.tsx')).toContain('if (stats.length === 0) return null;');
  });

  it('every stat passes its spoken form, and the strip stacks above 130% through the pure rule', () => {
    expect(source('components/profile/ProfileStatStrip.tsx')).toContain('accessible accessibilityLabel={stat.spoken}');
    expect(screen).toContain('<ProfileStatStrip stats={profile.stats} stacked={statStripStacks(fontScale)} />');
  });

  it('the strip repeats only what is already read: no new service call in the hook for it', () => {
    const hook = source('hooks/use-profile.ts');
    expect(hook.match(/getMyEngagement\(/g)).toHaveLength(1);
    expect(hook.match(/getMyWeeklyGoal\(/g)).toHaveLength(1);
    expect(hook.match(/useBadgeRows\(/g)).toHaveLength(1);
  });
});
