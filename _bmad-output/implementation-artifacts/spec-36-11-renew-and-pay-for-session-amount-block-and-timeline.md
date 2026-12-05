---
title: '36-11 Renew and Pay for session: amount block and timeline (MA-30, MA-17, presentation only)'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '9653a2a8'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** After Story 36.10 the payment screens still draw the old way: Renew (MA-30) and Pay for session (MA-17) show the price as a plain row inside a card (`{{planPrice}} {{planCurrency}}`, no `formatFcfa`), a `ThemedText` arrow instead of the close control, a bare `ActivityIndicator`, red `#F87171` errors, and a "request sent" card that never tells the member which step they are on. There is no timeline component, so the member cannot see "Request sent, Approve on your phone, Confirmed", and the not-available face on Pay for session is red. `AmountText` (32.3) still takes digit counts from its caller, cannot be given a real unit width, shows no joined accessibility label and ignores `fits`; the receipt (36.8) works around that with its own wrapper.

**Approach:** Story 36.11 of `epics-mobile-revamp.md` (with the Epic 36 intro, DoD-S1 to DoD-S6, EXPERIENCE "Payments: states that exist today", MA-30 and MA-17, and DESIGN `timeline`) is the source of truth. Build the shared `components/ui/Timeline.tsx` (24-pt nodes on a 2-pt `border-strong` line at the start edge, 16-pt glyph, node states pending, active, success, failure, plus the `neutral` node Epic 37's MA-31 reuses; the active node pulses through `useFinitePulse` and stops under Reduce Motion), its pure spec `lib/ui/timelineSpec.ts`, and the pure phase table `lib/paymentTimeline.ts` (`paymentTimeline(phase)`, the step lines and state words, the per-phase announcement). Redraw both screens as: title row (title at the start, Close at the end calling `router.back()`), then a `FormFrame` (scroll, keyboard avoidance, pinned primary action) holding the type-only amount block (`formatFcfa` through `AmountText`, one line, plan name under it, Pay for session adds "Covers the whole day" and the lapse caption), the payer phone row (idle and sending), the timeline (from Sending onward) and the phase message; the primary action, the initiate-error line and Back sit in the pinned area. Load, load error, no plan and not available become a skeleton and shared `ErrorFace` faces with Back (warning tone; the info tone "See the front desk" for not available and not eligible on Pay for session). The phase machine does not change: every effect, handler, timer and guard stays in the two screen files as the same text, and the new `timeline` is derived from the existing `phase`. `AmountText` gains what the Epic 32 closure item and the 36.8 follow-up ask (derived digit counts, `unitEm`, one joined label, `fits`), and the receipt drops its wrapper.

## Boundaries & Constraints

**Always:** presentation only (NFR-030). Everything 36.10 pinned in `lib/paymentPhases.source.test.ts` as the same text stays the same text in `app/renew.tsx` and `app/pay-session.tsx`: the phase union of six and `useState<...>('idle')`; `STILL_WAITING_MS = 45_000` and `POLL_INTERVAL_MS = 5000`; the realtime effect with `subscribeToPaymentStatus`, the always-on safety-net poll through `fetchPaymentStatus`, `handleStatusChange` (Pay for session reads the row once on `SUBSCRIBED` and ignores a status after teardown), the still-waiting timer and its cleanup with `supabase.removeChannel`; `handleConfirm` (schema check on the trimmed number, `setPhase('sending')`, every refusal code mapping, `setPhase('pending')`); `handleTryAgain`; the resume with `getPendingMemberPayment(memberRow.id)` (Renew) and `getPendingMemberPayment(memberRow.id, 'session')` (Pay for session); `resolveRefusal` and `SESSION_LAPSE_DAYS` eligibility; the Haptics success and error on Pay for session; `router.replace('/checkin')` and `router.back()`; the load functions with their reads; `loading={phase === 'sending'}`, `disabled={phase === 'sending'}` and `onPress={() => void handleConfirm()}`. `services/payments.ts`, `services/subscriptions.ts`, `lib/realtime/paymentStatus.ts`, `lib/sessionState.ts`, `constants/subscription-status.ts` and `constants/payment-status.ts` stay byte-identical to HEAD (pinned by `git diff --quiet`). No phase, timeout, retry or fallback is added: no unknown or retry-blocked node, no "Pay at the front desk", no failure reason, no offline-while-waiting banner, no "View receipt", no "Use by", no member-side time limit and no timer shown. No file under `supabase/` and no dependency changes.

**Screen rules:** Renew shows no expiry date and no status. The price is the dominant element at `display-numeral` through `formatFcfa` (amount parts from `amountParts`, one line, the 32.3 fit rule, the unit in `heading`) in a type-only block on `background`, not the hero module. The timeline is absent in Idle, appears when Sending starts with the steps "Request sent", "Approve on your phone", "Confirmed", and each phase gives exactly the node states of the table below (pure `paymentTimeline(phase)`). Step 1's line reads "Sending to {phone}" then "Sent to {phone}" (the phone isolated left to right), step 2's "Confirm the payment in your mobile money prompt. You can leave this screen; the payment continues.", step 3's empty until done then "Payment received"; the failed step 2 line reads "Not approved". After 45 s the one calm line "Still waiting for confirmation. This can take a minute." appears under the timeline. Verified reads "Renewal complete" (Renew, Done) or "Paid session confirmed" (Pay for session, "Scan now"); Flagged reads "This payment wasn't approved. You can try again." with Try again (and Back on Pay for session), never a reason. No exclamation mark anywhere: `renew.success.title` loses its "!" in English and its " !" in French, and leaves `VOICE_ALLOWLIST` (the list only shrinks). Each node's accessibility label is the step title plus a state word ("Request sent, done", "Approve on your phone, waiting for you", "Confirmed, not yet") joined to its line. Each phase change is announced through `announce` (request sent, still waiting, confirmed, not approved) by `useAnnounceOnChange`; Pay for session's polite live region around its phase cards goes (the announcement replaces it, never both), and on a failure focus moves to the failure title. An initiate error is one inline `Banner` above the button: warning tone, the neutral tone for `gym_suspended`, the cash-fallback wording kept as text, the screen back to Idle. The payer phone input and its validation are unchanged (`PhoneInput` countries `tara-money`); its error line follows the `Input` error line (danger glyph and words).

**Design system rules (DoD-S1 to DoD-S6):** no hex literal, no `#F87171`, no physical left or right (start and end only), tokens only, copy through locale keys, no `ThemedText`, `ThemedView`, `Card` or MaterialIcons in a rewritten file; the pieces stay prop-only (no supabase, service, realtime module, router or data hook; `useTheme` and `lib/a11y` are allowed) and take translated text as props; at font scale above 1.3 nothing is squeezed (the node column keeps its width, text wraps); the skeleton replaces only the content under the title row; `components/ui/*` shared components are reused with additive prop changes only (`ErrorFace` gains `tone`, `AmountText` gains optional props). `paymentStyles.ts` keeps its name and drops its one hex literal and its `hex-allowlist.json` entry (the allowlist shrinks by one, never grows). `lib/localeFormat.ts` is not edited and no raw `toLocale*` call is added.

**Never:** change the body of any moved function or the text of anything in the list above; edit a service, `lib/realtime/*` or the `payments` tests; edit the expected value of an existing test or drop or loosen an assertion (a pin whose subject this story deliberately changes is retargeted to a stricter or equal pin, each listed in the notes); add a payment state or retry; change Home or the scanner screens; push; start another story.

## Phases and nodes (the table `paymentTimeline` must return)

| Phase | Timeline | Step 1 Request sent | Step 2 Approve on your phone | Step 3 Confirmed | Under the timeline |
|---|---|---|---|---|---|
| Idle | none (null) | | | | |
| Sending | shown | active | pending | pending | |
| Pending | shown | success | active | pending | |
| Still waiting | shown | success | active | pending | the calm line |
| Verified | shown | success | success | success | success text |
| Flagged | shown | success | failure ("Not approved") | pending | failure text |

Only Flagged yields a failure node; only Idle yields no timeline; only the two waiting phases and Sending yield an active node.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Loading | `loading` | title row, then a skeleton of the amount and the phone row (one `SkeletonGroup`) | unchanged |
| Load error | `loadError` | `ErrorFace` (warning tone) with Try again that reloads, and a Back button | same flag, same reload |
| No plan (Renew) / not available (Pay) | `noActivePlan` / `notAvailable` | Renew: warning-tone face with Back; Pay for session: info-tone "See the front desk" face with Back, no retry | unchanged flags |
| Idle | `idle` | amount block, phone row, pinned Confirm button; initiate error Banner above it | unchanged |
| Sending | `sending` | phone disabled, button loading, timeline step 1 active with "Sending to {phone}" | double submit still blocked |
| Pending | `pending` | timeline step 2 active (violet, hourglass, finite pulse), Confirm gone | unchanged |
| Still waiting | `stillWaiting` | same plus the calm line | 45 s timer unchanged |
| Verified | `verified` | timeline complete, success text, Done (back) or Scan now (replace), success haptic on Pay | unchanged |
| Flagged | `flagged` | step 2 failure, failure text, Try again (and Back on Pay), error haptic on Pay, focus on the failure title | unchanged |
| Refusal | any refusal code | back to Idle, the mapped message in the Banner, `gym_suspended` neutral | unchanged |
| Large font | font scale above 1.3 | timeline text wraps beside a fixed node column, amount stays on one line (numeral capped at 1.3), unit below if it does not fit | N/A |
| Reduce Motion | on | active node static, no pulse | N/A |
| RTL | right-to-left | nodes at the start edge, phone run isolated left to right | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/renew.tsx`, `apps/mobile/src/app/pay-session.tsx` -- keep every line of logic; the JSX is rewritten (title row, `FormFrame`, faces, skeleton); `ThemedText`, `ThemedView`, the arrow Pressable, the `ActivityIndicator` and the live-region View go; they add `useAnnounceOnChange`, the memoised amount parts and timeline steps derived from the existing `phase`.
- `apps/mobile/src/components/ui/Timeline.tsx` (new), `apps/mobile/src/lib/ui/timelineSpec.ts` (new, pure node and line spec with tests), `apps/mobile/src/lib/paymentTimeline.ts` and `paymentTimeline.test.ts` (new, pure phase table, step texts through a translate function, state words, announcement keys).
- `apps/mobile/src/components/payment/` -- prop-only: `PaymentAmountBlock` (type-only block), `PaymentPayerPhone`, `PaymentPhaseMessage` (the calm line), `PaymentInitiateError` (Banner), `PaymentSuccess` and `PaymentFailure` (text only, buttons are pinned in the screens), `PaymentErrorFace` (face plus Back, replaces `PaymentErrorCard`), `PaymentSkeleton` (new), `paymentStyles.ts` (tokens only).
- `apps/mobile/src/components/ui/ErrorFace.tsx` and `lib/ui/feedbackSpec.ts` -- additive `tone` (`warning` default, `info`); `components/ui/AmountText.tsx` and `lib/numeralFit.ts` -- optional `unitEm`, `label`, counts derived from `value` (`digits` and `separators` stay as optional overrides so `src/dev` is untouched), `fits` honoured, one accessible element; `components/receipt/ReceiptSummary.tsx` loses its wrapper.
- `apps/mobile/src/locales/en.json`, `fr.json` -- new `paymentTimeline.*` (steps, lines, state words, step label, announce), faces and button labels; `renew.plan`, `renew.price`, `paySession.plan`, `paySession.price` and the four `pending.title` and `pending.description` keys go (nothing reads them); `renew.success.title` loses its exclamation mark.
- `apps/mobile/src/lib/paymentPhases.source.test.ts`, `lib/epic36Screens.source.test.ts`, `lib/voiceRules.test.ts` -- retargeted where the subject changes, extended with new stricter pins (the two screens and the pieces move from `EXTRACTED_ONLY_FILES` into `EPIC_36_FILES`); `apps/mobile/eslint/hex-allowlist.json` -- one entry out.
- Read only, must pass unchanged: `services/payments.test.ts`, `services/payments.receiptActor.test.ts`, `lib/sessionState.test.ts`, `lib/sessionState.cover.test.ts`, `lib/accessibility.source.test.ts`, `lib/checkinScreen.source.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] baseline: the mobile suite is green before any edit (count recorded)
- [x] pure first: `lib/paymentTimeline.ts` and `lib/ui/timelineSpec.ts` with tests (the table above for all six phases, Idle null, only Flagged a failure node, labels, announcements)
- [x] `components/ui/Timeline.tsx`; additive `ErrorFace` tone and `AmountText` props with tests; receipt wrapper removed
- [x] `components/payment/*` redrawn, `paymentStyles.ts` token-only; both screens rewritten around the same logic text; locale keys in en and fr (French flagged for a native read)
- [x] tests: retarget the listed pins, add the new ones; stage first, then show a new pin fail against the old screens and one against a mutation of the machine
- [x] diff the logic section of both screens against HEAD (only imports, JSX, derived values and the live-region line differ)
- [x] `docs/decisions.md` (dated, newest first, no line citations), `deferred-work.md` (close the three 36.11 entries; device walk to 38.1, weakest phone to 38.6, follow-ups), `sprint-status.yaml` (`36-11` to `review`, one `last_updated` line), the story notes, one local commit with "36-11" in the subject

