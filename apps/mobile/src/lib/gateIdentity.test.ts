import { describe, expect, it, vi } from 'vitest';

import { FONT_SCALE_STACK } from '@/lib/a11y';

import { GATE_LOGO_SIZE, gateIdentity, gateIdentityShown, gateIdentityStacks } from './gateIdentity';

// `lib/a11y.ts` (the 1.3 threshold) imports react-native: the suite has no renderer, so it is mocked, as in largeFontLayout.test.ts.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));

describe('gateIdentity (Story 37.9)', () => {
  it('shows the name and the logo when both were read', () => {
    expect(gateIdentity({ name: 'Iron Works', logoUrl: 'https://cdn.example/logo.png' })).toEqual({ name: 'Iron Works', logoUri: 'https://cdn.example/logo.png' });
  });

  it('shows the name alone when the gym has no logo', () => {
    expect(gateIdentity({ name: 'Iron Works', logoUrl: null })).toEqual({ name: 'Iron Works', logoUri: null });
  });

  it('shows the logo alone when there is no name', () => {
    expect(gateIdentity({ name: null, logoUrl: 'https://cdn.example/logo.png' })).toEqual({ name: null, logoUri: 'https://cdn.example/logo.png' });
  });

  it('shows nothing when neither was read, and the result is the one shared empty value', () => {
    expect(gateIdentity({ name: null, logoUrl: null })).toEqual({ name: null, logoUri: null });
    expect(gateIdentity(null)).toBe(gateIdentity(undefined));
    expect(gateIdentity({})).toBe(gateIdentity(null));
  });

  it('treats a blank name as none and keeps the logo', () => {
    expect(gateIdentity({ name: '   ', logoUrl: 'https://cdn.example/logo.png' })).toEqual({ name: null, logoUri: 'https://cdn.example/logo.png' });
    expect(gateIdentity({ name: '', logoUrl: null })).toBe(gateIdentity(null));
  });

  it('treats a blank logo as none and keeps the name', () => {
    expect(gateIdentity({ name: 'Iron Works', logoUrl: '' })).toEqual({ name: 'Iron Works', logoUri: null });
    expect(gateIdentity({ name: 'Iron Works', logoUrl: '  \n' })).toEqual({ name: 'Iron Works', logoUri: null });
  });

  it('trims what it keeps and ignores a value that is not text', () => {
    expect(gateIdentity({ name: '  Iron Works ', logoUrl: ' https://cdn.example/logo.png ' })).toEqual({ name: 'Iron Works', logoUri: 'https://cdn.example/logo.png' });
    expect(gateIdentity({ name: 42, logoUrl: { uri: 'x' } })).toBe(gateIdentity(null));
  });

  it('knows whether anything is shown', () => {
    expect(gateIdentityShown(gateIdentity({ name: 'A', logoUrl: null }))).toBe(true);
    expect(gateIdentityShown(gateIdentity({ name: null, logoUrl: 'https://x/y.png' }))).toBe(true);
    expect(gateIdentityShown(gateIdentity({ name: ' ', logoUrl: '' }))).toBe(false);
    expect(gateIdentityShown(gateIdentity(null))).toBe(false);
  });

  it('the logo is the Home header\'s 40 points', () => {
    expect(GATE_LOGO_SIZE).toBe(40);
  });

  it('the name drops under the logo only above 130% font scale', () => {
    expect(gateIdentityStacks(1)).toBe(false);
    expect(gateIdentityStacks(FONT_SCALE_STACK)).toBe(false);
    expect(gateIdentityStacks(1.31)).toBe(true);
    expect(gateIdentityStacks(2)).toBe(true);
  });
});
