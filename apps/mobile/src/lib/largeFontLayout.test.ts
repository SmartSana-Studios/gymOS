import { describe, expect, it, vi } from 'vitest';

import { classRowStacks, countryRowStacks, entryRowStacks, goalRingShowsSecondary, historyRowStacks, leaderboardVisitsBelow, notificationRowStacks, phoneRowStacks, progressHeaderStacks, workoutRowStacks } from '@/lib/largeFontLayout';

// `lib/a11y.ts` (the 1.3 threshold) imports react-native: the suite has no renderer, so it is mocked, as in goalSheetLayout.test.ts.
vi.mock('react-native', () => ({ AccessibilityInfo: {}, Platform: { OS: 'ios' } }));

describe('classRowStacks', () => {
  it('keeps the row on one line up to and including 1.3', () => {
    for (const scale of [0.85, 1, 1.15, 1.3]) expect(classRowStacks(scale)).toBe(false);
  });
  it('stacks the button under the name above 1.3, up to 200%', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(classRowStacks(scale)).toBe(true);
  });
});

describe('leaderboardVisitsBelow', () => {
  it('keeps the visits text beside the label up to and including 1.3', () => {
    for (const scale of [1, 1.3]) expect(leaderboardVisitsBelow(scale)).toBe(false);
  });
  it('moves the visits text under the label above 1.3', () => {
    for (const scale of [1.31, 2]) expect(leaderboardVisitsBelow(scale)).toBe(true);
  });
});

describe('goalRingShowsSecondary', () => {
  it('shows the "of 3" line up to and including 1.3', () => {
    for (const scale of [1, 1.3]) expect(goalRingShowsSecondary(scale)).toBe(true);
  });
  it('hides it above 1.3 so the centre fits the inner ring', () => {
    for (const scale of [1.31, 2]) expect(goalRingShowsSecondary(scale)).toBe(false);
  });
});

describe('progressHeaderStacks', () => {
  it('keeps Log beside the current weight up to and including 1.3', () => {
    for (const scale of [0.85, 1, 1.15, 1.3]) expect(progressHeaderStacks(scale)).toBe(false);
  });
  it('drops Log under the weight above 1.3, up to 200%', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(progressHeaderStacks(scale)).toBe(true);
  });
});

describe('entryRowStacks', () => {
  it('keeps Delete beside the date and field names up to and including 1.3', () => {
    for (const scale of [0.85, 1, 1.15, 1.3]) expect(entryRowStacks(scale)).toBe(false);
  });
  it('drops Delete under them above 1.3, up to 200%', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(entryRowStacks(scale)).toBe(true);
  });
});

describe('workoutRowStacks', () => {
  it('keeps Mark complete beside the exercise up to and including 1.3', () => {
    for (const scale of [0.85, 1, 1.15, 1.3]) expect(workoutRowStacks(scale)).toBe(false);
  });
  it('drops it under the ordinal and the text above 1.3, up to 200%', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(workoutRowStacks(scale)).toBe(true);
  });
});

describe('historyRowStacks', () => {
  it('keeps the status chip beside the amount up to and including 1.3', () => {
    for (const scale of [0.85, 1, 1.15, 1.3]) expect(historyRowStacks(scale)).toBe(false);
  });
  it('drops it under the amount and the date, plan and method line above 1.3, up to 200%', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(historyRowStacks(scale)).toBe(true);
  });
});

describe('notificationRowStacks', () => {
  it('keeps the time beside the title and the body clamped up to and including 1.3', () => {
    for (const scale of [0.85, 1, 1.15, 1.3]) expect(notificationRowStacks(scale)).toBe(false);
  });
  it('drops the time under the text and shows the body in full above 1.3, up to 200%', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(notificationRowStacks(scale)).toBe(true);
  });
});

describe('phoneRowStacks', () => {
  it('keeps the country-code button beside the number up to and including 1.3', () => {
    for (const scale of [0.85, 1, 1.15, 1.3]) expect(phoneRowStacks(scale)).toBe(false);
  });
  it('puts the country-code button above the number above 1.3, up to 200%', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(phoneRowStacks(scale)).toBe(true);
  });
});

describe('countryRowStacks', () => {
  it('keeps the dial code at the end of the row up to and including 1.3', () => {
    for (const scale of [0.85, 1, 1.15, 1.3]) expect(countryRowStacks(scale)).toBe(false);
  });
  it('puts the dial code under the country name above 1.3, up to 200%', () => {
    for (const scale of [1.31, 1.5, 2, 3.1]) expect(countryRowStacks(scale)).toBe(true);
  });
});