**Acceptance Criteria:**
- Given either screen loads, then the dominant element is the price through `formatFcfa` at `display-numeral` in a type-only block with the plan line under it (and on Pay for session "Covers the whole day" and the lapse caption), the title row has Close at the end calling `router.back()`, and the payer phone row, primary action, timeline and phase message sit in a scrollable `FormFrame` with the action above the keyboard; Renew shows no expiry date or status.
- Given `components/ui/Timeline.tsx`, then it draws 24-pt nodes on a 2-pt `border-strong` line at the start edge with a 16-pt glyph, node states pending, active, success, failure and neutral, a finite pulse on the active node stopped under Reduce Motion, and one accessible element per step labelled title plus state word.
- Given `paymentTimeline(phase)`, then `paymentTimeline.test.ts` asserts the table for all six phases, that Idle has no timeline and that only Flagged yields a failure node.
- Given the other phases, then load error, no plan and not available are `ErrorFace` faces with Back (warning tone), Pay for session's not available (and not eligible) is the info-tone "See the front desk" face, the initiate error is one Banner above the button, and the copy has no exclamation mark and never "Do not close this window".
- Given a phase change, then it is announced through `announce`; focus moves to the failure title on a failure.
- Given the logic, then `paymentPhases.source.test.ts` still pins both machines as the same text, the services are byte-identical, and the existing payment tests pass unchanged.
- Given the shared parts, then `AmountText` derives its counts from `value`, takes `unitEm`, exposes one joined label and uses `fits`, and the receipt wrapper is gone.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`6d1f19e3`) before any code. Baseline before any edit: 4193 tests in 132 files, green. After: 4260 tests in 134 files (67 new). Real sizes: `app/renew.tsx` 350 to 363 lines, `app/pay-session.tsx` 411 to 411; new `components/ui/Timeline.tsx` (119), `lib/paymentTimeline.ts`, `lib/ui/timelineSpec.ts`, one new piece (`PaymentSkeleton`), `PaymentErrorCard` replaced by `PaymentErrorFace`. Typecheck, `check:i18n` (766 keys, parity) and lint (72 warnings, baseline 73, no error) pass. The diff of both screens against HEAD shows only imports and the rendered part (the machine, effects, timers, handlers and guards are the same text).

