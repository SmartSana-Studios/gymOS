# EXPERIENCE.md polish log (2026-11-28)

Method: bmad-review structure lens then prose lens, reader type llm and humans. Fixes applied directly. Words: 27351 before, 27288 after (the pass was mostly restructuring, not cutting).

## Structure moves (42 edits)

- Heading hierarchy: "Sheets and Notices" demoted from H2 to H3 under Component Patterns (it is not in the fixed section order); its four sheet headings demoted H3 to H4. (5)
- Duplicate rule merged: "Accent role map" folded into "Accent rule" (three-role statement, focus-ring note, the old-spine NOTE FOR UX kept). (3)
- Dense paragraphs turned into nested lists, lossless: Locales, Gym identity, Accent scope, Validation timing, Language and direction change, Font scale (rules now one list, which is the single home for the large-type behaviour), Screen Migration Notes items 2 and 7, Inspiration "AI-made tells". (9)
- Per-screen Specs intro paragraph turned into a list; FR-253 coverage paragraph turned into a four-row table (Numeral-led, Title-led, Control-dominant, Other dominant element). (2)
- Shared rule cited instead of restated: Check-in model (Mobbin pass) cites Inspiration; segmented control, calendar day cell and input component rows cite Accessibility Floor (Font scale, Touch targets, RTL and bidi); MA-02, MA-03, MA-05 cite Validation timing and Keyboard (autofill); MA-03 RTL cites Boxes; MA-04 cites Spoken forms; MA-10 bracket pulse cites Finite pulses; MA-24 ring stacking cites Font scale; MA-09 hero anatomy cites the hero-module row; Accessibility Gestures, Timeouts and Announcements cite Interaction Primitives, Component Patterns and Sheets and Notices; Screen Migration item 8 cites Flow 23. (19)
- Flow cleanup: Flow 2 Variant and Failure no longer both state the "See front desk" fallback; Flow 19 steps reordered so the Climax is last, its restated fallbacks replaced with a cross-reference, the stray blank line removed; Flow 24 three run-together lines separated. (4)

## Prose fix classes (13 edits)

- Comma splice or run-on: Locales gym-switch sentence; "`[ASSUMPTION]` this is" capitalised.
- Ambiguous antecedent: "All of them are in" became "Every item is listed in"; "It is the primary action" (front-desk info sheet) became "Its trigger is the primary action"; "removes it from all of them" became "removes the accent from all of them"; "disabled ... or with a persistent helper" made explicit ("disabled with").
- One term per concept: "Latin digits" became "Western digits" (5 places; "Latin numbering system" kept as the Intl term); "front-desk sheet" became "front-desk info sheet" (3 places).
- Filler: "simply stays".
- Shorthand: "FR "séance" vs "cours"" spelled out.

## Declined (could change meaning)

See the report returned to the caller.

## Verification

All `{token}` references unchanged in set (two extra mentions of existing tokens); all resolve against DESIGN.md frontmatter (colour roles via `-dark` or `-light`); the only unresolved strings are the same placeholders as before (`{amount}`, `{n}`, `{gym}` and similar copy placeholders, `spacing.3`, `token.path`). Frontmatter identical. 14 H2 sections in the original order. 31 MA blocks before and after. Logic-change tables: 11, 7 and 4 rows before and after. `[ASSUMPTION]` 75 before and after; `[NOTE FOR UX]`, `(revamp)` 22 and `(follow-up)` 18 unchanged. MA-xx, N-xx, FR-xx, NFR-xx and flow numbers unchanged apart from two MA-01 mentions and one "See front desk" copy mention that sat inside restated fallbacks now removed as duplicates (the same text remains in Interaction Primitives and Flow 2).
