# Triage of the 112 failing mobile tests (2026-12-04, at e3ff9f48)

Paths under `apps/mobile/src/` unless noted. Numbers are the order of the failing tests in a JSON run (`vitest run --reporter=json`), by file as the run lists them. Read-only investigation; ratios computed from the accent functions, nothing seen on a device.

## A. Old appearance only (89): update the test and the design text

| Cause | Tests |
|---|---|
| New dark neutrals: background `#0B0B0D`, surface `#17181B`, surface raised `#232428`, border `#2E3035`; light unchanged; contrast floors still pass | 1-21, 23-32, 92, 94, 99 (9 = DESIGN colours block) |
| `accent-muted-dark`: code fix too, `tokens.ts` and DESIGN say `#31302E`, the computed value is `#332A1C` | 22 |
| French "série" became "flamme" (owner's word) | 33, 35, 88, 95-98, 106-109 |
| Smaller type and the four-step text size (owner asked) | 101-103 |
| Title rows became `ladder/AppHeader` (header role, back handlers, close at the end kept) | 36-39, 43, 44, 53-65, 105 |
| Streak redesign (`resolveTypography` gained a size argument; a `Card\b` regex now hits `PhotoCard`) | 40, 41 |
| Profile redesign (avatar 96, logo beside gym name, edit in a drawer, menu cards) | 34, 49, 51, 52, 90, 91, 104 |
| Sign-in redesign (photo frame, "Continue in ..." buttons, new keys) | 66, 68-72 |
| Sign-up steps and body profile (`PillButton`, `StepScreen`, `AppHeader`; logic kept; gym accent only from Profile) | 77, 78, 82, 84, 85 |

New computed DESIGN rows (dark): text-primary on background 18.17; text-secondary lowest 6.20; tertiary 5.03; border-strong 3.79; platform accent fill 6.36; status text 5.61; status fill 4.27; focus ring 14.33. Dark gym-accent fixtures shift too (check each; a grey chip measured 4.45 on the muted wash).

## B. Real defects

| # | Test | Defect |
|---|---|---|
| B1 | 42 | Streak week bars (`components/StreakHero.tsx`) on a surface card: empty bar 1.15 dark / 1.14 light against the card; waiting-to-sync (`accent.muted`) 1.10-1.51 / 1.14-1.37 and as low as 1.00 against empty for navy, near-black and hot pink gyms. The progressbar element is gone (the block is one labelled button; caption says goal met). `StreakHeroSkeleton` still draws a ring |
| B2 | 50 | No focus ring: `ProfileMenu` rows, language buttons, `ProfileEditSection` (photo rows, avatar), `ProfileIdentity` (cover pencil, avatar), `HomeBar` (avatar, bell), `HomeHero` notice bar, `PhotoCard` pressable, `ProfileVersionLine` privacy link |
| B3 | 67 | `app/onboarding/language.tsx`: spoken label "English, 1 of 2", visible "Continue in English" (label must contain the visible text) |
| B4 | 73, 75, 79, 83 | Headline capped at 140% on lockout and sign-up steps; the design requires 200%. A French word broke at 360 wide at 200% |
| B5 | 76 | `ui/ProgressSteps` unfilled segment is `border`: 1.49 on the dark background (`border-strong` 4.81) |
| B6 | 111, 112 | Unselected option tile (`lib/ui/optionRowSpec.ts`): outline 1.49 dark / 1.27 light (floor 3; `border-strong` 4.81 / 3.52). Selected experience description is text-secondary on the wash (5.64), the design allows only text-primary there |
| B7 | 93 | `app.json` splash `#0A0F17` and `assets/images/splash-icon.png` has it baked in; background-dark is `#0B0B0D`. Needs PNG re-export; shows after a native build. Android adaptive icon is still brand navy |

Found without a failing test:
- Gym logo gone from Home: `components/ladder/HomeBar.tsx` shows the member avatar and gym name only. FR-261, the DESIGN gym-identity table and EXPERIENCE MA-09 require logo 40 and name. The dead `components/home/HomeHeader.tsx` still draws it and passing tests check that file.
- Light setting: `app/onboarding/phone.tsx` (about 111) and `otp.tsx` (about 245) take error colours outside `AuthScreen`'s dark scope: 3.01 and 3.11 on `#0B0B0D`, floor 4.5.
- `ladder/StatRing` badge wave behind the numeral (floor 3): dark white gym 2.30 where both waves overlap, pale yellow 2.56; light near-black 2.65, navy 3.05.
- Poppins is loaded under the Barlow family names for 400-700 (`app/_layout.tsx`, `assets/fonts-preview`); numerals (800) stay Barlow. "FCFA" in Poppins 700 is 2.593 em, `lib/numeralFit` takes 2.42 from DESIGN prose.
- Fixed-height photo cards (Home 300, Streak 260, overflow hidden) may clip at large text. Not verified.

## C. Guards against a fixed commit or list (4)

| # | Compares with | Replace with |
|---|---|---|
| 46 | exact list of `components/profile` files | add `ProfileMenu.tsx`, then the E hook fix |
| 86 | `CHANGED_SINCE_FORK` / `UNTOUCHED_SINCE_FORK` in `lib/formatAndLayout.source.test.ts`; 11 files missing (`TextSizeControl`, `profile/ProfileMenu`, `ladder/*`) | scan all of `app/` and `components/`, drop the fork split |
| 100 | legacy `Colors.dark` as before Story 32.2 | assert each legacy key equals its current token alias |
| 110 | frozen `FormFrame` importer list | add `components/ladder/StepScreen.tsx` |

Also: the "byte-identical to HEAD" guards in the epic36 and epic37 tests (and one inside #62) pass once committed and guard nothing.

## D. Dead code (5)

45 `components/GoalRing.tsx` (and ringReveal); 87 `GoalRing`, `home/HomeHeader.tsx`; 74 `lockoutRegionHeight` (`lib/otpView.ts`); 80 `ladderLine` (`lib/onboardingOptions.ts`); 81 `optionLadderSpec` and ladder line constants (`lib/ui/optionRowSpec.ts`). Also dead: `streakHeroLayout` (`lib/streakHero.ts`). Passing tests pin the dead files too: `lib/homeHeader.source`, `homeView.source`, `weeklyRing.source`, `epic35Screens.source`, `formatAndLayout.source`.

## E. Other (3)

47, 48: a scanner forbids every `@/hooks/use-*` but `use-theme`; profile pieces use the accent hook, which is not a data hook (epic37's scanner allows it). 89: Home screen must stay under 250 lines without comments, it is at the limit.

## Tests that read the design documents

- `lib/designSpine.testsupport.ts` parses DESIGN.md frontmatter (colors, rounded, spacing, elevation including the "no shadow" and sheet border strings, motion): `constants/tokens.test`, `constants/motion.test`, `lib/themePreference.test`.
- `lib/designSpineTypography.testsupport.ts` reads the typography block (Latin styles: size, line, weight, tracking, Barlow family, maxFontScale) for `constants/typography.test`; `lib/numeralFit.test` reads the prose phrases "the widest digit is N em", "the separator N em", "\"FCFA\" N em". Keep these formats.
- No test reads EXPERIENCE.md; `voiceRules` and `locales/engage` hold hand copies; `reviewChecklist.source` reads the review checklist and `deferred-work.md`.

## Document sections that contradict the code (`ux-designs/ux-gym_os-2026-11-28/`)

DESIGN.md: frontmatter colours and component tokens (option-row, step-progress, buttons); Brand & Style; Colors (navy prose, accent roles, contrast rows); Typography (Poppins for text, sizes, text-size steps, 14 floor, FR-253 table, 200% exceptions, uppercase headlines); Layout (header bar, archetypes, gym identity); Elevation/Shapes (radius 20); Components (hero, goal ring, option row, step progress, sheets, pill button, rows, avatar 96, launch); Imagery (photography); Do's and Don'ts.
EXPERIENCE.md: accent rule; information architecture (`app/history`, `app/body-profile`); French streak strings; Component Patterns and Sheets (edit-profile drawer, ring, option row); Accessibility Floor (140% headline exception); per-screen blocks MA-01 to MA-09, MA-12, MA-24, MA-27 and pushed-screen headers; always-dark sign-in and sign-up.

Values in code and in no document: the dark hexes and `#332A1C`; text-size steps and scales (.86/.93/1.12); headline cap 1.4; photo heights 300/260/200 and share .7, wash and scrim stops, step band .2 (112-184); radius 20; StatRing 88/38/7, open 60; WeekStrip dot 34, border 1.5; streak bars 8 high radius 4; header margin 12; HomeBar avatar 36 in 40; profile avatar 96, offset -64, menu tile 36, edit badge 32, version mark 28; compact segmented control 34 with hitSlop 7; slider thumb 24; OTP autofocus 500 ms; 8 s account and saved-body read limits. Still old navy, check: `inverse-text-dark`, `celebration-scrim-dark`, `brand-navy`, `border-strong-dark`.

Not verified: anything on a device; text contrast over the photos; the UX `.working` scripts were not rerun, so other contrast rows need recomputing; both documents were read in parts.
