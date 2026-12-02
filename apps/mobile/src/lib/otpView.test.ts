import { describe, expect, it } from 'vitest';

import { BARLOW_800_METRICS } from '@/lib/numeralFit';
import { NUMERAL_MAX_FONT_SCALE, typographyTokens } from '@/constants/typography';
import { formatCountdown } from '@/lib/localeFormat';
import {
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
