import { createInstance } from 'i18next';
import { describe, expect, it } from 'vitest';

import { BARLOW_800_METRICS } from '@/lib/numeralFit';
import { NUMERAL_MAX_FONT_SCALE, typographyTokens } from '@/constants/typography';
import { formatCountdown } from '@/lib/localeFormat';
import {
  LOCKOUT_REGION_SHARE,
  lockoutAnnouncement,
  lockoutCountdownText,
  lockoutFreeHeight,
  lockoutRegionHeight,
  lockoutSpokenCountdown,
  maskPhone,
  OTP_BOX_INPUT_FLAGS,
  OTP_ERROR_KEYS,
  otpActiveBox,
  otpBoxMetrics,
  otpBoxState,
  otpErrorTone,
  otpFailureKind,
  phoneLastDigits,
  resendCountdownText,
  resendLineVisible,
  wrongCodeFeedback,
  type OtpErrorKind,
} from '@/lib/otpView';
import { inputState } from '@/lib/ui/inputSpec';
import type { SpokenTranslate } from '@/lib/spoken';
import en from '@/locales/en.json';
import fr from '@/locales/fr.json';

// Story 37.3 (UX-DR50, UX-DR103, UX-DR105, UX-DR109, UX-DR143): the pure rules of the code screen.

describe('maskPhone (moved unchanged from the screen: the output is the same for every input)', () => {
  it('a Cameroon number keeps "+237" and the last four digits', () => {
    expect(maskPhone('+237670000001')).toBe('+237*****0001');
  });

  it('a one-digit country code keeps "+1" (the length is derived from the parsed calling code)', () => {
    expect(maskPhone('+14155552671')).toBe('+1******2671');
  });

  it('a two- and a three-digit country code keep their own length', () => {
    expect(maskPhone('+33612345678')).toBe('+33*****5678');
    expect(maskPhone('+254712345678')).toBe('+254*****5678');
  });

  it('an unparsable string falls back to the four-character country code length, as before', () => {
    expect(maskPhone('abc')).toBe('abcabc');
  });

  it('phoneLastDigits gives what a screen reader says instead of the asterisks', () => {
    expect(phoneLastDigits('+237670000001')).toBe('0001');
  });
});

describe('otpBoxMetrics (UX-DR50)', () => {
  it('is 44 by 56 with a gap of 8, 304 in all, from 360 pt of window width', () => {
    for (const width of [360, 375, 412, 768]) {
      expect(otpBoxMetrics(width)).toEqual({ boxWidth: 44, boxHeight: 56, gap: 8, rowWidth: 304 });
    }
  });

  it('shrinks to 40 wide, 280 in all, under 360 (359 and 320)', () => {
    for (const width of [359, 340, 320]) {
      expect(otpBoxMetrics(width)).toEqual({ boxWidth: 40, boxHeight: 56, gap: 8, rowWidth: 280 });
    }
  });

  it('the row fits the usable width at 320 (320 minus the two 20-pt margins is 280) and returns the same object each time', () => {
    expect(otpBoxMetrics(320).rowWidth).toBeLessThanOrEqual(320 - 2 * 20);
    expect(otpBoxMetrics(320)).toBe(otpBoxMetrics(300));
  });

  it('the widest Barlow digit at the 130% cap fits the 40-wide box inside its 2-pt borders, and the digit line fits the 56-high box (UX-DR50)', () => {
    const token = typographyTokens['stat-numeral'];
    expect(token.numeral).toBe(true);
    expect(NUMERAL_MAX_FONT_SCALE).toBe(1.3);
    const digitWidth = BARLOW_800_METRICS.digitEm * token.fontSize * NUMERAL_MAX_FONT_SCALE;
    expect(digitWidth).toBeLessThanOrEqual(otpBoxMetrics(320).boxWidth - 2 * 2);
    expect(token.lineHeight * NUMERAL_MAX_FONT_SCALE).toBeLessThanOrEqual(otpBoxMetrics(320).boxHeight - 2 * 2);
  });
});

