import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { elevationTokens } from '@/constants/tokens';
import { boxShadowOf, cardLook } from '@/lib/cardLook';
import { resolveColors } from '@/lib/themeResolve';

// Story 32.4 AC 3 (UX-DR13): dark is flat, light has a shadow.

describe('card look per theme', () => {
  it('flat is surface with a 1-pt border in both themes', () => {
    for (const scheme of ['dark', 'light'] as const) {
      const c = resolveColors(scheme);
      expect(cardLook('flat', scheme)).toEqual({ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border });
    }
  });

  it('raised in dark is surface-raised with a 1-pt border and no shadow', () => {
    const c = resolveColors('dark');
    const look = cardLook('raised', 'dark');
    expect(look.backgroundColor).toBe(c.surfaceRaised);
    expect(look.borderWidth).toBe(1);
    expect(look.borderColor).toBe(c.border);
    expect(look.boxShadow).toBeUndefined();
  });

  it('raised in light is white surface-raised with the two-layer token shadow and no border', () => {
    const c = resolveColors('light');
    const look = cardLook('raised', 'light');
    expect(look.backgroundColor).toBe(c.surfaceRaised);
    expect(look.backgroundColor).toBe('#FFFFFF');
    expect(look.borderWidth).toBe(0);
    expect(look.borderColor).toBeUndefined();
    expect(look.boxShadow).toBe('0px 1px 2px rgba(20,32,47,0.06), 0px 4px 12px rgba(20,32,47,0.08)');
    expect(look.boxShadow).toBe(boxShadowOf(elevationTokens['raised-light'].shadow));
  });

  it('looks are precomputed and frozen: the same object every call', () => {
    expect(cardLook('raised', 'light')).toBe(cardLook('raised', 'light'));
    expect(Object.isFrozen(cardLook('raised', 'dark'))).toBe(true);
  });

  it('Card.tsx has no rgba literal and reads its look from the token-built table', () => {
    const source = readFileSync(fileURLToPath(new URL('../components/ui/Card.tsx', import.meta.url)), 'utf8');
    expect(source).not.toMatch(/rgba?\(/);
    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).toContain('cardLook(variant, useScheme())');
  });
});
