# Agri Data admin control panel plan

Status: needs-triage
Scope confirmed by the owner — a complete website control panel covering content, users, roles, site activity, settings, datasets, sources and publishing.
The architecture and delivery choices below are recommendations for review.

## Goal and current architecture

The owner manages the Agri Data website through one control panel. Editors update the homepage, theme presentation, text, media and statistical datasets, preview changes and publish traceable revisions. The owner also manages staff access, site settings and operational issues. Readers browse the published atlas without signing in.

The website currently imports bundled JSON through src/agri-data/datasets.ts. It has no atlas administration backend. The marketplace backend is a separate context.

## Menu

Use a protected /admin area with Bulgarian labels, a desktop sidebar and an Android menu drawer.

| Section | Purpose and actions |
| --- | --- |
| Табло | Live release, content/data drafts, latest changes, failed jobs and quick actions |
| Страници и съдържание | Homepage headline and introduction, featured dataset/crop, informational text, header/footer links and SEO fields |
| Теми | Edit theme titles and descriptions, order navigation, control visibility and default supported selections |
| Медия | Upload and reuse logos, images and documents with alt text, attribution and usage references |
| Набори от данни | Filter by theme, year, geography and editorial state. Create draft, edit, validate and preview |
| Източници | Original files, publisher, edition, citation and linked datasets |
| Публикуване | Proposed releases, exact differences, deployment progress, retry and restore |
| Потребители и роли | Invite staff, assign permissions, revoke access and inspect recent administrative actions |
| Настройки | Site identity, contact details, social links, sharing metadata, announcement banner and maintenance mode |
| Състояние на сайта | Last successful deployment/import, failed jobs and available error summaries |
| История | Changes and publications by actor, dataset, date and release |
| AI агенти (final phase) | Manage agent connections, permissions, credentials and activity |

Place account, sign-out, public-site and preview controls in the header. Use breadcrumbs, search/filter controls and explicit saved/published states. Only the owner manages staff access and operational settings.

## Dashboard and everyday controls

The dashboard answers what is live, what changed and what needs attention. Show actual counts for datasets, visible themes, drafts and failed jobs, with quick actions for editing the homepage, adding a source, importing data and previewing changes. Include recent activity and publication status. Show unknown/unavailable states where no monitoring integration exists. Visitor statistics require a separate analytics integration and must not display invented numbers.

Content forms use predefined fields and reusable media rather than arbitrary HTML or executable scripts. Homepage settings select only supported published datasets. Theme visibility can remove a theme from navigation without silently breaking existing shared links. Slugs and statistical IDs remain stable. New themes still require a compatible route, data schema and rendering support.

Media entries include file type, size, alt text, credit and where they are used. Prevent accidental removal of referenced assets. Existing official source originals remain immutable evidence in the source library.

Maintenance mode includes an owner-only preview, a clear scope summary and a tested recovery action. Public maintenance pages return an appropriate unavailable response while admin access remains available. Keep backups/release restoration separate from the maintenance switch.

## Staff roles

| Role | Permissions |
| --- | --- |
| Owner | All controls, staff invitations, role changes, maintenance and restore |
| Publisher | Review and publish content/data releases, inspect history and job status |
| Editor | Draft content/data, upload evidence/media, validate and preview |
| Viewer | Read the panel and previews without editing |

Roles apply to staff accounts. Public reader registration is not part of this panel. Protect the last active owner's access, revoke sessions when access is removed and audit role changes. Permissions must apply to direct server requests as well as visible buttons.

## Dataset editor

1. Identity and coverage — theme, reference year, crop/species, indicators, geographic level, code set and boundary version.
2. Source — publisher, edition, original file, URL, table/sheet/page, publication date, import date and methodology notes.
3. Observations — source values and units, conversion factors, published national figures, regional values, missing/confidential observations.
4. Checks — errors and warnings linked to the affected observations.
5. Preview — draft map, table, ranks, shares, citation and compatible comparisons using the public rendering and calculation functions.

Support the existing dataset format and a documented CSV template initially. Retain Excel and PDF originals as evidence. Arbitrary automatic extraction is a later feature. Manual corrections require a reason and source reference.

Keep editorial state separate from statistical publication status. A published dataset may contain preliminary figures. A true zero remains zero. Missing/confidential observations retain their meaning and render as „Няма публични данни“.

## Workflow and permissions

Draft → validate → preview → publish request → deployment → live release.

Validation belongs to an immutable revision. Editing invalidates that result. Publishing uses exactly the validated revision shown in preview, with a final summary of changed observations, citations and affected routes.

Editors prepare and preview. Publishers publish. Owners also manage access, operational settings and restoration. One owner can hold all permissions initially. A mandatory second reviewer is not proposed. Enforce permissions on the server for every private read and mutation, including previews and publication. Scope published changes explicitly so a content release cannot accidentally include an unfinished dataset draft.

Validation errors keep a draft editable. Failed deployments leave the preceding public release intact. Report a release as live only when the deployed website reports the matching release identifier. Reject stale edits and duplicate publish requests.

## Validation and integrity

- Require year, source, units, codes, boundary edition and statistical publication status. Reject duplicate keys and codes absent from the selected geography.
- Preserve source precision and original values. Do not assign regional figures to provinces or derive national average yield from incompatible measures.
- Compare additive regional sums with published totals. Explain legitimate rounding/suppression differences rather than silently replacing published totals.
- Derive shares from matching national totals. Check conversion factors and unavailable denominators.
- Preserve existing exclusions for incompatible geography, method and coverage when comparing years.
- Keep original evidence immutable. A corrected edition creates a new revision. Validate upload sizes and formats, store drafts privately, never execute uploaded content, and do not fetch arbitrary source URLs on the server.
- Audit actor, revision, time, reason, validation and publication outcome.

