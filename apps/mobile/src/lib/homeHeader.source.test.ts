import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Story 34.5: the Home header, the two notices and the front-desk sheet, pinned on the source (the mobile Vitest has no renderer). Since the Ladder look the header is
// `components/ladder/HomeBar.tsx` in the shared `AppHeader` bar. The rules they draw from (the badge text, the label, the sheet's block) are tested in
// homeView.test.ts; the branding cache in gymAccentCache.test.ts.

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');
const code = (rel: string) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const HEX = /#[0-9A-Fa-f]{3,8}\b|rgba?\(/;

describe('the header (FR-261, UX-DR83, UX-DR184, UX-DR185)', () => {
  const bar = code('components/ladder/HomeBar.tsx');
  const shared = code('components/ladder/AppHeader.tsx');

  it('draws the 36 pt avatar in its ring, then the gym logo at 40 beside the gym name; a gym with no logo gets the shared fallback (nothing)', () => {
    expect(bar).toContain('<Avatar size={36} name={displayName} photoUri={avatarUrl} />');
    expect(bar).toContain('<GymLogo uri={gymLogoUrl} size={40} />');
    expect(bar.indexOf('<Avatar')).toBeLessThan(bar.indexOf('<GymLogo'));
    expect(bar).toContain("title={gymName ?? ''}");
    expect(bar).not.toMatch(/from 'react-native'[^;]*\bImage\b/);
    expect(bar).not.toMatch(/<Image\b/);
    const logo = code('components/ui/GymLogo.tsx');
    expect(logo).toContain('if (source === null) return null;');
    expect(code('app/(tabs)/index.tsx')).toMatch(/<HomeBar\s+gymName=\{home\.gymName\}\s+gymLogoUrl=\{home\.gymLogoUrl\}/);
  });

  it('uses start and end only, never left or right', () => {
    for (const file of [bar, shared]) expect(file).not.toMatch(/\b(left|right|marginLeft|marginRight|paddingLeft|paddingRight)\b/);
    expect(code('components/home/BellBadge.tsx')).not.toMatch(/\b(left|right)\s*:/);
    expect(code('components/home/BellBadge.tsx')).toMatch(/top: 2, end: 2/);
  });

  it('gives the bell and the avatar 48 hit areas at the two ends, and a long gym name wraps between them instead of pushing them off', () => {
    expect(bar).toMatch(/bell: \{ width: 48, height: 48/);
    expect(bar).toMatch(/hitSlop=\{4\} style=\{\[styles\.avatarRing/);
    expect(bar).toMatch(/avatarRing: \{ width: 40, height: 40/);
    // A wrapped name grows the bar and keeps a margin above and below it; the logo narrows the room for the name.
    expect(shared).toContain("words: { flex: 1, paddingVertical: spacingTokens['1'] },");
    expect(shared).not.toContain('numberOfLines');
  });

  it('labels the avatar Profile and the bell with the number through bellLabel, and the badge itself is hidden from assistive technology', () => {
    expect(bar).toContain("accessibilityLabel={t('profile.title')}");
    expect(bar).toContain('bellLabel(unreadNotificationCount, t)');
    expect(code('components/home/BellBadge.tsx')).toContain('no-hide-descendants');
  });

  it('the badge is inverse-surface with inverse-text in caption, at least 20 by 20, with no status colour or accent', () => {
    const badge = code('components/home/BellBadge.tsx');
    expect(badge).toContain('theme.colors.inverseSurface');
    expect(badge).toContain('variant="caption" themeColor="inverseText"');
    expect(badge).toContain('minWidth: 20, minHeight: 20');
    expect(badge).not.toMatch(/status\.|useAccent|useGymAccentColor|danger/);
  });

  it('no hex literal in any file this story touched on Home', () => {
    for (const rel of ['components/ladder/HomeBar.tsx', 'components/ladder/AppHeader.tsx', 'components/home/BellBadge.tsx', 'components/home/HomeOfflineBanner.tsx', 'components/home/HomeDenialNotice.tsx', 'components/home/FrontDeskSheet.tsx', 'app/(tabs)/index.tsx']) {
      expect(code(rel), rel).not.toMatch(HEX);
    }
  });
});

describe('the notices (UX-DR74)', () => {
  it('the pending notice is a warning Banner and the denial notice an info Banner with a visible dismiss; neither is red', () => {
    const pending = code('components/home/HomeOfflineBanner.tsx');
    const denial = code('components/home/HomeDenialNotice.tsx');
    expect(pending).toContain('<Banner tone="warning"');
    expect(pending).not.toContain('onDismiss');
    expect(denial).toContain('<Banner tone="info"');
    expect(denial).toContain('onDismiss={onDismiss}');
    for (const notice of [pending, denial]) expect(notice).not.toMatch(/danger|error|red/i);
  });

  it('the screen keeps the copy: the session wording for a charged member, "Got it" clears the denials', () => {
    const screen = code('app/(tabs)/index.tsx');
    expect(screen).toContain("charged ? t('home.offlineSessionPending') : t('home.offlineSyncPending')");
    expect(screen).toContain('home.pendingCheckInCount > 0');
    expect(screen).toContain('onDismiss={() => void home.dismissSessionDenials()}');
  });

  it('"+N more" is a plural message in both catalogues and the old "(s)" form is gone', () => {
    for (const lang of ['en', 'fr']) {
      const catalogue = JSON.parse(read(`locales/${lang}.json`)).home;
      expect(catalogue.sessionDeniedMore).toBeUndefined();
      expect(catalogue.sessionDeniedMore_one).toContain('{{count}}');
      expect(catalogue.sessionDeniedMore_other).toContain('{{count}}');
      expect(JSON.stringify(catalogue)).not.toContain('(s)');
    }
    const en = JSON.parse(read('locales/en.json')).home;
    const fr = JSON.parse(read('locales/fr.json')).home;
    expect(en.sessionDeniedMore_one.replace('{{count}}', '1')).toBe('+1 more');
    expect(en.sessionDeniedMore_other.replace('{{count}}', '3')).toBe('+3 more');
    expect(fr.sessionDeniedMore_one.replace('{{count}}', '1')).toBe('+1 autre');
    expect(fr.sessionDeniedMore_other.replace('{{count}}', '3')).toBe('+3 autres');
  });
});

describe('the front-desk sheet (UX-DR45)', () => {
  const sheet = code('components/home/FrontDeskSheet.tsx');
  const screen = code('app/(tabs)/index.tsx');

  it('is the shared BottomSheet with the info glyph at 32, the unchanged body, the block and one secondary Close', () => {
    expect(sheet).toContain('<BottomSheet visible={visible} onClose={onClose} title={t(\'home.frontDesk.title\')}>');
    expect(sheet).toContain('<Icon name="info" size="lg"');
    expect(sheet).toContain("t('home.seeFrontDeskBody')");
    expect(sheet).toContain("t('home.frontDesk.showThis')");
    expect(sheet).toContain('<GymLogo uri={gymLogoUrl} size={40} />');
    expect(sheet.match(/<Button\b/g) ?? []).toHaveLength(1);
    expect(sheet).toContain('variant="secondary" label={t(\'common.close\')}');
  });

  it('names no payment method, shows no member ID and reads no data (it opens offline)', () => {
    expect(sheet).not.toMatch(/memberId|member_id|paymentMethod|mobile money|supabase|services\//i);
  });

  it('the alert and its key are gone, and the sheet opens only from the hero\'s See front desk action', () => {
    expect(screen).not.toContain('Alert');
    expect(screen).not.toContain('seeFrontDeskTitle');
    expect(screen).toContain('<FrontDeskSheet');
    expect(screen.match(/handleSeeFrontDesk\(\)/g) ?? []).toHaveLength(2); // its definition and the one call
    expect(screen).toContain("case 'seeFrontDesk': handleSeeFrontDesk(); return;");
    for (const lang of ['en', 'fr']) expect(JSON.parse(read(`locales/${lang}.json`)).home.seeFrontDeskTitle).toBeUndefined();
    expect(JSON.parse(read('locales/en.json')).home.frontDesk.title).toBe('See the front desk');
  });
});

describe('gym identity comes from the branding cache (FR-261)', () => {
  it('Home reads name and logo from useGymBranding and no longer selects them from gyms', () => {
    const hook = code('hooks/use-home-data.ts');
    expect(hook).toContain('useGymBranding()');
    expect(hook).toContain(".select('charge_guests_per_session, timezone')");
    expect(hook).not.toMatch(/logo_url|setGymName|setGymLogoUrl/);
  });

  it('the branding read is the one gyms query and takes the colour, name and logo', () => {
    expect(code('hooks/use-gym-accent-color.tsx')).toContain(".select('primary_color, name, logo_url')");
  });
});