Judgment calls: (1) the plan line is the plan name alone, so the old "Plan" and "Price" label keys and the pending title and description keys (their text is replaced by the step 2 line) were removed from `renew.*` and `paySession.*`; (2) the `paymentTimeline.*` copy is shared by both screens (the steps are identical) while success, not-approved and still-waiting text stay per screen; (3) the announcement and the focus move both run on a failure and Pay for session's live region went (one way to say it); a possible double reading is a 38.1 check; (4) the load faces retry through the old reload function, so the skeleton replaces the face while it retries (no new screen state) and there is no offline variant of the body; (5) `AmountText` keeps `digits` and `separators` as optional overrides so `src/dev/DesignCheck.tsx` is untouched (no DEV bundle request needed); (6) the tone of the refusal Banner is read from the message (`gym_suspended` text) at render, because the refusal handler is frozen; (7) `paymentStyles.ts` kept its name and became tokens only.

Test edits beyond new tests (retargets, each equal or stricter): the receipt AmountText and wrapper pin in `epic36Screens.source.test.ts`; the Pay for session live-region pin, the paymentStyles hex pin, the piece list and the own-keys list in `paymentPhases.source.test.ts`; the `renew.success.title` entry of `VOICE_ALLOWLIST` in `voiceRules.test.ts`; the adopter lists in `actionsFields.source.test.ts` (FormFrame), `structure.source.test.ts` (BackControl) and `feedback.source.test.ts` (ErrorFace, Banner, Skeleton pieces); `EXTRACTED_ONLY_FILES` is gone (moved into `EPIC_36_FILES`). `services/payments.test.ts`, `payments.receiptActor.test.ts`, `sessionState.test.ts` and `sessionState.cover.test.ts` are untouched and pass. New pins shown failing once (edits staged first): the old screens from HEAD fail 18 of the new and retargeted pins; a mutated `STILL_WAITING_MS` and a failure node moved to step 3 fail the machine pin and the timeline table test.

Not proved here: nothing is rendered in a test, so layout, the pulse, keyboard behaviour, contrast on a device, right-to-left and a screen reader's output are device checks (Story 38.1) and the weakest phone is 38.6, both in `deferred-work.md`.

## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):** the Epic 19 kit walk of 36.10 on both screens, English and French, light and dark: idle, sending, waiting for approval (pulse stops), still waiting after 45 s, success, not approved, not available and not eligible; large font and a very pale and a very dark gym accent; the keyboard over the phone field with the button still reachable; a late approval still resolves the screen.
