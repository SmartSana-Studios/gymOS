import { describe, expect, it } from 'vitest';

import {
  isolateLtr,
  paymentAnnouncement,
  paymentAnnouncementKey,
  paymentPulseKey,
  paymentTimeline,
  paymentTimelineSteps,
  showsCalmLine,
  timelineLineKey,
  stateWord,
  type PaymentPhase,
  type PaymentT,
} from './paymentTimeline';

// Story 36.11 AC 3 (UX-DR150, UX-DR151): the node table of the three-step payment timeline, for all six phases.

const PHASES: readonly PaymentPhase[] = ['idle', 'sending', 'pending', 'stillWaiting', 'verified', 'flagged'];
const nodes = (phase: PaymentPhase) => paymentTimeline(phase)?.map((entry) => entry.node);

describe('paymentTimeline(phase): the node states of every phase', () => {
  it('Idle has no timeline', () => {
    expect(paymentTimeline('idle')).toBeNull();
  });

  it('Sending is active, pending, pending', () => {
    expect(nodes('sending')).toEqual(['active', 'pending', 'pending']);
  });

  it('Pending is done, active, pending', () => {
    expect(nodes('pending')).toEqual(['success', 'active', 'pending']);
  });

  it('Still waiting is done, active, pending, and is the only phase with the calm line', () => {
    expect(nodes('stillWaiting')).toEqual(['success', 'active', 'pending']);
    expect(PHASES.filter(showsCalmLine)).toEqual(['stillWaiting']);
  });

  it('Verified is done, done, done', () => {
    expect(nodes('verified')).toEqual(['success', 'success', 'success']);
  });

  it('Flagged is done, failure, pending', () => {
    expect(nodes('flagged')).toEqual(['success', 'failure', 'pending']);
  });

  it('only Flagged yields a failure node, and only Idle yields no timeline', () => {
    expect(PHASES.filter((phase) => nodes(phase)?.includes('failure'))).toEqual(['flagged']);
    expect(PHASES.filter((phase) => paymentTimeline(phase) === null)).toEqual(['idle']);
  });

  it('every timeline has the three steps in order, and never the unknown or blocked nodes of the follow-up', () => {
    for (const phase of PHASES.filter((p) => p !== 'idle')) {
      expect(paymentTimeline(phase)?.map((entry) => entry.id)).toEqual(['sent', 'approve', 'confirmed']);
      for (const entry of paymentTimeline(phase) ?? []) expect(['pending', 'active', 'success', 'failure']).toContain(entry.node);
    }
  });

  it('the lines: sending then sent, the approve line while waiting, "Not approved" on the failed step, "Payment received" only when confirmed', () => {
    expect(paymentTimeline('sending')?.map((entry) => entry.line)).toEqual(['sending', 'approve', null]);
    expect(paymentTimeline('pending')?.map((entry) => entry.line)).toEqual(['sent', 'approve', null]);
    expect(paymentTimeline('verified')?.map((entry) => entry.line)).toEqual(['sent', null, 'received']);
    expect(paymentTimeline('flagged')?.map((entry) => entry.line)).toEqual(['sent', 'notApproved', null]);
  });

  it('gives the same frozen table each time, so a render allocates nothing', () => {
    expect(paymentTimeline('pending')).toBe(paymentTimeline('stillWaiting'));
    expect(Object.isFrozen(paymentTimeline('verified'))).toBe(true);
  });
});

describe('the state words (UX-DR158)', () => {
  it('"Request sent, done", "Approve on your phone, waiting for you", "Confirmed, not yet"', () => {
    expect(stateWord('sent', 'success')).toBe('done');
    expect(stateWord('approve', 'active')).toBe('waiting');
    expect(stateWord('confirmed', 'pending')).toBe('notYet');
  });

  it('an active first step is in progress, a failed step is not approved, a neutral node is done', () => {
    expect(stateWord('sent', 'active')).toBe('inProgress');
    expect(stateWord('approve', 'failure')).toBe('notApproved');
    expect(stateWord('sent', 'neutral')).toBe('done');
  });
});

