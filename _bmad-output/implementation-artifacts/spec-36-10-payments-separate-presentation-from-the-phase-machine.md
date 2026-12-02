---
title: '36-10 Payments: separate presentation from the phase machine (MA-30, MA-17, extraction only)'
type: 'refactor'
created: '2026-12-02'
status: 'done'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: 'e6458445'
context:
  - '{project-root}/_bmad-output/planning-artifacts/epics-mobile-revamp.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-36-context.md'
  - '{project-root}/apps/mobile/AGENTS.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** `app/renew.tsx` (406 lines, MA-30) and `app/pay-session.tsx` (456 lines, MA-17) each hold a full copy of the same six-phase payment machine (`idle`, `sending`, `pending`, `stillWaiting`, `verified`, `flagged`) and the JSX of every phase in one file, so Story 36.11 (a type-only amount block and a three-step timeline) cannot change how payments look without touching code that decides how payments work. Pay for session also borrows nine Renew copy keys (plan and price labels, payer phone and hint, sending text, pending title, still-waiting line, not-approved line, payer phone error), so a wording change on Renew reaches it. Nothing proves the frozen phase logic survives a refactor.

**Approach:** Story 36.10 of `epics-mobile-revamp.md` (with the Epic 36 intro, the "Extraction before restyle" rule and DoD-S6) is the source of truth. The presentation moves into prop-only components under `components/payment/` (amount block, payer phone row, phase message, initiate-error line, success view, failure view, and one error card for the load and not-available faces). The phase machine does NOT move: the story says that everything that decides a phase "stays in the two screen files, byte for byte", and the new source test reads both screen files for it. (The brief for this run says "into a hook"; the story's acceptance criteria are the frozen intent and win, since a hook would break the byte-for-byte clause and the test the story asks for.) Pay for session gets its own `paySession.*` keys for what it borrows from `renew.*`, with the same wording in English and French. A new `lib/paymentPhases.source.test.ts` pins the machine as text in both files and the payment files read-only. This is an extraction, not a redesign (36.11 restyles).

## Boundaries & Constraints

**Always:** nothing visible changes: same cards, same order, same strings in both languages, same old styling (`ThemedText`, `Card`, `Button`, the old style values, which move into one shared `components/payment/paymentStyles.ts`; its one hex literal `#F87171` moves with them, so `eslint/hex-allowlist.json` swaps the two entries `src/app/pay-session.tsx` and `src/app/renew.tsx` for the one `src/components/payment/paymentStyles.ts`: it shrinks by one). The price still reads as the plan price, a space, the plan currency (the screens build the text exactly as the old JSX did); the amount block with `formatFcfa` and `AmountText` is Story 36.11's. Everything that decides a phase stays in the two screen files as the same text, diffed against HEAD: the phase union of six; `STILL_WAITING_MS = 45_000` and `POLL_INTERVAL_MS = 5000`; the realtime effect with `subscribeToPaymentStatus`, the always-on safety-net `setInterval` poll through `fetchPaymentStatus`, `handleStatusChange` (Pay for session also reads the row once on `SUBSCRIBED` and ignores a status after teardown), the `STILL_WAITING_MS` timer and its cleanup with `supabase.removeChannel`; `handleConfirm` (the `initiatePaymentSchema.shape.phoneNumber` check on the trimmed number, `setPhase('sending')`, every refusal code mapping including `payment_already_pending` and `gym_suspended`, then `setPhase('pending')`); `handleTryAgain`; the resume through `getPendingMemberPayment(memberRow.id)` (Renew, purpose `subscription` by default) and `getPendingMemberPayment(memberRow.id, 'session')` (Pay for session); `resolveRefusal` and `SESSION_LAPSE_DAYS` eligibility; the Haptics success and error on Pay for session; `router.replace('/checkin')` and `router.back()`; the load function with its member and subscription reads; the loading button (`loading={phase === 'sending'}`) and the disabled phone input while sending that block a double submit; the live region View around Pay for session's phase cards. `services/payments.ts`, `services/subscriptions.ts`, `lib/realtime/paymentStatus.ts`, `lib/sessionState.ts`, `constants/subscription-status.ts` and `constants/payment-status.ts` stay byte-identical to HEAD (pinned by `git diff --quiet`). No phase, timeout, retry, fallback or key of `renew.*` is added, changed or removed (Renew's keys are all still read by Renew). No file under `supabase/` or any dependency changes. No `components/payment` file imports `supabase`, a `@/services/` module, a `@/lib/realtime/` module, `expo-router`, a data hook or `useFocusEffect`, none calls `fetch` or `Alert`, none holds a literal sentence, `MaterialIcons` or a physical side.

**Own copy keys (UX-DR129):** the screen Pay for session reads, under `paySession.*` in `en.json` and `fr.json`, the same text it showed from `renew.*`: `plan`, `price`, `payerPhone`, `payerPhoneHint`, `sendingPaymentRequest`, `pending.title`, `pending.stillWaiting`, `pending.failed` (the not-approved line) and `errors.payerPhoneInvalid` (the ninth borrowed key: the story's list names the first eight and says "what it borrows today"; the phone error is borrowed too, so it moves as well). Values are copied word for word from the `renew.*` values (checked by a script at build time and recorded in the notes); French is the existing French, no new translation, nothing flagged beyond that it is a copy. After the change `pay-session.tsx` holds no `'renew.` key. `check:i18n` parity passes and no key is left unused.

**Never:** change the body of any moved function or the text of anything in the list above; edit a service, `lib/realtime/*` or the `payments` tests; edit the expected value of an existing test or drop or loosen an assertion; touch `components/ui/*` shared components (reused as they are); add a payment state or retry; change `Home` or the scanner screens; push; start another story; build the 36.11 amount block, timeline or `AmountText` changes.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Idle or sending | `phase` `idle` or `sending` | plan card, payer phone card (input disabled while sending), initiate error if any, the confirm button (`loading` while sending) | unchanged |
| Pending | `pending` | plan card, message card with title and description | unchanged |
| Still waiting | `stillWaiting` | the same card plus the still-waiting line | unchanged |
| Verified | `verified` | success card with the done button (Renew `router.back()`) or the scan button (Pay for session `router.replace('/checkin')`, Haptics success) | unchanged |
| Flagged | `flagged` | failure card with the not-approved line and Try again; Pay for session adds the Back button; Haptics error on Pay for session | unchanged |
| Refusal | any refusal code | `phase` back to `idle` and the same mapped message; `payment_already_pending` and `gym_suspended` as before | unchanged |
| Resume | pending payment found at load | `pending` with the id, subscription purpose on Renew, `session` on Pay for session | unchanged |
| Load errors | load failed / no plan / not available | the same error cards; Renew retry link, Pay for session retry link plus Back | unchanged |
| Pay for session wording | any `paySession.*` moved key | same text as the old `renew.*` text in en and fr | N/A |
| Renew wording changes later | a `renew.*` value edited | no change on Pay for session | N/A |

</frozen-after-approval>

## Code Map

- `apps/mobile/src/app/renew.tsx` (406 lines) and `apps/mobile/src/app/pay-session.tsx` (456 lines) -- keep every line of logic; the JSX under the title is replaced by the pieces; unused imports go; the `error`, `card` and `row` styles move out.
- `apps/mobile/src/components/payment/` -- new, props only: `PaymentAmountBlock` (plan and price rows, `children` for Pay for session's two caption lines), `PaymentPayerPhone` (label, `PhoneInput`, hint, error), `PaymentPhaseMessage` (title, description, optional still-waiting line), `PaymentInitiateError` (the red line, optional alert role), `PaymentSuccess`, `PaymentFailure` (message, Try again, optional Back), `PaymentErrorCard` (message, optional retry link, optional Back), `paymentStyles.ts`.
- `apps/mobile/src/locales/en.json`, `fr.json` -- nine new `paySession.*` keys.
- `apps/mobile/src/lib/paymentPhases.source.test.ts` -- new, per the story: both screens pin the six phases, the two constants, both calls, the purpose, the handlers and guards as text; the `components/payment` files hold exactly the listed set and are prop-only; no `'renew.` key in `pay-session.tsx`; the paySession keys exist in both locales with matching placeholders; the payment files are byte-identical to HEAD.
- `apps/mobile/src/lib/epic36Screens.source.test.ts` -- `EPIC_36_FILES` gains the two screens and the pieces (exists, no sentence, no MaterialIcons).
- `apps/mobile/eslint/hex-allowlist.json` -- two entries swapped for one.
- Read only, must pass before and after unchanged: `services/payments.test.ts`, `services/payments.receiptActor.test.ts`, `lib/sessionState.test.ts`, `lib/sessionState.cover.test.ts`, `lib/accessibility.source.test.ts` (Haptics pins on `app/pay-session.tsx`), `lib/checkinScreen.source.test.ts`, `lib/voiceRules.test.ts`.

## Tasks & Acceptance

**Execution:**
- [x] baseline: the mobile suite is green before any edit (count recorded)
- [x] `components/payment/*` and the screens: replace the JSX with the pieces, remove the moved styles and unused imports, keep all logic text; hex-allowlist swap
- [x] `locales/en.json`, `fr.json`: the nine `paySession.*` keys; Pay for session reads them; a script proves the values equal the old `renew.*` values
- [x] `lib/paymentPhases.source.test.ts` (new), `lib/epic36Screens.source.test.ts` (extend); stage first, then show a new pin fail against the old screens and one against a mutation of the machine
- [x] diff the logic section of both screens against HEAD (only the JSX, imports, styles and keys differ)
- [x] `docs/decisions.md` (dated entry, newest first, no line citations), `deferred-work.md` (device walk to 38.1 with the Epic 19 kit, weakest phone to 38.6, what 36.11 inherits), `sprint-status.yaml` (`36-10` to `review`, one `last_updated` line), the story notes, one local commit with "36-10" in the subject

**Acceptance Criteria:**
- Given the two screens, when their presentation is extracted, then `components/payment/` holds the amount block, payer phone row, phase message, initiate-error line, success view and failure view taking props and callbacks only, and nothing that decides a phase moved or changed (diffed against HEAD and pinned as text).
- Given Pay for session, when it no longer borrows Renew's keys, then it reads its own `paySession.*` keys with the same wording in English and French, and `check:i18n` passes with no unused key.
- Given `lib/paymentPhases.source.test.ts`, when run, then for both screens it asserts the six phases exactly, the two constants, both calls, the pending purpose (none for Renew, `'session'` for Pay for session) and that `components/payment` imports no `supabase`, no `@/services/*` and no `@/lib/realtime/*`.
- Given the existing payment tests, when run, then `services/payments.test.ts`, `services/payments.receiptActor.test.ts`, `lib/sessionState.test.ts` and `lib/sessionState.cover.test.ts` pass before and after, unchanged.
- Given `pnpm --filter @gymos/mobile test`, `pnpm run typecheck`, `pnpm run check:i18n`, mobile lint (warnings not above 73), `scripts/ci-local.sh --only static` and `--only unit` and the sprint-status validator, then they pass (static may fail only on the known load-sensitive `scripts/landing-gate` timing tests; rerun once and say so).

## Implementation Notes

Built in the right order: the spec and the sprint-status line were committed (`5c31c415`) before any code. Baseline before any edit: the mobile suite was green at 4108 tests in 131 files. Real sizes, before to after: `app/renew.tsx` 406 to 350 lines, `app/pay-session.tsx` 456 to 411; new `components/payment/` with seven pieces and `paymentStyles.ts`, new `lib/paymentPhases.source.test.ts` (55 tests). Mobile suite 4108 to 4193 tests (132 files); typecheck, `check:i18n` (755 keys, parity) and lint (72 warnings, baseline 73, no error, none new on the touched files) pass.

Judgment calls: (1) the brief for this run said the phase machine moves into a hook; the story's acceptance criteria say everything that decides a phase "stays in the two screen files, byte for byte" and the new source test reads both screen files, so the machine stayed and only the presentation moved (a diff of the logic section of both files against HEAD shows only the imports and one key differ); (2) `paySession.errors.payerPhoneInvalid` is a ninth borrowed key beyond the eight the story lists, moved because the screen borrowed it too and the criterion is that Pay for session no longer borrows Renew's keys; the nine values were checked by script as word for word equal to the old `renew.*` values in English and French, and Renew's keys are unchanged; (3) the price still renders as the plan price, a space and the currency (the instruction to use `formatFcfa` for money applies to the amount block of 36.11, because changing the text now would change what is visible in an extraction story; recorded in `deferred-work.md` as inherited by 36.11); (4) the pieces keep `ThemedText`, `Card` and the one `#F87171` in a shared `paymentStyles.ts` (the Profile 36.1 precedent), so `hex-allowlist.json` swaps two entries for one (it shrinks), and because the restyle scans over `EPIC_36_FILES` would reject them the new files join a separate `EXTRACTED_ONLY_FILES` list in `epic36Screens.source.test.ts` that gets the exists, no-sentence and no-`MaterialIcons` scans only (36.11 moves them across).

Test edits beyond new tests: one addition in `lib/epic36Screens.source.test.ts` (the `PAYMENT_PIECES` and `EXTRACTED_ONLY_FILES` lists and the three basic scans now run over them as well); nothing retargeted, nothing weakened. `services/payments.test.ts`, `payments.receiptActor.test.ts`, `sessionState.test.ts`, `sessionState.cover.test.ts`, `accessibility.source.test.ts`, `checkinScreen.source.test.ts` and `voiceRules.test.ts` are untouched and pass. New pins shown failing once (edits staged first): the old `pay-session.tsx` from HEAD fails three of the new pins (no old presentation, no `renew.` key, the nine own keys read); a changed `45_000`, a dropped `'session'` purpose and a `supabase` import in a piece each fail the matching pin.

No `src/dev` or `__DEV__` file was touched, so no DEV bundle request was needed. Device walk to Story 38.1, weakest phone to 38.6, what 36.11 inherits (`deferred-work.md`).


## Spec Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @gymos/mobile test` -- expected: all pass, the baseline count plus the new tests
- `pnpm run typecheck`, `pnpm run check:i18n`, `pnpm --filter @gymos/mobile lint` -- expected: pass, warnings not above 73
- `bash scripts/ci-local.sh --only static` then `--only unit` -- expected: PASS per stage (no edits while it runs)
- `uv run .claude/skills/bmad-sprint-planning/scripts/sprint_plan.py validate --status-file _bmad-output/implementation-artifacts/sprint-status.yaml` -- expected: valid

**Manual checks (owner, Story 38.1):**
- With the Epic 19 kit (`scripts/epic19-qa/start-edge-functions.sh`, `node scripts/epic19-qa/fake-tara.mjs &` on port 4010, `node scripts/epic19-qa/seed.mjs`, `scripts/epic19-qa/start-mobile.sh`): `node scripts/epic19-qa/state.mjs none`, open Pay for session and pay, approve with `tara.mjs success` (success card, scan button), decline with `tara.mjs failed` (not-approved line, Try again, Back), leave one unanswered for 45 s (still-waiting line); `state.mjs expired` then Renew `[ASSUMPTION: the kit's expired member reaches /renew; if not, assign a short-dated plan from the dashboard]`. Every phase looks and reads the same as before this story, in English and French.
