import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Epic 32 code review fixes: source-reading pins (the mobile suite has no component renderer).

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

describe('the share image ignores the sharer\'s Increase Contrast setting', () => {
  it('ThemeScope takes ignoreHighContrast (default off) and forces highContrast false when set', () => {
    const context = read('lib/theme-context.tsx');
    expect(context).toContain('ignoreHighContrast = false');
    expect(context).toContain('scopedValue(scheme, outer, ignoreHighContrast)');
    expect(read('lib/schemeValue.ts')).toContain('valueFor(scheme, ignoreHighContrast ? false : outer.highContrast)');
  });

  it('the share image host scopes dark with the setting ignored, so the PNG is the same whoever shares it', () => {
    expect(read('components/ShareImageHost.tsx')).toContain('<ThemeScope scheme="dark" ignoreHighContrast>');
  });

  it('the design check page keeps the default (it follows the device contrast setting)', () => {
    expect(read('dev/DesignCheck.tsx')).not.toContain('ignoreHighContrast');
  });
});

describe('Input does not silently drop a caller-supplied hint or state', () => {
  const input = read('components/ui/Input.tsx');

  it('the props type omits accessibilityHint and accessibilityState, which the component owns', () => {
    const omit = input.match(/extends Omit<TextInputProps, ([^>]*)>/);
    expect(omit).not.toBeNull();
    expect(omit![1]).toContain("'accessibilityLabel'");
    expect(omit![1]).toContain("'accessibilityHint'");
    expect(omit![1]).toContain("'accessibilityState'");
  });

  it('the component sets the hint (error, else helper) and the disabled state itself, after the rest props', () => {
    expect(input.indexOf('{...rest}')).toBeLessThan(input.indexOf('accessibilityHint={showError ? error : helper}'));
    expect(input).toContain('accessibilityState={{ disabled }}');
  });
});

describe('the theme cross-fade veil is opaque in the commit that first draws it', () => {
  it('resets the veil value in the render-phase branch, not only in the effect', () => {
    const fade = read('components/ThemeCrossFade.tsx');
    const branch = fade.slice(fade.indexOf('if (step.changed) {'), fade.indexOf('useEffect('));
    expect(branch).toContain('opacity.setValue(1)');
  });

  it('tracks the scheme silently until the stored choice is read, through crossFadeStep (no light veil over a dark choice)', () => {
    const fade = read('components/ThemeCrossFade.tsx');
    expect(fade).toContain('useThemePreferenceReady()');
    expect(fade).toContain('crossFadeStep(fade, scheme, ready, reduceMotion)');
  });
});

describe('the bottom sheet releases its slot as soon as it is hidden', () => {
  it('a layout effect closes the registry slot when visible is false', () => {
    const sheet = read('components/ui/BottomSheet.tsx');
    expect(sheet).toMatch(/useLayoutEffect\(\(\) => \{\s*if \(!visible\) registry\.close\(id\);\s*\}, \[visible, id\]\);/);
  });
});

// Epic 32 closure review (2026-11-30).
// Story 34.8 retargeted this pin: it now holds for every overlay, not only the info one.
describe('every Check In overlay reads its label colour from its status role, not a fixed white', () => {
  it('title, body, link and glyph use the role on-fill colour (white on #3B82F6 in dark was 3.68:1; the role pairs it with black), the button swaps fill and on-fill', () => {
    const checkin = read('components/checkin/CheckInOverlay.tsx');
    expect(checkin).toContain('const colors = checkInOverlayColors(look.tone, theme.colors);');
    expect(checkin).toContain('tint={colors.foreground}');
    expect(checkin).toContain('{ color: colors.foreground }');
    expect(checkin).toContain('background={colors.buttonBackground}');
    expect(checkin).toContain('labelColor={colors.buttonLabel}');
    expect(checkin).not.toContain('infoText');
    expect(checkin).not.toMatch(/INFO_STATUS|#[0-9a-fA-F]{3,8}\b/);
  });
});

describe('Text: the numeral rules come after the caller props', () => {
  it('typographyBehaviour is spread after {...rest}, so adjustsFontSizeToFit, the font scale cap and one line cannot be overridden on a numeral', () => {
    const text = read('components/ui/Text.tsx');
    expect(text.indexOf('{...rest}')).toBeGreaterThan(-1);
    expect(text.indexOf('{...rest}')).toBeLessThan(text.indexOf('{...typographyBehaviour(variant, truncate)}'));
  });
});

describe('closure review pins (2026-11-30)', () => {
  it('the gym logo and the avatar are keyed on their address, so a switch blanks the old bitmap', () => {
    expect(read('components/ui/GymLogo.tsx')).toContain('recyclingKey={source}');
    expect(read('components/ui/Avatar.tsx')).toContain('recyclingKey={content.uri}');
  });

  it('the Home denial notice is the shared info Banner (Story 34.5), no longer a hand-drawn box whose border could repeat the tint', () => {
    // Story 34.3 pinned the hand-drawn box's border; Story 34.5 rebuilt the notice on Banner, which has no border (the tint is the background, the glyph and text carry the tone).
    const notice = read('components/home/HomeDenialNotice.tsx');
    expect(notice).toContain('<Banner tone="info"');
    expect(notice).not.toMatch(/borderColor|backgroundColor|#[0-9A-Fa-f]{3,8}\b|danger/);
  });

  it('the sheet grabber reaches the hit area and its dismiss action obeys closeDisabled', () => {
    const header = read('components/ui/SheetHeader.tsx');
    expect(header).toContain('hitSlopFor(SHEET_GRABBER.width, SHEET_GRABBER.hitHeight, Platform.OS)');
    expect(header).toContain("actionName === 'dismiss' && canDismiss(closeDisabled)");
  });
});