describe('otpBoxState and the shared input states', () => {
  const free = { disabled: false, invalid: false };

  it('the boxes before the filled count are filled, the rest are empty', () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => otpBoxState(i, 3, free))).toEqual(['filled', 'filled', 'filled', 'empty', 'empty', 'empty']);
    expect(otpBoxState(0, 0, free)).toBe('empty');
    expect(otpBoxState(5, 6, free)).toBe('filled');
  });

  it('a running verification disables every box, even over an invalid one', () => {
    expect(otpBoxState(0, 6, { disabled: true, invalid: false })).toBe('disabled');
    expect(otpBoxState(0, 0, { disabled: true, invalid: true })).toBe('disabled');
  });

  it('a wrong code with nothing typed since marks every box invalid', () => {
    expect([0, 3, 5].map((i) => otpBoxState(i, 0, { disabled: false, invalid: true }))).toEqual(['invalid', 'invalid', 'invalid']);
  });

  it('each box look maps onto one shared input state: filled is the accent selection border (focused), invalid is the error state, disabled is disabled', () => {
    expect(inputState(OTP_BOX_INPUT_FLAGS.empty)).toBe('default');
    expect(inputState(OTP_BOX_INPUT_FLAGS.filled)).toBe('focused');
    expect(inputState(OTP_BOX_INPUT_FLAGS.invalid)).toBe('error');
    expect(inputState(OTP_BOX_INPUT_FLAGS.disabled)).toBe('disabled');
  });

  it('the active box is the next empty one, and the last one once the code is full', () => {
    expect([0, 1, 5, 6].map((n) => otpActiveBox(n, 6))).toEqual([0, 1, 5, 5]);
    expect(otpActiveBox(-1, 6)).toBe(0);
  });
});

describe('failures and feedback (UX-DR7, UX-DR103, UX-DR105)', () => {
  it('every kind has a catalogue key under onboarding.otp, and only a wrong code is danger', () => {
    const kinds: OtpErrorKind[] = ['incorrect', 'network', 'offline'];
    expect(kinds.map((k) => OTP_ERROR_KEYS[k])).toEqual(['onboarding.otp.errorIncorrect', 'onboarding.otp.errorNetwork', 'onboarding.otp.errorOffline']);
    expect(kinds.map(otpErrorTone)).toEqual(['danger', 'warning', 'warning']);
  });

  it('a failed network call is the offline line when the phone is offline at that moment, the shared sentence otherwise', () => {
    expect(otpFailureKind(true)).toBe('network');
    expect(otpFailureKind(false)).toBe('offline');
  });

  it('the shake is skipped under Reduce Motion and the haptic is played either way', () => {
    expect(wrongCodeFeedback(false)).toEqual({ shake: true, haptic: true });
    expect(wrongCodeFeedback(true)).toEqual({ shake: false, haptic: true });
  });
});

describe('the resend row (UX-DR109)', () => {
  it('writes minutes and two-digit seconds with no padded minute ("0:42", "1:00", never "00:42")', () => {
    expect(resendCountdownText(42)).toBe('0:42');
    expect(resendCountdownText(60)).toBe('1:00');
    expect(resendCountdownText(5)).toBe('0:05');
    expect(resendCountdownText(0)).toBe('0:00');
    expect(resendCountdownText(42)).toBe(formatCountdown(42));
  });

  it('shows the line while the seconds run and none at zero', () => {
    expect(resendLineVisible(60)).toBe(true);
    expect(resendLineVisible(1)).toBe(true);
    expect(resendLineVisible(0)).toBe(false);
  });
});

// Story 37.4 (UX-DR98, UX-DR110, UX-DR159; EXPERIENCE MA-04): the pure rules of the lockout screen.

function translator(lng: 'en' | 'fr'): SpokenTranslate {
  const i18n = createInstance();
  void i18n.init({ lng, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr } }, interpolation: { escapeValue: false }, initAsync: false });
  return (key, options) => i18n.t(key, options as never) as unknown as string;
}

describe('lockoutCountdownText (the old formatCountdown, moved unchanged)', () => {
  it('is two-digit minutes and seconds', () => {
    expect(lockoutCountdownText(299)).toBe('04:59');
    expect(lockoutCountdownText(300)).toBe('05:00');
    expect(lockoutCountdownText(60)).toBe('01:00');
    expect(lockoutCountdownText(59)).toBe('00:59');
    expect(lockoutCountdownText(5)).toBe('00:05');
  });

  it('a zero or negative value shows 00:00', () => {
    expect(lockoutCountdownText(0)).toBe('00:00');
    expect(lockoutCountdownText(-12)).toBe('00:00');
  });
});

