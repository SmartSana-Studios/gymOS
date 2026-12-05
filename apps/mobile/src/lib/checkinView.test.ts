import { describe, expect, it } from 'vitest';

import { contrastRatio } from './color-contrast';
import {
  CHECKIN_OVERLAY_LOOK,
  checkInOverlayColors,
  checkInOverlayTone,
  formatCheckInTime,
  lowOverlayContrastPairs,
  OVERLAY_CONTRAST_FLOOR,
  resolveCheckInOverlay,
  successDismissMs,
  type CheckInOverlayFlags,
  type CheckInOverlayKind,
} from './checkinView';
import { formatWithLocale } from './localeFormat';
import { ICON_NAMES } from '@/constants/icons';
import { resolveColors, STATUS_ROLES, type Scheme } from './themeResolve';

// Story 34.7: characterisation of the precedence and the time format, unchanged by the redesign (34.8). The tone map and the overlay look are Story 34.8's.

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

describe('the offline success kind (Story 34.8)', () => {
  it('a success with the offline flag draws success-offline, and without it success', () => {
    expect(resolveCheckInOverlay(flags('success'))).toBe('success');
    expect(resolveCheckInOverlay({ ...flags('success'), successOffline: true })).toBe('success-offline');
  });

  it('the offline flag alone draws nothing, and does not change the precedence of the other overlays', () => {
    expect(resolveCheckInOverlay({ ...NONE, successOffline: true })).toBe('none');
    expect(resolveCheckInOverlay({ ...flags('success', 'wrongQr'), successOffline: true })).toBe('wrong-qr');
    expect(resolveCheckInOverlay({ ...flags('success', 'alreadyCheckedIn'), successOffline: true })).toBe('already-checked-in');
  });
});

describe('checkInOverlayTone', () => {
  it('maps every overlay kind to its status role', () => {
    expect(checkInOverlayTone('success')).toBe('success');
    expect(checkInOverlayTone('success-offline')).toBe('success');
    expect(checkInOverlayTone('already-checked-in')).toBe('warning');
    expect(checkInOverlayTone('wrong-qr')).toBe('warning');
    expect(checkInOverlayTone('network-error')).toBe('warning');
    expect(checkInOverlayTone('denied-expired')).toBe('danger');
    expect(checkInOverlayTone('session-required')).toBe('action');
    expect(checkInOverlayTone('offline-verify')).toBe('info');
    expect(checkInOverlayTone('gym-suspended')).toBe('neutral');
  });

  it('red is the denied or expired overlay only, and never the session-required or offline overlays', () => {
    const red = Object.entries(CHECKIN_OVERLAY_LOOK).filter(([, look]) => look.tone === 'danger');
    expect(red.map(([kind]) => kind)).toEqual(['denied-expired']);
  });

  it('the offline success is green and the offline guest overlay is info, never green', () => {
    expect(CHECKIN_OVERLAY_LOOK['success-offline'].tone).toBe('success');
    expect(CHECKIN_OVERLAY_LOOK['offline-verify'].tone).toBe('info');
  });
});

describe('the overlay glyphs', () => {
  it('are the mapped Phosphor glyphs, each one in the icon registry', () => {
    const glyphs = Object.fromEntries(Object.entries(CHECKIN_OVERLAY_LOOK).map(([kind, look]) => [kind, look.glyph]));
    expect(glyphs).toEqual({
      success: 'check-circle',
      'success-offline': 'check-circle',
      'already-checked-in': 'warning',
      'wrong-qr': 'warning',
      'network-error': 'warning',
      'denied-expired': 'x-circle',
      'session-required': 'ticket',
      'offline-verify': 'hourglass',
      'gym-suspended': 'pause',
    });
    for (const glyph of Object.values(glyphs)) expect(ICON_NAMES).toContain(glyph);
  });
});

describe('overlay colours', () => {
  const SCHEMES: Scheme[] = ['dark', 'light'];

  it('the fill is the background, the on-fill the text, and the button swaps the two', () => {
    for (const scheme of SCHEMES) {
      const colors = resolveColors(scheme);
      const look = checkInOverlayColors('action', colors);
      expect(look.background).toBe(colors.status.action.fill);
      expect(look.foreground).toBe(colors.status.action.onFill);
      expect(look.buttonBackground).toBe(colors.status.action.onFill);
      expect(look.buttonLabel).toBe(colors.status.action.fill);
    }
  });

  for (const scheme of SCHEMES) {
    for (const role of STATUS_ROLES) {
      it(`${scheme} ${role}: on-fill on fill, and the button's fill label on its on-fill background, are at least ${OVERLAY_CONTRAST_FLOOR}:1`, () => {
        const look = checkInOverlayColors(role, resolveColors(scheme));
        expect(contrastRatio(look.foreground, look.background), `${scheme} ${role} text`).toBeGreaterThanOrEqual(OVERLAY_CONTRAST_FLOOR);
        expect(contrastRatio(look.buttonLabel, look.buttonBackground), `${scheme} ${role} button`).toBeGreaterThanOrEqual(OVERLAY_CONTRAST_FLOOR);
      });
    }

    it(`${scheme}: no overlay pair is below the floor`, () => {
      expect(lowOverlayContrastPairs(resolveColors(scheme))).toEqual([]);
    });
  }

  it('the check can fail: a deliberately low pair is reported by name', () => {
    const real = resolveColors('dark');
    const low = { status: { ...real.status, danger: { ...real.status.danger, onFill: '#7A0000' } } };
    const found = lowOverlayContrastPairs(low);
    expect(found).toEqual(['danger: on-fill text on fill', 'danger: fill label on on-fill button']);
  });
});

describe('successDismissMs (Story 34.9)', () => {
  it('is 2500 with no screen reader, as it always was', () => {
    expect(successDismissMs(false)).toBe(2500);
  });

  it('is 5000 with a screen reader on, so the result is not lost before it is read', () => {
    expect(successDismissMs(true)).toBe(5000);
  });

  it('the screen reader value is at least five seconds and longer than the default', () => {
    expect(successDismissMs(true)).toBeGreaterThanOrEqual(5000);
    expect(successDismissMs(true)).toBeGreaterThan(successDismissMs(false));
  });
});
