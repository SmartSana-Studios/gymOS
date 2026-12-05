import { describe, expect, it } from 'vitest';

import { errorAfterEdit, PHONE_ERROR_KEYS, phoneErrorTone, phoneFieldInvalid, sendFailureKind, showInvalidOnBlur, type PhoneErrorKind } from '@/lib/phoneEntry';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

// Story 37.1 (UX-DR51, EXPERIENCE "Validation timing"): what MA-02 shows and when.

const KINDS: readonly PhoneErrorKind[] = ['invalid', 'notRegistered', 'network', 'offline'];

function lookup(catalogue: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], catalogue);
}

describe('the error kinds', () => {
  it('the member-fixable ones are danger, the failed sends are warning, never red', () => {
    expect(phoneErrorTone('invalid')).toBe('danger');
    expect(phoneErrorTone('notRegistered')).toBe('danger');
    expect(phoneErrorTone('network')).toBe('warning');
    expect(phoneErrorTone('offline')).toBe('warning');
  });

  it('every kind has a catalogue key in both languages', () => {
    for (const kind of KINDS) {
      expect(typeof lookup(en, PHONE_ERROR_KEYS[kind]), kind).toBe('string');
      expect(typeof lookup(fr, PHONE_ERROR_KEYS[kind]), kind).toBe('string');
    }
  });

  it('keeps today\'s sentences: the invalid format example and the "contact your gym" ending', () => {
    expect(lookup(en, PHONE_ERROR_KEYS.invalid)).toBe('Enter a valid phone number (e.g. +237 6 XX XX XX XX)');
    expect(String(lookup(en, PHONE_ERROR_KEYS.notRegistered))).toMatch(/Contact your gym to get an invite\.$/);
    expect(lookup(en, PHONE_ERROR_KEYS.offline)).toBe("You're offline. Connect to continue.");
  });
});

describe('sendFailureKind', () => {
  it('is the offline line when the phone is offline at that moment and the shared network sentence otherwise', () => {
    expect(sendFailureKind(false)).toBe('offline');
    expect(sendFailureKind(true)).toBe('network');
  });
});

describe('phoneFieldInvalid', () => {
  it('turns the field border for a danger error only', () => {
    expect(phoneFieldInvalid(null)).toBe(false);
    expect(phoneFieldInvalid('invalid')).toBe(true);
    expect(phoneFieldInvalid('notRegistered')).toBe(true);
    expect(phoneFieldInvalid('network')).toBe(false);
    expect(phoneFieldInvalid('offline')).toBe(false);
  });
});

describe('showInvalidOnBlur', () => {
  it('shows only after an edit, for a non-empty field that holds no valid number', () => {
    expect(showInvalidOnBlur(true, false, null)).toBe(true);
  });
  it('is silent before any edit (focus and leave), for an empty field and for a valid number', () => {
    expect(showInvalidOnBlur(false, false, null)).toBe(false);
    expect(showInvalidOnBlur(true, true, null)).toBe(false);
    expect(showInvalidOnBlur(true, false, '+237671234567')).toBe(false);
  });
});

describe('errorAfterEdit', () => {
  it('clears whichever error shows when the edit leaves a valid number', () => {
    for (const kind of KINDS) expect(errorAfterEdit(kind, '+237671234567')).toBeNull();
  });
  it('keeps the error as it is while the number is still invalid, and never invents one per keystroke', () => {
    expect(errorAfterEdit('invalid', null)).toBe('invalid');
    expect(errorAfterEdit('network', null)).toBe('network');
    expect(errorAfterEdit(null, null)).toBeNull();
  });
});
