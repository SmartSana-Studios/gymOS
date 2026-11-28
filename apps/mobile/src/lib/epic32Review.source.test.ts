import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

// Epic 32 code review fixes: source-reading pins (the mobile suite has no component renderer).

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), 'utf8');

describe('the share image ignores the sharer\'s Increase Contrast setting', () => {
  it('ThemeScope takes ignoreHighContrast (default off) and forces highContrast false when set', () => {
    const context = read('lib/theme-context.tsx');
    expect(context).toContain('ignoreHighContrast = false');
    expect(context).toContain('valueFor(scheme, ignoreHighContrast ? false : outer.highContrast)');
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
    const branch = fade.slice(fade.indexOf('if (scheme !== seen) {'), fade.indexOf('useEffect('));
    expect(branch).toContain('opacity.setValue(1)');
  });
});

describe('the bottom sheet releases its slot as soon as it is hidden', () => {
  it('a layout effect closes the registry slot when visible is false', () => {
    const sheet = read('components/ui/BottomSheet.tsx');
    expect(sheet).toMatch(/useLayoutEffect\(\(\) => \{\s*if \(!visible\) registry\.close\(id\);\s*\}, \[visible, id\]\);/);
  });
});
