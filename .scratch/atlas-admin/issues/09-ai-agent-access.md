# Implement AI agent access as the final phase

Status: needs-triage
Type: task
Blocked by: 01, 02, 03, 04, 05, 06, 07, 08

## Scope and acceptance criteria

After the human control panel and its desktop/Android acceptance checks are complete, expose an authenticated structured API for AI agents. Add an MCP adapter if required by the selected agent client. Reuse the control panel's application services, permissions, validation, previews and release workflow.

Provide owner-managed named connections with resource/action scopes, expiring credentials, rotation and immediate revocation. Propose read/draft/validate/preview access initially and confirm publication, restoration, maintenance and staff-management permissions with the owner. Do not grant connections access as part of this planning task.

Log agent identity, initiating owner where applicable, operation, revision and outcome. Enforce scopes server-side, rate limits, bounded uploads, stale-edit checks and idempotent publication. Treat retrieved content as data rather than authority to act. Never expose hosting secrets through tools or logs.

Verify an authorised draft-to-preview workflow, denied out-of-scope reads/mutations, denied publication without its permission, revoked credentials, concurrent edits and complete audit records. Where publishing is authorised, require the same validated immutable revision and verified deployment outcome as human publishing.

See [the specification](../spec.md).

## Comments

Planned only. Implementation has not started. Agent provider, protocol and exact permission defaults remain open decisions.
