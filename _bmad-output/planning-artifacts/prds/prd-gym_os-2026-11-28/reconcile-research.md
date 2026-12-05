# Reconciliation: research inputs vs PRD (2026-11-28)

Inputs: `research-competitors.md` (RC), `research-references.md` (RR). PRD: `prd.md`. Read-only comparison; no file edited.
Ordered by importance. "Where" names the PRD section that should carry it.

## Gaps (PRD drops or contradicts the research)

### G1. Mobile-money payment states are absent from the state list
- Research: RC s6 says mobile-money collection is a USSD/STK push the member approves on their phone. A timeout means "unknown", not "failed". Practitioners poll with backoff (about 5/10/20/40 s) and do not re-prompt for about 90 s. A self-service fallback (dial the operator approvals menu) is expected. MTN and Orange handle about 95% of Cameroon electronic transactions, and Camtel may add a third. No official operator documentation was retrieved.
- PRD today: FR-256 lists "loading, empty, error, offline and suspended" and stops there. NFR-030 and section 5 freeze payments, so a designer could treat payment as untouched. UJ-1 to UJ-3 never touch a payment.
- Gap: "pending / awaiting approval on your phone / outcome unknown" is a core payment surface that the revamp must design, because presentation is in scope even though logic is frozen.
- Where:
  - FR-256 consequences: add "pending-approval, timeout-unknown, retry-blocked and failed payment states".
  - NFR-030: say that payment presentation is in scope but logic is not.
  - Section 9: add an open question on whether the current app already has a pending state. The audit is partial and does not cover payments. Verify operator behaviour against official MTN and Orange docs.

### G2. RTL mechanics are thinner in the PRD than in the research
- Research: RC s5 lists these points.
  - Style props must be logical (start/end), not left/right.
  - Absolutely positioned elements and animations need manual `isRTL` handling.
  - Phone numbers, FCFA/XAF amounts, Latin gym names and QR codes inside Arabic text need bidi isolation, and frameworks do not do this automatically.
  - Apple HIG says to reverse the order of progress numerals but never flip the glyphs.
  - Some Android devices lack Arabic shaping, so bundling Noto Sans Arabic may be needed, at an unmeasured APK cost.
  - Arabic often needs different size and line-height than Latin.
  - Expo needs `supportedLocales` in the config plugin, and iOS requires the device language to be listed.
  - Design RTL from the first sketch, not by mirroring at the end.
- PRD today: FR-263 covers icon mirroring, bidi display and the restart prompt. NFR-035 covers the native build. Open question 1 covers the typeface but not the shaping fallback or its size cost.
- Where:
  - FR-263 consequences:
    - logical properties only;
    - absolutely positioned elements and animations verified in RTL;
    - bidi isolation of numbers, currency and Latin names;
    - progress indicators fill from the right.
  - FR-262 or FR-269: test on devices set to Arabic, including a low-end Android.
  - Section 9 open question 1: add the font-shaping fallback and the bundle-size trade-off.
  - NFR-035: add the `supportedLocales` config.
  - Process: UX specs are drawn RTL-first. This is also G5.

### G3. Apple duplicate-app risk is an unverified assumption but drives a scope decision
- Research: RC s1 says Trainerize published that Apple no longer accepts many white-label apps that are identical in code, and that personalised icons alone are not enough. RC calls it "the one finding with direct bearing on how far per-gym branding must go". The guideline number was not named.
- PRD today: NFR-035 says "identity beyond colour matters" with a `[ASSUMPTION]` tag. FR-261 then fixes identity at logo and name, and the tagged assumption says no per-gym layout or typeface. The risk and the cap are not tied together. If the risk is real, the cap is the thing that could fail store review.
- Open fact the PRD omits: whether GymOS ships one shared app or one binary per gym. The risk depends on this.
- Where:
  - Section 9: new open question: "one container app or per-gym builds, and does FR-261's logo + name + colour clear Apple's differentiation bar?" Owner: platform owner / dev, before the first build.
  - FR-261: cross-reference the question, and add a fallback ("if store review requires more, per-gym splash/icon/welcome content is the next lever").
  - NFR-035: keep the tag, and add that it gates FR-261's cap.

### G4. Streak and milestone as a shareable moment is dropped
- Research: RR s2 rows "Streak as a hero number plus flame" (Hevy, adidas, Strava) and "Streak or milestone as a shareable moment" (Ladder, Hevy). Note: "relevant to the existing celebration route".
- PRD today: the streak is in UJ-1 and UJ-2, and FR-266 mentions a celebration image. The PRD never says the streak number is the dominant element, and never says whether the celebration screen may offer share.
- Share would be a new feature, and the PRD says "no new features" and "no new routes". So the omission has to be resolved, not left silent.
- Where:
  - FR-254 or FR-256: name the streak number as the dominant element of the streak screen and the celebration route.
  - Section 9: new open question "Does the revamped celebration route offer share? If yes it is a new feature and needs an owner decision. If no, add it to section 5 Non-Goals as an explicit deferral." Apple HIG says activity-ring visuals may not be recoloured or used for branding, so if the streak or ring look borrows them, check it.

### G5. Stability, low bandwidth and bundle size are weak as constraints
- Research: RC s1 and the implications say incumbents are criticised for crashes, slowness and frequent logouts far more than for looks. RC s6 says Android is about 82-83% of Cameroon mobile traffic and data is expensive. The practices it recommends are local caching, queued sync, showing connectivity state rather than blank screens, lazy-loaded images and a small install size.
- PRD today: SM-C2 and NFR-032 cover crash rate and screen speed. They do not cover:
  - session persistence (unexpected logouts) as a counter-metric;
  - install and update size, which the revamp raises through a bundled Arabic font, a new icon set, stock images and a second theme;
  - a connectivity-state requirement for screens that load data.
- Where:
  - SM-C2: add unexpected sign-outs.
  - NFR-032: add an install-size budget and a stock-image weight limit, and require lazy loading.
  - NFR-032 or FR-256: add "a loading or offline state, never a blank screen".
  - Section 9: note that the target device and data profile is unmeasured (RC lists this as unverified). Draw it from the owner's own analytics.

## Checked and consistent (no action)
- Gym accent legibility (FR-260, NFR-031) matches RC s4 (derived light/dark accent plus on-accent, WCAG 4.5:1 and 3:1, very pale and very dark seeds as test cases).
- The restart on switching to or from Arabic (FR-263) matches RN docs. One nuance: the restart need depends on device language versus app language.
- Photography (FR-266, open question 4) matches RR s1 and its implications.
- Native tab bar (FR-268) is consistent with Apple HIG.
- Western digits (FR-264) is an owner decision. RC s5 notes that digit choice is locale-dependent and that Egypt and Sudan use both. The Mauritania and Sudan decision is already in the sprint log, so this is not a gap, but the research does not back the choice either way.

## Minor, optional
- RC s2 and RR s2 show that praised apps animate completion moments (set done, rings close) and use brand-specific loading and empty states. FR-252 has a motion token but no requirement for completion motion. It could go into FR-254 or FR-256 as "check-in success and streak update have a designed completion moment".
- RR s3: all references are consumer apps, and none shows per-tenant branding. Open question 6 covers the search gaps but not this one, so the accent-coexistence design is its own task for the UX pass.