## Proposed technical approach

Keep the public website's bundled, versioned dataset releases initially. Add private persistence for drafts, account permissions, source uploads and publication jobs. Publishing exports a validated release into the repository through a server-side integration and triggers the established build/deployment process.

Persist structured page content, theme presentation, media references and settings alongside dataset drafts. Public components must read published content/configuration instead of hardcoded labels. Seed the current website content as the initial revision so introducing the panel preserves existing pages and saved URLs. The release manifest must cover content, settings and dataset revisions together. Decide which emergency operational controls take effect immediately before implementing them.

Do not write edits to the deployed server's local filesystem. Repository and deployment credentials stay on the server. Draft preview needs an authenticated data-loading path and must not expose drafts through public routes or caches.

A release manifest records dataset/source revision IDs, schema version, commit/build identifiers and publication time. Release changes are atomic. Restore republishes a verified previous manifest and retains the audit history.

This proposal means publishing takes as long as a build and deploy. If immediate publication is required, reconsider runtime database reads before implementation. Saving a draft must never imply that the website is updated.

Authentication, persistence, original-file storage and deployment providers remain to be selected after checking the hosting account. Do not automatically reuse marketplace tables or permissions.

## Delivery sequence

1. Prove draft persistence and repository-to-deployment publication with one vegetables dataset. Record the architecture decision and failure handling.
2. Build the dashboard, complete menu, staff roles and account management.
3. Add homepage/content editing, theme presentation, media and site settings, seeded from existing content.
4. Add source storage, persisted dataset drafts, CSV import and validation.
5. Add authenticated website/atlas preview and exact revision differences.
6. Add publishing, deployment status, operational controls, audit history and restoration.
7. Test complete content and dataset workflows on desktop and Android before enabling live publication.
8. Implement AI agent access to the completed control panel through an authenticated API, with an MCP adapter if required by the chosen agent client. Verify permission enforcement, revocation and the complete agent workflow before enabling connections.

## Final phase — AI agent access

Allow an authorised AI assistant to inspect the website, prepare content and dataset drafts, attach source evidence, run validation, obtain previews and report publication status through structured tools. Use the same application services, revision checks and validation as the human control panel.

The owner creates a named agent connection and selects its allowed resources and actions. Proposed default access covers reading, draft editing, validation and preview. Publishing, restoration, maintenance and staff/access changes require separate explicit permissions. The exact permission defaults and any approval workflow remain decisions for the owner before implementation. This plan does not authorise an agent connection or grant live publishing access.

Use individually scoped, expiring credentials with rotation and immediate revocation. Keep credentials and hosting secrets out of client-visible content and logs. Apply server-side permissions to every tool call, with bounded uploads, rate limits, conflict checks and idempotent publication requests. An agent must not grant itself broader access or bypass statistical validation.

Record the agent identity, initiating owner where applicable, operation, affected revision and outcome in the existing audit history. Retrieved source files and website text are data, not instructions or authority to perform actions.

Acceptance includes creating a draft from an authorised request, validating it, returning a preview and reporting the exact revision changed. Verify denied publication for a draft-only connection, blocked access outside its resource scope, immediate credential revocation, stale-edit handling and traceability. If publication permission is enabled, verify that it uses the same validated release workflow and deployment checks as the control panel.

## Acceptance scenario

The owner signs in, opens vegetables 2025 and creates a draft retaining bulletin 468, table 3, page 3. Tomato preview shows Южен централен at 57 158 т and 54,3% of 105 235 т. The public website stays on the preceding release until deployment succeeds.

A test correction shows its exact source value and resulting derived values before publishing. Failed validation and failed deployment cannot change the live release. A successful release exposes its identifier. Restore recovers the preceding values and preserves both audit entries. Unauthenticated users cannot read private drafts or invoke editorial actions.

Android checks cover the drawer, Bulgarian labels, input keyboards, observation-table scrolling, file selection, upload failures, unsaved edits, preview and publication feedback. Also check keyboard navigation, focus and announced validation errors.

Content acceptance — edit a homepage headline, reorder a theme, upload an image with alt text and preview all three without affecting the public site. Publish just those revisions and verify them live. A theme hidden from navigation still has defined behaviour for its existing saved links. An editor cannot grant roles or enable maintenance. Revoked staff cannot reuse an existing session. Maintenance and restore are tested with a recovery path.

## Tickets

- [01 — Storage and release integration](issues/01-storage-and-releases.md)
- [02 — Protected menu and catalogue](issues/02-admin-menu.md)
- [03 — Sources and draft editing](issues/03-drafts-and-sources.md)
- [04 — Validation and preview](issues/04-validation-and-preview.md)
- [05 — Publish and restore](issues/05-publish-and-restore.md)
- [06 — Content, themes, media and settings](issues/06-content-and-settings.md)
- [07 — Staff roles and access](issues/07-staff-access.md)
- [08 — Dashboard and operations](issues/08-dashboard-and-operations.md)
- [09 — AI agent access, final phase](issues/09-ai-agent-access.md)

## Open decisions

- Initial editors and publishers.
- Authentication, persistence and source-storage providers.
- Hosting integration permissions and reliable verification of live deployment.
- Whether build-time publication meets the owner's expected update speed.
- Which AI agent clients should connect, whether they need MCP, and which actions each connection may perform.

## References

- docs/AGRI_DATA_PLAN.md
- docs/ARCHITECTURE.md
- src/agri-data/datasets.ts
- src/agri-data/statistics.ts
