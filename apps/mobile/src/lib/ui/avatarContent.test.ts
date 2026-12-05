import { describe, expect, it } from 'vitest';

import { avatarContent, firstLetterOf } from './avatarContent';

// Story 32.11 AC 2 (UX-DR64): what an avatar shows. The photo, else the first letter of the first name, else a silhouette while no name exists.

describe('avatarContent', () => {
  it('"Chantal N." shows C', () => {
    expect(avatarContent('Chantal N.')).toEqual({ kind: 'letter', letter: 'C' });
  });

  it('an empty string shows the silhouette', () => {
    expect(avatarContent('')).toEqual({ kind: 'silhouette' });
  });

  it('a leading space is skipped: " Chantal" shows C', () => {
    expect(avatarContent(' Chantal')).toEqual({ kind: 'letter', letter: 'C' });
    expect(avatarContent(' \t Chantal')).toEqual({ kind: 'letter', letter: 'C' });
  });

  it('an emoji first is kept whole, never half of a surrogate pair', () => {
    expect(avatarContent('😀 Bob')).toEqual({ kind: 'letter', letter: '😀' });
    expect(avatarContent('👍🏽 Bob')).toEqual({ kind: 'letter', letter: '👍🏽' });
    expect(avatarContent('🇨🇲 Cameroun')).toEqual({ kind: 'letter', letter: '🇨🇲' });
    expect(avatarContent('👩‍🦰 Red')).toEqual({ kind: 'letter', letter: '👩‍🦰' });
  });

  it('only blanks, null and undefined show the silhouette', () => {
    expect(avatarContent('   ')).toEqual({ kind: 'silhouette' });
    expect(avatarContent('​​')).toEqual({ kind: 'silhouette' });
    expect(avatarContent(null)).toEqual({ kind: 'silhouette' });
    expect(avatarContent(undefined)).toEqual({ kind: 'silhouette' });
  });

  it('a photo wins over the name; a blank photo address does not count', () => {
    expect(avatarContent('Chantal N.', 'https://cdn.example/a.jpg')).toEqual({ kind: 'photo', uri: 'https://cdn.example/a.jpg' });
    expect(avatarContent('', 'https://cdn.example/a.jpg')).toEqual({ kind: 'photo', uri: 'https://cdn.example/a.jpg' });
    expect(avatarContent('Chantal N.', '   ')).toEqual({ kind: 'letter', letter: 'C' });
    expect(avatarContent('', null)).toEqual({ kind: 'silhouette' });
  });

  it('a letter is upper-cased, an accent is kept, a combining accent stays with its letter', () => {
    expect(firstLetterOf('émile')).toBe('É');
    expect(firstLetterOf('émile')).toBe('É');
    expect(firstLetterOf('amadou')).toBe('A');
  });

  it('a letter whose capital is two letters is left as it is', () => {
    expect(firstLetterOf('ßeta')).toBe('ß');
  });

  it('caseless scripts are shown as they are', () => {
    expect(firstLetterOf('محمد')).toBe('م');
    expect(firstLetterOf('李雷')).toBe('李');
  });

  it('only the first name counts: "J-P Mbarga" shows J', () => {
    expect(firstLetterOf('J-P Mbarga')).toBe('J');
  });
});
