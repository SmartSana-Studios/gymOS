---
title: 'Receptionist: renew from the Members page and resend invitations'
type: 'feature'
created: '2026-12-28'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A receptionist cannot find where to renew an expired member (the Abonnements menu is hidden from them, and Paiements does not renew), and cannot resend a member's app invitation.

**Approach:** Add a "Renouveler" button to Members rows that are expired, in grace period or expiring soon, opening the existing RenewalModal with the Subscriptions page's back-date behaviour; show the existing Invite menu item to receptionists. The Abonnements menu stays hidden from receptionists.

</frozen-after-approval>

## Implementation Notes

- Files: `apps/dashboard/app/(dashboard)/members/components/MembersPageClient.tsx` (+ `page.tsx` if `mobileMoneyEnabled` is not already passed for this use), tests beside it.
- Renew roles: receptionist, manager, supervisor, owner, support (matches `confirm_renewal` and the Subscriptions page). Never for deactivated members.
- Invite is a UI gate only: `sendMemberInvite` has no role check of its own, and receptionists already reach it through the auto-invite on member creation. No migration.
- Both goals were requested together, so they share this spec.

## Review Triage Log

- low, rejected (record only): the Overview table (expiring soon) and the check-in dialog already offered Renew. Neither lists expired members from a search, so the change stands.
- low, patched: FR-064 said invite is Manager+. Recorded in docs/decisions.md; epics.md deferred.
- medium, deferred: `sendMemberInvite` has no role check or throttle (older than this change).
- medium, deferred: ticking back-date on a long-lapsed member fails without a clear reason (older, in RenewalModal).
- low, rejected: no success toast after renewal; same as the Subscriptions page.
- low, rejected: focus is not returned to the row after the dialog closes.
- low, patched: list not reloaded when the dialog is closed during a Mobile Money request.
- low, patched: invite test did not click; three renders shared one test.
- low, rejected: no test for the mobile money prop, the row click or coach invite; covered by the existing container guard and role list.
- low, patched: sprint-status entry and spec status.
- low, patched: comment on `mobileMoneyEnabled` in page.tsx was out of date.

2026-12-28, owner asked to fix the two deferred findings before release: role check added to `sendMemberInvite`, and `RenewalModal` no longer offers a back-date that would be refused.
2026-12-28, owner asked for a resend limit: 3 per member per hour (migration 0207). This spec now includes a migration.
