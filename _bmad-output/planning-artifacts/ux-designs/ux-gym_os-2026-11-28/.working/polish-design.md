# DESIGN.md polish log (2026-11-28)

Scope: DESIGN.md body only (line 833 onward). Frontmatter (lines 1 to 832) is byte-identical to the pre-edit copy (diff clean). Structure pass first, then prose pass.

Word counts (word_metrics.py, whole file): 15743 before, 15858 after. The tool counts table pipes and list markers as words. Counting only tokens with a letter or digit in the body: 12486 before, 12431 after (-55). Net content is down; the markup added by new tables and lists inflates the raw figure.

## Structure edits (26)

Merged duplicate statements, leaving a cross-reference by section name:
- Typography "How tokens resolve" now points at Colors rule 3 instead of restating it (the heading is kept: EXPERIENCE cites it).
- Typography Casing: the intro sentence points to Casing instead of repeating the uppercase rule.
- Typography Font scale: segmented-control stacking points to Segmented control.
- Arabic "16 to 17 if Tajawal reads small" fix stated once (Arabic size floor), removed from Bundle cost.
- Layout & Spacing hit-area rule now lives only in Components, Every interactive component (the "grows to the platform minimum" clause moved there).
- Layout loading/error sentence points to Skeleton and Error face; the "pulse not shimmer, cheaper on mid-range Android" rationale moved into Skeleton.
- Shapes: the two pill lists merged into one; the "pill only where listed" rule points at that list.
- Components, No gesture-only action: sheet Close and grabber rule points to Bottom sheet.
- Colors, tab-bar rule bullet condensed (treatments live in Components, Tab bar); Components tab-bar contrast-figures bullet replaced by a pointer to the Computed contrast table (every figure is in that table).
- Colors note on the bell badge: duplicate ratios replaced by a pointer to Computed contrast (still in the table and in Bell badge).
- Colors Neutrals and Rules: two statements of the `text-tertiary` rule merged into the Neutrals sentence (union of the two use lists).
- Hard-coded colours table: two "share image" rows merged into one.
- Notification icon: the unread-dot and title-weight rule points to Row anatomies (Notification).

Reshaped lossless (prose to table or list):
- Brand & Style token short forms: paragraph to a two-column table.
- Colors gym accent step 7: split into platform-accent and gym-accent bullets plus the assumption.
- FR-253: paragraph to a screen-kind table.
- Arabic: paragraph to labelled bullets.
- Icons mirroring: paragraph to three bullets.
- Sheet log entry, Leaderboard first-open notice, Scanner viewfinder, Gate and launch: paragraphs to labelled bullets.
- Button set: paragraph to a variant table plus states list.
- Calendar day cell states: inline list to a table.
- Motion: durations to a table, rest to labelled bullets.
- Timeline: lead-in lines added above the two tables.

## Prose edits (8)

- Terminology: "Accent roles" renamed "Accent tokens" and "three jobs" to "three roles" (the three uses were called roles everywhere else; EXPERIENCE does not cite the old lead-in).
- Terminology: Layout "minimum touch target" to "minimum hit area" (same concept as the Hit area rule).
- Ambiguity: "text-primary and text-primary glyphs" to "`text-primary` text and glyphs".
- Ambiguity: gym accent step 4 "never lighter-than or darker-than ... in the wrong direction" to "never moves toward the background relative to `accent-fill`" (same meaning).
- Hierarchy: Typography Rules last bullet given a bold label ("Strings") like its siblings.
- Filler and run-ons removed while converting paragraphs to lists (no meaning change).
- Typography "How tokens resolve" shortened (see above).
- Section cross-references made explicit ("see Casing", "see Skeleton").

## Verification

- Frontmatter diff against the pre-edit copy: identical.
- `{token}` references: 94 distinct, all resolve against the frontmatter (colour refs resolve through the -dark/-light pair); only the placeholders `{colors.X}` and `{typography.X}` are non-tokens, as before.
- Counts of MA-xx, N-xx, FR-xx, NFR-xx, `[ASSUMPTION`, `[NOTE FOR UX]`, "needs a logic change": all unchanged.
- Numeric diff: only duplicated citations dropped (bell badge 17.75 and 15.19 once, tab-bar figures repeated in Components, one "16 to 17").

## Declined (could change meaning)

- Arabic line heights: prose says caption 20, frontmatter `caption-ar` is 22. Token wins; prose not edited, owner to reconcile.
- Notification row "(no heavier weight)" is ambiguous (heavier than what); left verbatim.
- Typography Rules cites FR-253 for "every string goes through i18n", but FR-253 is the type-scale requirement elsewhere in the file; ID not touched.
- Hard-coded colours table: two rows map IconChip/notification primary tint to different targets (`surface-raised` versus status or neutral tints); left as is.
- Occupancy meter text exists in both Colors and Components; the two carry different details, so not merged.
- Bold lead-ins in Components not promoted to `###` headings: would change every anchor and EXPERIENCE's by-name references.
- Final open-items [NOTE FOR UX] roll-up kept: it is an index that exists nowhere else.