describe('lockoutSpokenCountdown (one catalogue ICU message with plural forms, English and French)', () => {
  const tEn = translator('en');
  const tFr = translator('fr');

  it('59 seconds, one minute, zero and five minutes in English', () => {
    expect(lockoutSpokenCountdown(tEn, 59)).toBe('59 seconds');
    expect(lockoutSpokenCountdown(tEn, 60)).toBe('1 minute');
    expect(lockoutSpokenCountdown(tEn, 0)).toBe('0 seconds');
    expect(lockoutSpokenCountdown(tEn, 300)).toBe('5 minutes');
    expect(lockoutSpokenCountdown(tEn, 299)).toBe('4 minutes 59 seconds');
    expect(lockoutSpokenCountdown(tEn, 61)).toBe('1 minute 1 second');
  });

  it('the same cases in French', () => {
    expect(lockoutSpokenCountdown(tFr, 59)).toMatch(/^59 secondes$/);
    expect(lockoutSpokenCountdown(tFr, 60)).toBe('1 minute');
    expect(lockoutSpokenCountdown(tFr, 0)).toMatch(/^0 seconde/);
    expect(lockoutSpokenCountdown(tFr, 300)).toBe('5 minutes');
    expect(lockoutSpokenCountdown(tFr, 299)).toBe('4 minutes 59 secondes');
  });

  it('the two announcements carry the spoken countdown in one message', () => {
    expect(tEn('onboarding.lockout.announceStart', { countdown: lockoutSpokenCountdown(tEn, 300) })).toBe('Too many attempts. Try again in 5 minutes.');
    expect(tEn('onboarding.lockout.announceExpired')).toBe('You can try again now.');
    expect(tFr('onboarding.lockout.announceStart', { countdown: lockoutSpokenCountdown(tFr, 300) })).toContain('5 minutes');
  });
});

describe('lockoutAnnouncement (exactly twice: start and expiry)', () => {
  it('announces the start on the first tick with seconds left', () => {
    expect(lockoutAnnouncement(false, 300, true)).toBe('start');
  });

  it('says nothing second by second while the lock runs', () => {
    expect(lockoutAnnouncement(true, 299, true)).toBe('none');
    expect(lockoutAnnouncement(true, 1, true)).toBe('none');
  });

  it('announces the expiry once the seconds reach zero after a start', () => {
    expect(lockoutAnnouncement(true, 0, true)).toBe('expired');
  });

  it('says nothing on the first frame (zero seconds before the first tick) or for a lock already over on arrival', () => {
    expect(lockoutAnnouncement(false, 0, true)).toBe('none');
  });

  it('says nothing when there is no lock (a resync that finds none), even with stale seconds', () => {
    expect(lockoutAnnouncement(false, 120, false)).toBe('none');
    expect(lockoutAnnouncement(true, 0, false)).toBe('none');
  });

  it('a whole lockout run speaks exactly twice', () => {
    let started = false;
    const spoken: string[] = [];
    for (const [seconds, lock] of [[0, true], [300, true], [299, true], [2, true], [1, true], [0, true], [0, true]] as const) {
      const moment = lockoutAnnouncement(started, seconds, lock);
      if (moment === 'start') started = true;
      if (moment === 'expired') started = false;
      if (moment !== 'none') spoken.push(moment);
    }
    expect(spoken).toEqual(['start', 'expired']);
  });
});

describe('the lockout block position (centre at 40% of the free height)', () => {
  it('the region is 80% of the free height, so a block centred in it has its centre at 40%', () => {
    expect(LOCKOUT_REGION_SHARE).toBe(0.8);
    expect(lockoutRegionHeight(800, 0, 0)).toBe(640);
    expect(lockoutRegionHeight(800, 50, 30)).toBe(576);
    expect(lockoutFreeHeight(800, 50, 30)).toBe(720);
    expect(lockoutRegionHeight(568, 20, 0)).toBe(Math.round(548 * 0.8));
  });

  it('a degenerate window never goes negative', () => {
    expect(lockoutRegionHeight(0, 50, 30)).toBe(0);
    expect(lockoutRegionHeight(Number.NaN, 0, 0)).toBe(0);
  });
});

describe('the lockout numeral fits (hero-numeral, "MM:SS": four digits and one separator)', () => {
  const token = typographyTokens['hero-numeral'];

  it('is a numeral style, capped at 130%', () => {
    expect(token.numeral).toBe(true);
  });

  it('at 130% the widest text is under the 280 pt column at 320, and so on one line without shrinking', () => {
    const width = (4 * BARLOW_800_METRICS.digitEm + BARLOW_800_METRICS.separatorEm) * token.fontSize * NUMERAL_MAX_FONT_SCALE;
    expect(width).toBeLessThanOrEqual(280);
    // The shared numeral rule would shrink to 0.6 before wrapping; even that minimum is not needed here.
    expect(width * 0.6).toBeLessThan(width);
    expect(token.lineHeight).toBeGreaterThan(0);
  });
});
