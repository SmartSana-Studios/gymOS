import type { TimelineNodeState } from '@/lib/ui/timelineSpec';

/**
 * Story 37.10 (UX-DR61 node-neutral, MA-31): the three steps of the awaiting-registration gate's "you are here" diagram, ready for the shared `Timeline`. Phone verified is
 * reached, Registration with your gym is where the member is, Your membership is next. There are no numbers and no "step" words, and none is an onboarding question. Every
 * reached or current node is the neutral node (no status colour, never animated); the next one is the outline node. Each step is read by a screen reader as its title plus a
 * state word from the catalog: "Phone verified, done", "Registration with your gym. You are here" (the current step's state word is its visible line, so the shared
 * `Timeline`, which joins a step's line to its label, does not say it twice) and "Your membership, next". Pure: the text comes in through `t`, nothing reads React, a theme,
 * a service or the network.
 */

export const AWAITING_STEP_IDS = ['phoneVerified', 'registration', 'membership'] as const;
export type AwaitingStepId = (typeof AWAITING_STEP_IDS)[number];

/** The shape of `i18n.t` the steps need. */
export type AwaitingStepsT = (key: string, options?: Record<string, unknown>) => string;

export interface AwaitingStep {
  id: AwaitingStepId;
  title: string;
  /** The visible line under the title: "You are here" on the current step, none elsewhere. */
  line: string | null;
  state: TimelineNodeState;
  /** What the `Timeline` takes as the step's label: the title plus a state word, except on the current step, where the visible line is the state word. */
  label: string;
}

const TITLE_KEY: Readonly<Record<AwaitingStepId, string>> = Object.freeze({
  phoneVerified: 'awaitingRegistration.steps.phoneVerified',
  registration: 'awaitingRegistration.steps.registration',
  membership: 'awaitingRegistration.steps.membership',
});

/** The node each step draws: reached and current are neutral, next is the outline. */
export const AWAITING_STEP_STATES: Readonly<Record<AwaitingStepId, TimelineNodeState>> = Object.freeze({
  phoneVerified: 'neutral',
  registration: 'neutral',
  membership: 'pending',
});

export function awaitingSteps(t: AwaitingStepsT): AwaitingStep[] {
  const done = t('awaitingRegistration.states.done');
  const next = t('awaitingRegistration.states.next');
  const label = (title: string, state: string) => t('awaitingRegistration.stepLabel', { title, state });
  const phoneVerified = t(TITLE_KEY.phoneVerified);
  const registration = t(TITLE_KEY.registration);
  const membership = t(TITLE_KEY.membership);
  return [
    { id: 'phoneVerified', title: phoneVerified, line: null, state: AWAITING_STEP_STATES.phoneVerified, label: label(phoneVerified, done) },
    { id: 'registration', title: registration, line: t('awaitingRegistration.steps.youAreHere'), state: AWAITING_STEP_STATES.registration, label: registration },
    { id: 'membership', title: membership, line: null, state: AWAITING_STEP_STATES.membership, label: label(membership, next) },
  ];
}

/** What a screen reader says for one step: the label, joined to the line as the shared `Timeline` joins them. */
export function spokenStep(step: AwaitingStep): string {
  return step.line ? `${step.label}. ${step.line}` : step.label;
}