describe('the announcements', () => {
  it('say request sent, still waiting, confirmed and not approved, and nothing in Idle or Sending', () => {
    expect(PHASES.map(paymentAnnouncement)).toEqual([null, null, 'sent', 'stillWaiting', 'confirmed', 'notApproved']);
  });

  it('takes the key from the screen for the moment, or null', () => {
    const keys = { sent: 'a', stillWaiting: 'b', confirmed: 'c', notApproved: 'd' };
    expect(PHASES.map((phase) => paymentAnnouncementKey(phase, keys))).toEqual([null, null, 'a', 'b', 'c', 'd']);
  });
});

describe('paymentTimelineSteps', () => {
  const t: PaymentT = (key, options) => (options ? `${key}|${JSON.stringify(options)}` : key);

  it('is null in Idle', () => {
    expect(paymentTimelineSteps('idle', '+237600000000', t)).toBeNull();
  });

  it('isolates the phone, builds the label from the title and the state word, and leaves an empty line null', () => {
    const steps = paymentTimelineSteps('pending', '+237600000000', t);
    expect(steps?.map((entry) => entry.state)).toEqual(['success', 'active', 'pending']);
    expect(steps?.[0].line).toContain(isolateLtr('+237600000000'));
    expect(steps?.[0].label).toContain('paymentTimeline.steps.sent');
    expect(steps?.[0].label).toContain('paymentTimeline.states.done');
    expect(steps?.[1].label).toContain('paymentTimeline.states.waiting');
    expect(steps?.[2].line).toBeNull();
  });
});

describe('paymentTimelineSteps with no number (Epic 36 review: a resumed payment never names a number it did not send to)', () => {
  const t: PaymentT = (key, options) => (options ? `${key}|${JSON.stringify(options)}` : key);

  it('uses the lines that name no number when the session sent to none, and the phone lines when it did', () => {
    const resumed = paymentTimelineSteps('pending', null, t);
    expect(resumed?.[0].line).toBe('paymentTimeline.lines.sentNoPhone|{"phone":""}');
    expect(resumed?.[0].line).not.toContain('+237');
    expect(paymentTimelineSteps('sending', null, t)?.[0].line).toContain('lines.sendingNoPhone');
    expect(paymentTimelineSteps('pending', '+237600000000', t)?.[0].line).toContain('paymentTimeline.lines.sent|');
    expect(paymentTimelineSteps('pending', '+237600000000', t)?.[0].line).toContain(isolateLtr('+237600000000'));
  });

  it('an empty number counts as none, and the lines that never named a number are the same either way', () => {
    expect(timelineLineKey('sent', '')).toBe('paymentTimeline.lines.sentNoPhone');
    expect(timelineLineKey('sent', '  ')).toBe('paymentTimeline.lines.sentNoPhone');
    expect(timelineLineKey('sent', '+237600000000')).toBe('paymentTimeline.lines.sent');
    for (const line of ['approve', 'notApproved', 'received'] as const) expect(timelineLineKey(line, null)).toBe(timelineLineKey(line, '+237600000000'));
    expect(paymentTimelineSteps('verified', null, t)?.map((entry) => entry.line)).toEqual([expect.stringContaining('sentNoPhone'), null, expect.stringContaining('received')]);
  });
});

describe('isolateLtr', () => {
  it('wraps the text in the left-to-right isolate and pop marks', () => {
    expect(isolateLtr('+237')).toBe('⁦+237⁩');
  });
});

describe('paymentPulseKey', () => {
  it('Still waiting keeps the Pending key (same node state, so no new pulse at 45 s) and every other phase is its own key', () => {
    expect(paymentPulseKey('stillWaiting')).toBe('pending');
    expect(PHASES.filter((phase) => phase !== 'stillWaiting').map(paymentPulseKey)).toEqual(['idle', 'sending', 'pending', 'verified', 'flagged']);
  });
});
