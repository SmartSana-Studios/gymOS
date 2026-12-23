---
title: 'Views that answer the questions'
type: 'chore'
created: '2026-12-23'
status: 'done'
route: 'direct'
baseline_commit: '03aa3a7c'
context: ['{project-root}/_bmad-output/implementation-artifacts/epic-41-context.md']
---

## Intent

Written steps for the PostHog saved views (FR-283): weekly app opens by gym, use of each feature, renewal from started to completed, SmartSana filtered out, and a note of what each view cannot tell. The views are built by the owner in PostHog once the key is in place (no vendor access from here).

## Result

`docs/analytics-views.md`.

## Review Triage Log
One reviewer checked the note against the sending code: desk check-ins send no event, events without a gym id pass the SmartSana filter, offline events are dated at sync, and member totals come from each gym's page. All patched.
