import { describe, expect, it } from 'vitest';

import { checkInOverlayTone, formatCheckInTime, resolveCheckInOverlay, type CheckInOverlayFlags, type CheckInOverlayKind } from './checkinView';
import { formatWithLocale } from './localeFormat';

// Story 34.7: characterisation. These pin what Check In drew before its view rules moved out of the screen; they must pass unchanged after the redesign (34.8).

const NONE: CheckInOverlayFlags = {
  wrongQr: false,
  networkError: false,
  gymSuspended: false,
  alreadyCheckedIn: false,
  deniedExpired: false,
  sessionRequired: false,
  offlineVerify: false,
  success: false,
};

const flags = (...names: (keyof CheckInOverlayFlags)[]): CheckInOverlayFlags => ({ ...NONE, ...Object.fromEntries(names.map((name) => [name, true])) });

describe('resolveCheckInOverlay', () => {
  it('draws nothing when no flag is set', () => {
    expect(resolveCheckInOverlay(NONE)).toBe('none');
  });

  it.each<[keyof CheckInOverlayFlags, CheckInOverlayKind]>([
    ['wrongQr', 'wrong-qr'],
    ['networkError', 'network-error'],
    ['gymSuspended', 'gym-suspended'],
    ['alreadyCheckedIn', 'already-checked-in'],
    ['deniedExpired', 'denied-expired'],
    ['sessionRequired', 'session-required'],
    ['offlineVerify', 'offline-verify'],
    ['success', 'success'],
  ])('%s alone draws %s', (flag, kind) => {
    expect(resolveCheckInOverlay(flags(flag))).toBe(kind);
  });

  it('the later overlay in the old paint order wins when two flags are set', () => {
    expect(resolveCheckInOverlay(flags('success', 'wrongQr'))).toBe('wrong-qr');
    expect(resolveCheckInOverlay(flags('success', 'alreadyCheckedIn'))).toBe('already-checked-in');
    expect(resolveCheckInOverlay(flags('alreadyCheckedIn', 'deniedExpired'))).toBe('denied-expired');
    expect(resolveCheckInOverlay(flags('sessionRequired', 'offlineVerify'))).toBe('offline-verify');
    expect(resolveCheckInOverlay(flags('alreadyCheckedIn', 'sessionRequired'))).toBe('session-required');
    expect(resolveCheckInOverlay(flags('offlineVerify', 'deniedExpired'))).toBe('denied-expired');
    expect(resolveCheckInOverlay(flags('deniedExpired', 'networkError'))).toBe('network-error');
    expect(resolveCheckInOverlay(flags('deniedExpired', 'gymSuspended'))).toBe('gym-suspended');
  });

  it('inside the warning group the wrong QR text wins, then gym suspended, then the network error', () => {
    expect(resolveCheckInOverlay(flags('networkError', 'wrongQr'))).toBe('wrong-qr');
    expect(resolveCheckInOverlay(flags('gymSuspended', 'wrongQr'))).toBe('wrong-qr');
    expect(resolveCheckInOverlay(flags('networkError', 'gymSuspended'))).toBe('gym-suspended');
  });

  it('with every flag set the group still wins', () => {
    expect(resolveCheckInOverlay(flags(...(Object.keys(NONE) as (keyof CheckInOverlayFlags)[])))).toBe('wrong-qr');
  });
});

describe('formatCheckInTime', () => {
  const iso = '2026-12-01T14:05:00Z';

  it('is the shared formatter with a numeric hour and a two-digit minute', () => {
    for (const locale of ['en', 'fr']) {
      expect(formatCheckInTime(iso, locale)).toBe(formatWithLocale(iso, locale, { hour: 'numeric', minute: '2-digit' }));
    }
  });

  it('gives a time of day in English and in French, from the same instant', () => {
    expect(formatCheckInTime(iso, 'en')).toMatch(/\d{1,2}:05/);
    expect(formatCheckInTime(iso, 'fr')).toMatch(/\d{1,2}:05/);
    expect(formatCheckInTime(iso, 'en')).not.toBe('');
  });
});

describe('checkInOverlayTone', () => {
  it('is green for success, red for expired only, the info status for the two recoverable steps and amber for the rest', () => {
    expect(checkInOverlayTone('success')).toBe('success');
    expect(checkInOverlayTone('denied-expired')).toBe('denied');
    expect(checkInOverlayTone('session-required')).toBe('info');
    expect(checkInOverlayTone('offline-verify')).toBe('info');
    for (const kind of ['wrong-qr', 'network-error', 'gym-suspended', 'already-checked-in'] as const) {
      expect(checkInOverlayTone(kind)).toBe('warning');
    }
  });
});
