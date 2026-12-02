import type { IconName, IconSize } from '@/constants/icons';
import { PULSES } from '@/constants/motion';
import { STATE_ROLE } from '@/constants/status-roles';
import { spacingTokens } from '@/constants/tokens';
import type { ResolvedColors, StatusRole } from '@/lib/themeResolve';

/**
 * Story 36.11 (UX-DR61; DESIGN.md Components "timeline"): what the vertical timeline looks like, as data. Nodes are 24 points on a 2-point `border-strong` line at the
 * start edge, with a 16-point glyph in a reached node. A node is never colour alone: each state has a glyph (or, for pending, the plain outline) and the step's own words.
 * States: `pending` (outline, not reached), `active` (the member must act: action-required violet, `hourglass`, a finite pulse), `success` (`check`), `failure` (`x`,
 * danger: a payment refused or flagged is one of the few reds), and `neutral` (the gate variant Epic 37's MA-31 reuses: neutral fill, `check`, never animated). The unknown
 * and blocked nodes of the DESIGN table are follow-ups and are not built. Pure: no react-native import, so a test runs it over both themes.
 */

export const TIMELINE_NODE_STATES = ['pending', 'active', 'success', 'failure', 'neutral'] as const;
export type TimelineNodeState = (typeof TIMELINE_NODE_STATES)[number];

export const TIMELINE_NODE_SIZE = 24;
export const TIMELINE_LINE_WIDTH = 2;
export const TIMELINE_GLYPH_SIZE: IconSize = 'xs';
/** Space between the node column and the step text. */
export const TIMELINE_TEXT_GAP = spacingTokens['3'];
/** Space under a step's text before the next node, so the line has length. */
export const TIMELINE_STEP_GAP = spacingTokens['4'];

/** The role each filled node state takes, from the one role table (action-required for the member's turn, danger for a refusal). */
const FILLED_ROLE: Record<'active' | 'success' | 'failure' | 'neutral', StatusRole> = {
  active: STATE_ROLE.approve_on_phone,
  success: STATE_ROLE.verified,
  failure: STATE_ROLE.payment_refused,
  neutral: 'neutral',
};

export interface TimelineNodeSpec {
  /** The solid fill, or null for the outline node. */
  readonly fill: string | null;
  /** The ring: the fill for a filled node, `border-strong` for the outline node. */
  readonly border: string;
  readonly glyph: IconName | null;
  /** The glyph colour (`on-fill` of the role), or null when there is no glyph. */
  readonly glyphColor: string | null;
  /** Whether the node runs the finite pulse. Only the active node does. */
  readonly pulses: boolean;
}

const GLYPH: Record<'active' | 'success' | 'failure' | 'neutral', IconName> = {
  active: 'hourglass',
  success: 'check',
  failure: 'x',
  neutral: 'check',
};

const cache = new WeakMap<ResolvedColors, Map<TimelineNodeState, TimelineNodeSpec>>();

/** The look of one node state in one theme. Cached per resolved colour set, so a render allocates nothing. */
export function timelineNodeSpec(state: TimelineNodeState, colors: ResolvedColors): TimelineNodeSpec {
  let byState = cache.get(colors);
  if (!byState) {
    byState = new Map();
    cache.set(colors, byState);
  }
  let spec = byState.get(state);
  if (!spec) {
    if (state === 'pending') {
      spec = Object.freeze({ fill: null, border: colors.borderStrong, glyph: null, glyphColor: null, pulses: false });
    } else {
      const role = colors.status[FILLED_ROLE[state]];
      spec = Object.freeze({ fill: role.fill, border: role.fill, glyph: GLYPH[state], glyphColor: role.onFill, pulses: state === 'active' });
    }
    byState.set(state, spec);
  }
  return spec;
}

/** The line between two nodes. */
export function timelineLineColor(colors: ResolvedColors): string {
  return colors.borderStrong;
}

/** The low point of the active node's pulse (DESIGN names the node but no opacity, so it shares the scanner brackets' 0.6). */
export const TIMELINE_PULSE_LOW = PULSES.node.low;
