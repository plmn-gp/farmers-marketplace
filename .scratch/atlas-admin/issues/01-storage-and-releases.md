# Confirm storage and release integration

Status: needs-info
Type: task
Blocked by: none

## Scope and acceptance criteria

Record an architecture decision for authentication, draft/source persistence and release integration. Prove with one vegetables dataset that private drafts survive restarts, exports preserve the current schema, failed deployment retains the live release, and the live release can be identified. Confirm build-time publication and provider access with the owner.

See [the specification](../spec.md).

## Comments

Implemented the dedicated-project migration, immutable revision/source storage policies, server authentication, dataset export, release identity endpoint and deployment outcome checks. The owner selected dedicated Supabase. Architecture and setup are in docs/adr/001-atlas-admin.md and docs/admin/SETUP.md.

Verification passed 29 unit tests, lint, typecheck and the production build. Live database persistence/RLS and deployment drills remain pending the dedicated project connection and hosting integration. Unit and mocked browser tests do not establish those live results. Keep this ticket open until those criteria are verified.
