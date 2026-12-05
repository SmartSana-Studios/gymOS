import { describe, expect, it, vi } from 'vitest';

import { FONT_SCALE_STACK } from './a11y';
import { announcementOnChange, PROFILE_GROUPS, statStripStacks } from './profileLayout';

// Story 36.2: the pure layout rules of Profile. `lib/a11y.ts` (the 1.3 threshold) imports react-native: the suite has no renderer, so it is mocked, as in largeFontLayout.test.ts.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));

describe('statStripStacks', () => {
  it('is three columns up to and including 130% and one column above it', () => {
    expect(statStripStacks(1)).toBe(false);
    expect(statStripStacks(FONT_SCALE_STACK)).toBe(false);
    expect(statStripStacks(1.31)).toBe(true);
    expect(statStripStacks(2)).toBe(true);
  });
});

describe('announcementOnChange', () => {
  it('announces the title when the language changed', () => {
    expect(announcementOnChange('en', 'fr', 'Profil')).toBe('Profil');
    expect(announcementOnChange('fr', 'en', 'Profile')).toBe('Profile');
  });

  it('says nothing when the language is the same (the first render) or the title is blank', () => {
    expect(announcementOnChange('fr', 'fr', 'Profil')).toBeNull();
    expect(announcementOnChange('en', 'fr', '   ')).toBeNull();
    expect(announcementOnChange('en', 'fr', '')).toBeNull();
  });
});

describe('PROFILE_GROUPS', () => {
  it('is Account, Training, Preferences, Notifications', () => {
    expect([...PROFILE_GROUPS]).toEqual(['account', 'training', 'preferences', 'notifications']);
  });
});
