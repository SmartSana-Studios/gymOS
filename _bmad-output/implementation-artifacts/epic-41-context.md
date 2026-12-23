# Epic 41 context: Product Analytics (PostHog)

- Source: `_bmad-output/planning-artifacts/epics.md`, "Epic 41" (stories, FR-280..283, NFR-038). Extends Story 9.5 (`docs/decisions.md`, 2026-08-20 PostHog entry).
- Existing: `packages/types/src/analytics.ts` (closed payloads), `apps/dashboard/lib/analytics.ts`, `apps/dashboard/instrumentation-client.ts`, `apps/mobile/src/lib/analytics.ts`, `apps/mobile/src/app/_layout.tsx`.
- NFR-038: no name, phone, email, photo, measurement, note text or record id in any event. Closed, named payloads. No session recording, no autocapture.
- Privacy text: `apps/dashboard/lib/legal/privacy-policy.ts` (en, fr), `docs/privacy-policy.md`, `docs/play-store-data-safety.md`.
- The owner gives the PostHog project key, region and personal API key only at the end; everything must work (as a no-op) without them.
- Order: 41.1 switch on safely, 41.2 journey events, 41.3 pseudonymous person id, 41.4 saved views (written steps).
