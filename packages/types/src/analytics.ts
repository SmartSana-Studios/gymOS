// Shared PostHog event-name and payload contracts for both apps/dashboard
// (posthog-node/posthog-js) and apps/mobile (posthog-react-native). Zero
// runtime dependencies -- do not import posthog-js/posthog-node/
// posthog-react-native here, matching this package's errors.ts precedent.

export const ANALYTICS_EVENT = {
  STAFF_CREATED: "staff_created",
  APP_OPENED: "app_opened",
  PROGRESS_ENTRY_LOGGED: "progress_entry_logged",
  WORKOUT_PLAN_EXERCISE_COMPLETED: "workout_plan_exercise_completed",
  // Story 41.2: member journeys (mobile).
  CHECK_IN_SUCCEEDED: "check_in_succeeded",
  CHECK_IN_FAILED: "check_in_failed",
  RENEWAL_STARTED: "renewal_started",
  RENEWAL_COMPLETED: "renewal_completed",
  RENEWAL_FAILED: "renewal_failed",
  CALENDAR_OPENED: "calendar_opened",
  LEADERBOARD_OPENED: "leaderboard_opened",
  CLASS_BOOKED: "class_booked",
  CLASS_CANCELLED: "class_cancelled",
  SHARE_USED: "share_used",
  // Story 41.2: staff journeys (dashboard).
  MEMBER_ADDED: "member_added",
  ROSTER_IMPORTED: "roster_imported",
  MANUAL_PAYMENT_RECORDED: "manual_payment_recorded",
  FRONT_DESK_ALERT_ACTED_ON: "front_desk_alert_acted_on",
} as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT)[keyof typeof ANALYTICS_EVENT];

// Deliberate: every event payload interface below must stay a closed,
// named shape -- never a generic Record<string, unknown>/properties?: object
// escape hatch, and no member body-measurement or photo field may ever be
// added to any interface in this file (AC #2's guardrail for Epic 10).

export interface StaffCreatedEventProperties {
  gymId: string;
  role: string;
  isExistingAccount: boolean;
}

export interface AppOpenedEventProperties {
  gymId: string | null;
}

// Story 10.1: closed, named payload -- booleans/counts only, never a field
// carrying an actual weight/measurement/photo value. This is the sole
// structural enforcement of Epic 10's "no body-measurement or photo content
// in analytics" guardrail (docs/decisions.md, the 2026-08-20 PostHog entry, item (b)).
export interface ProgressEntryLoggedEventProperties {
  gymId: string;
  hasWeight: boolean;
  measurementCount: number; // 0-5, count only, never a value
  hasPhoto: boolean;
  hasNote: boolean;
  loggedOffline: boolean;
}

// Story 13.3: closed, minimal payload -- no exercise name/id (this domain
// has no body-measurement content to guard against, but keep the same
// closed-shape rigor ProgressEntryLoggedEventProperties establishes).
export interface WorkoutPlanExerciseCompletedEventProperties {
  gymId: string;
  loggedOffline: boolean;
}

// Story 41.2: reason codes are fixed words, never an error message or any server text.
export type CheckInFailureReason =
  | "expired"
  | "wrong_gym"
  | "already_checked_in"
  | "session_required"
  | "gym_suspended"
  | "network"
  | "other";

export type RenewalFailureReason =
  | "provider_unavailable"
  | "permission_denied"
  | "no_active_plan"
  | "not_eligible"
  | "gym_suspended"
  | "not_approved"
  | "cancelled"
  | "other";

/** `offline`: the scan was taken without a connection: its outcome at sync, or a scan the phone could not save. */
export interface CheckInSucceededEventProperties {
  gymId: string;
  offline: boolean;
}

export interface CheckInFailedEventProperties {
  gymId: string;
  reason: CheckInFailureReason;
  offline: boolean;
}

/** The member journeys that carry nothing but the gym. */
export interface GymOnlyEventProperties {
  gymId: string;
}

export interface RenewalFailedEventProperties {
  gymId: string;
  reason: RenewalFailureReason;
}

/** Every staff journey event: the gym and the signed-in staff role. */
export interface StaffJourneyEventProperties {
  gymId: string;
  role: string;
}

export interface RosterImportedEventProperties {
  gymId: string;
  role: string;
  memberCount: number;
  awaitingCount: number; // imported without a plan and awaiting the registration fee
}

// Review finding: without this mapping, `capture()` wrapper functions typed
// `properties` as `Record<string, unknown>`, so the closed interfaces above
// were defined but never actually enforced at the one place that matters --
// this ties each event name to its own named payload shape so a capture
// call site must pass the matching interface, not an arbitrary bag.
export interface AnalyticsEventProperties {
  [ANALYTICS_EVENT.STAFF_CREATED]: StaffCreatedEventProperties;
  [ANALYTICS_EVENT.APP_OPENED]: AppOpenedEventProperties;
  [ANALYTICS_EVENT.PROGRESS_ENTRY_LOGGED]: ProgressEntryLoggedEventProperties;
  [ANALYTICS_EVENT.WORKOUT_PLAN_EXERCISE_COMPLETED]: WorkoutPlanExerciseCompletedEventProperties;
  [ANALYTICS_EVENT.CHECK_IN_SUCCEEDED]: CheckInSucceededEventProperties;
  [ANALYTICS_EVENT.CHECK_IN_FAILED]: CheckInFailedEventProperties;
  [ANALYTICS_EVENT.RENEWAL_STARTED]: GymOnlyEventProperties;
  [ANALYTICS_EVENT.RENEWAL_COMPLETED]: GymOnlyEventProperties;
  [ANALYTICS_EVENT.RENEWAL_FAILED]: RenewalFailedEventProperties;
  [ANALYTICS_EVENT.CALENDAR_OPENED]: GymOnlyEventProperties;
  [ANALYTICS_EVENT.LEADERBOARD_OPENED]: GymOnlyEventProperties;
  [ANALYTICS_EVENT.CLASS_BOOKED]: GymOnlyEventProperties;
  [ANALYTICS_EVENT.CLASS_CANCELLED]: GymOnlyEventProperties;
  [ANALYTICS_EVENT.SHARE_USED]: GymOnlyEventProperties;
  [ANALYTICS_EVENT.MEMBER_ADDED]: StaffJourneyEventProperties;
  [ANALYTICS_EVENT.ROSTER_IMPORTED]: RosterImportedEventProperties;
  [ANALYTICS_EVENT.MANUAL_PAYMENT_RECORDED]: StaffJourneyEventProperties;
  [ANALYTICS_EVENT.FRONT_DESK_ALERT_ACTED_ON]: StaffJourneyEventProperties;
}
