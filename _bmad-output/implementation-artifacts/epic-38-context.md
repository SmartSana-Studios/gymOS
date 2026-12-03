# Epic 38 Context: Acceptance and release

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

The owner can go through every screen of the member app on a real phone, in Light and Dark and in English and French, write down pass or fail with a note for each, and sign off or send screens back. Before that, the sweeps a developer can prove are finished (no colour literal outside the token file, no starter leftovers, no missing French key, no hard-coded English, no date or number formatted outside the shared formatters), the numbers show the app is not slower or bigger than the 1.8 baseline, and one native build with a written release plan, a staged rollout and a rollback path is ready. Nothing merges to master or reaches a store until the owner accepts on a device. The epic is honest about the split: typecheck, tests, key parity, lint and source scans prove the rules a machine can read; whether a screen looks like a different screen with different text, and is legible in bright sun, is only proven by the owner's eye.

## Stories

- Story 38.1: The owner review checklist (31 routes, four walks; documentation plus one source test, no screen)
- Story 38.2: The review set-up kit (`scripts/epic38-qa`; local helper scripts, no app code)
- Story 38.3: Hex literal and dead-code sweep to zero
- Story 38.4: English and French completeness sweep
- Story 38.5: Release candidate: merge master, re-run the gate, cut the review build, write the release plan
- Story 38.6: Performance and install-size gate against the Epic 32 baseline (SM-C2)
- Story 38.7: Owner review rounds and acceptance (the owner's story; the only story that merges to master)
- Story 38.8: Production build, store submission and staged rollout (the owner's store clicks)

Order: 38.1 and 38.2 prepare the owner's review; 38.3 and 38.4 are the developer-provable sweeps; 38.5 merges master into the branch, re-runs the gate and cuts the review build and release plan; 38.6 measures that build against the Epic 32 baseline; 38.7 is the owner's acceptance; 38.8 is the production build and staged rollout, started only after 38.7 records acceptance. A story that finds a screen fix is needed writes the fix on the branch with the proof of the epic that owns the screen and never widens scope beyond presentation (NFR-030).

## Requirements & Constraints

- FRs: FR-252, FR-255, FR-269. NFRs: NFR-030, NFR-031, NFR-032, NFR-035 (acceptance measures SM-1, SM-2 and the counter-metric SM-C2). UX-DRs built here: UX-DR11, UX-DR36, UX-DR187 to UX-DR191, UX-DR193 to UX-DR198; UX-DR18, UX-DR171, UX-DR172, UX-DR182 and UX-DR184 are checked in the walks and sweeps, not built.
- Deferred with Arabic: UX-DR168, UX-DR170, UX-DR173, UX-DR175, UX-DR176, FR-262, FR-263, FR-264, SM-3. Nothing right-to-left is built or tested; the walks are English and French only (four walks, not six).
- No logic changes are carried. The six accepted logic changes that remain in the revamp (theme preference store, gym accent contrast, decimal separator by locale, gym name and logo on the gates, the workout-plan scroll container, the notifications scroll container) are each delivered in their own epic; the walks only regression-check them on a device.
- Release steps depend on 1.8 being public in both stores (PRD section 5). Nothing is pushed, merged to master or submitted by any story before 38.7 records the owner's acceptance. One EAS build, at the end of the revamp (owner decision 2026-11-30); the review is done on a development build against the local stack, never production.
- The fail rule (FR-269, UX-DR195): a screen fails if it still reads as the same pattern as another screen, or if it breaks parity or contrast. Failed screens are reworked, not argued; a screen is reviewed at most three times and a screen that fails round 3 returns to design and blocks acceptance.
- Story 38.1 is documentation plus one source test (no component renderer exists; the mobile suite is node-only vitest). The test proves the checklist is complete and well formed, not that any screen passes. No existing test is edited.
- Tests that prove a rule a machine can read go in `apps/mobile/src/lib/*.source.test.ts`; anything a phone must show is a checklist row, not a test.

## Technical Decisions

- The checklist precedent is `_bmad-output/implementation-artifacts/epic-22-browser-qa-checklist.md`; the Epic 32 phone-pass sheet is `epic-32-device-test.md`. The route table is the one in EXPERIENCE.md "Information Architecture" (31 route screens verified against `apps/mobile/src/app`, MA-22 reserved with no route).
- A theme and a language are set once per walk (four sittings, not 124 set-ups): Light English, Light French, Dark English, Dark French, each visiting all 31 routes in IA order.
- A state a phone cannot reach today is reviewed against the spine's text and marked "deferred", never skipped. Statuses of the four "unverified existing behaviour" items are read from the decisions entries of the stories that touched them, not assumed.
- The mobile Vitest has no renderer; a checklist file is parsed by a source-reading test in the style of `lib/epic37Screens.source.test.ts` (pure helpers over `readFileSync`, comments stripped where code is scanned).
- Lint warnings stay at or below 73; the hex allowlist only shrinks (it is empty since 37.8; 38.3 removes the rule's last exceptions).

## Cross-Story Dependencies

- 38.1 carries every device check the Epic 32 to 37 stories deferred with `closes_in` 38.1 (about eighty entries in `deferred-work.md`, consolidated into the checklist so the owner has one list), the Epic 32 phone-pass rows that need a real build, the Epic 33 checks that need Hermes, the four "unverified existing behaviour" statuses and the open decisions the spines name. Weakest-phone measurements go to 38.6 (the Epic 32 device numbers from the tag `perf-baseline-32-1`).
- 38.2 builds the set-up kit the checklist's states depend on (`scripts/epic38-qa`); until it exists the checklist names the existing kits. 38.5 marks each route whose file master touched as "changed on master since the fork" in the checklist's note column. 38.3 names each file it touches in the checklist's note column. 38.4's device check is the two French walks. 38.7 fills the checklist in and records acceptance; 38.8 is blocked while the Apple duplicate-app fields in the release runbook are empty.
- Deferrals that name Story 38.1 in `deferred-work.md` (`closes_in` or the text) are acceptance criteria of 38.1; deferrals that name 38.3, 38.4, 38.5, 38.6 or 38.8 are theirs and are not folded into the checklist except where they also name 38.1.
- Open owner decisions that no story decides (stock images FR-266, Apple duplicate-app risk, rollout thresholds, the French native read, the items marked "owner to confirm" in the Epic 35 to 37 entries) are listed in the checklist's decision table with the decision column empty.
