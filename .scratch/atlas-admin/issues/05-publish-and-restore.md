# Publish, audit and restore releases

Status: needs-triage
Type: task
Blocked by: 04, 06, 07

## Scope and acceptance criteria

Publish only the validated previewed revision with server-side permissions. Export an atomic release, track build/deploy status and verify the live identifier. Handle duplicate requests and retries. Failed publication preserves live data. Restore a prior verified release with audit history. Test the full workflow on desktop and Android, including denied unauthorised actions.

See [the specification](../spec.md).

## Comments

Publish explicitly selected content, theme, media-reference, settings and dataset revisions. A release must not include unrelated unfinished drafts. Verify content restoration as well as statistical data restoration.

Planned only. Implementation has not started.
