import type { TimelineNodeState } from '@/lib/ui/timelineSpec';

/**
 * Story 36.11 (UX-DR150, UX-DR151, UX-DR158; EXPERIENCE "Timeline steps by phase"): the three-step timeline of Renew (MA-30) and Pay for session (MA-17) as one pure table
 * keyed by the phase the screens already have. Nothing here reads React, a theme, a service or the network, and it adds no payment state: the screens derive the timeline
 * from their existing `phase`. Idle has no timeline; only Flagged (the one failure the code has: declined or refused) yields a failure node.
 */

export type PaymentPhase = 'idle' | 'sending' | 'pending' | 'stillWaiting' | 'verified' | 'flagged';
export type TimelineStepId = 'sent' | 'approve' | 'confirmed';
export type TimelineLine = 'sending' | 'sent' | 'approve' | 'notApproved' | 'received';

export interface PaymentTimelineStep {
  readonly id: TimelineStepId;
  readonly node: TimelineNodeState;
  /** Which one-line text sits under the step title, or null for none. */
  readonly line: TimelineLine | null;
}

const step = (id: TimelineStepId, node: TimelineNodeState, line: TimelineLine | null): PaymentTimelineStep => Object.freeze({ id, node, line });

const SENDING = Object.freeze([step('sent', 'active', 'sending'), step('approve', 'pending', 'approve'), step('confirmed', 'pending', null)]);
const WAITING = Object.freeze([step('sent', 'success', 'sent'), step('approve', 'active', 'approve'), step('confirmed', 'pending', null)]);
const VERIFIED = Object.freeze([step('sent', 'success', 'sent'), step('approve', 'success', null), step('confirmed', 'success', 'received')]);
const FLAGGED = Object.freeze([step('sent', 'success', 'sent'), step('approve', 'failure', 'notApproved'), step('confirmed', 'pending', null)]);

/** The node states and lines of a phase; null in Idle (the timeline is not shown until the request is sent). The same frozen array comes back each time. */
export function paymentTimeline(phase: PaymentPhase): readonly PaymentTimelineStep[] | null {
  switch (phase) {
    case 'idle':
      return null;
    case 'sending':
      return SENDING;
    case 'pending':
    case 'stillWaiting':
      return WAITING;
    case 'verified':
      return VERIFIED;
    case 'flagged':
      return FLAGGED;
  }
}

/** Whether the one calm line "Still waiting for confirmation" shows under the timeline. */
export function showsCalmLine(phase: PaymentPhase): boolean {
  return phase === 'stillWaiting';
}

export type StateWord = 'done' | 'inProgress' | 'waiting' | 'notYet' | 'notApproved';

/** The word that follows a step's title in its accessible label: "Request sent, done", "Approve on your phone, waiting for you", "Confirmed, not yet". */
export function stateWord(id: TimelineStepId, node: TimelineNodeState): StateWord {
  if (node === 'success' || node === 'neutral') return 'done';
  if (node === 'failure') return 'notApproved';
  if (node === 'active') return id === 'approve' ? 'waiting' : 'inProgress';
  return 'notYet';
}

/** The four moments a screen reader is told about (UX-DR158). Sending and Idle say nothing: the button shows its own work. */
export type PaymentAnnouncement = 'sent' | 'stillWaiting' | 'confirmed' | 'notApproved';

export function paymentAnnouncement(phase: PaymentPhase): PaymentAnnouncement | null {
  switch (phase) {
    case 'pending':
      return 'sent';
    case 'stillWaiting':
      return 'stillWaiting';
    case 'verified':
      return 'confirmed';
    case 'flagged':
      return 'notApproved';
    default:
      return null;
  }
}

/** The catalogue key a screen says for this phase, from the keys the screen passes (its own still-waiting, success and not-approved text); null says nothing. */
export function paymentAnnouncementKey(phase: PaymentPhase, keys: Readonly<Record<PaymentAnnouncement, string>>): string | null {
  const moment = paymentAnnouncement(phase);
  return moment === null ? null : keys[moment];
}

export type PaymentT = (key: string, options?: Record<string, unknown>) => string;

const STEP_KEY: Record<TimelineStepId, string> = {
  sent: 'paymentTimeline.steps.sent',
  approve: 'paymentTimeline.steps.approve',
  confirmed: 'paymentTimeline.steps.confirmed',
};
const LINE_KEY: Record<TimelineLine, string> = {
  sending: 'paymentTimeline.lines.sending',
  sent: 'paymentTimeline.lines.sent',
  approve: 'paymentTimeline.lines.approve',
  notApproved: 'paymentTimeline.lines.notApproved',
  received: 'paymentTimeline.lines.received',
};
/** The variants that name no number: a resumed pending payment was sent earlier, to a number this session never saw (Epic 36 review). */
const LINE_KEY_NO_PHONE: Partial<Record<TimelineLine, string>> = {
  sending: 'paymentTimeline.lines.sendingNoPhone',
  sent: 'paymentTimeline.lines.sentNoPhone',
};
const WORD_KEY: Record<StateWord, string> = {
  done: 'paymentTimeline.states.done',
  inProgress: 'paymentTimeline.states.inProgress',
  waiting: 'paymentTimeline.states.waiting',
  notYet: 'paymentTimeline.states.notYet',
  notApproved: 'paymentTimeline.states.notApproved',
};

/** A phone number is a left-to-right run even in a right-to-left sentence: wrapped in the isolate marks so it keeps its order and does not reorder its neighbours. */
export function isolateLtr(text: string): string {
  return `⁦${text}⁩`;
}

/** One step as the `Timeline` component takes it: the text is already translated. */
export interface TimelineStepView {
  id: TimelineStepId;
  title: string;
  line: string | null;
  state: TimelineNodeState;
  /** Title plus state word ("Request sent, done"); the component joins the line to it. */
  label: string;
}

/** The line key for a timeline line: the phone variant only when this session sent the request to a known number (non-empty), otherwise the wording that names none. */
export function timelineLineKey(line: TimelineLine, phone: string | null): string {
  const hasPhone = phone !== null && phone.trim() !== '';
  return (!hasPhone && LINE_KEY_NO_PHONE[line]) || LINE_KEY[line];
}

/**
 * The steps of a phase ready to draw, or null in Idle. `phone` is the payer number THIS session sent the request to (isolated here), or null when it did not send it
 * (a resumed pending payment, or no number): the lines then say it without naming a number, never a number the member did not pay from.
 */
export function paymentTimelineSteps(phase: PaymentPhase, phone: string | null, t: PaymentT): TimelineStepView[] | null {
  const steps = paymentTimeline(phase);
  if (steps === null) return null;
  const isolated = phone === null ? '' : isolateLtr(phone.trim());
  return steps.map((entry) => {
    const title = t(STEP_KEY[entry.id]);
    return {
      id: entry.id,
      title,
      line: entry.line === null ? null : t(timelineLineKey(entry.line, phone), { phone: isolated }),
      state: entry.node,
      label: t('paymentTimeline.stepLabel', { title, state: t(WORD_KEY[stateWord(entry.id, entry.node)]) }),
    };
  });
}

/** The key that restarts the active node's pulse: the phase, except that Still waiting is the same node state as Pending, so the 45 s mark does not start the pulse again. */
export function paymentPulseKey(phase: PaymentPhase): PaymentPhase {
  return phase === 'stillWaiting' ? 'pending' : phase;
}
