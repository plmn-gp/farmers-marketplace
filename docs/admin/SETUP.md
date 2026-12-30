# Agri Data admin setup

## Dedicated project

Create a separate Supabase project for the atlas. Do not apply `admin-supabase/migrations/001_admin_foundation.sql` to the marketplace project. Apply that migration in the new project's SQL editor. Keep public sign-up disabled and use Supabase's supported invitation/account provisioning flow for staff. Configure Auth rate limits and recovery email delivery before production use.

Set these server environment variables in `.env.local` and in the website hosting project. Use the dedicated project's URL and publishable key. The website does not need a service-role key.

```dotenv
ATLAS_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
ATLAS_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Provision the first user in Supabase Auth. Once that person has accepted the invitation and set a password, run the following in the dedicated project's SQL editor, substituting the user's actual UUID.

```sql
insert into public.atlas_staff(user_id,role)
values ('REPLACE_WITH_AUTH_USER_UUID', 'owner');
```

Restart the website and open `/admin/login`. A valid Supabase account without an active `atlas_staff` record cannot enter. Marking staff inactive revokes administrative access on subsequent server requests. Step 07 adds staff administration and full session-revocation workflows.

## Verify real persistence and access

Use a dedicated editor/owner test account. The following script creates a labelled vegetables draft and its audit entry. It intentionally retains this evidence in the database. It signs in through a new client to verify persistence, checks anonymous reads are denied/empty, and verifies that staff cannot alter membership or write release status. No public dataset is changed.

Set `ATLAS_TEST_EMAIL` and `ATLAS_TEST_PASSWORD` in the process environment, then run:

```sh
node --env-file=.env.local scripts/verify-admin.mjs
```

Do not commit passwords or test credentials. Re-run after restarting the web process if desired; drafts live in the database, not that process. Test signed-out direct access to every `/admin` section and verify owner-only sections reject an editor session. An inactive account must fail its next protected request. Live RLS verification requires the configured project; unit tests do not substitute for it.

## Release identification and publishing boundary

`GET /api/release` returns the deployment's `ATLAS_RELEASE_ID`, optional Vercel commit and deployment hostname. Missing values are null, never a fabricated successful release. Do not set `ATLAS_RELEASE_ID` only at runtime after a release is built. The publishing worker must bind it to the exact release manifest during deployment and verify the endpoint on the target deployment.

The publishing worker and repository/deployment credentials belong to step 05. No deploy hook or repository write is triggered by this implementation. The dashboard explicitly reports that publication is not yet connected. Unit tests cover lossless export and retaining the previous release on deployment failure/mismatch. An actual failed-deployment drill and matching live endpoint check remain required before ticket 01 can be resolved.

## Current UI scope

The dashboard, read-only dataset/source catalogues, login/logout, role-based navigation and audit list are implemented. Dataset search filters the bundled catalogue. Content and themes now have private draft editors. Media, staff management, settings and AI agent sections describe their later implementation stage. Counts show bundled datasets and database draft revisions, not traffic analytics.

## Content drafts and previews

After the foundation migration, apply `admin-supabase/migrations/20261230135603_atlas_content_drafts.sql`. Content saves use the existing immutable revision table and audit trigger. A database trigger serialises writes to the site-content document, checks the submitted parent revision and rejects concurrent stale edits. It assigns increasing timestamps under the lock so the newest revision remains deterministic.

Editors can save homepage labels, introductory text, a supported featured crop, SEO fields and theme titles/descriptions/order/visibility. Each save requires a reason. The preview link opens `/admin-preview/<revision>` using the actual public homepage and layout, with active staff checks, no indexing and no shared caching. Hiding a theme changes only navigation in that preview; existing theme routes remain intact. Viewer accounts cannot submit edits. Unsaved changes warn before leaving the document or logging out.

The public website reads only `src/agri-data/data/site-content.json`, seeded with the previous wording and theme order. Saving a database draft cannot change it. Exporting and publishing an approved content revision remains part of ticket 05. No media or operational-settings editing is supplied in this iteration.

All admin routes are private and excluded from indexing. The unconfigured login/setup screen is intentionally public. There is no demo login or default password.

## Browser checks

Run `npx playwright install chromium --only-shell` once, then `npm run build` and `npm run test:admin:browser`. This starts an isolated fake identity provider on port 8791 and the production Next.js build on port 3107. No production account or database is used. It checks failed login, signed-out redirects, role denial, inactive membership, the catalogue, mobile navigation, logout and public access. Screenshots are written under `.scratch/atlas-admin/evidence/`.

The provider is mocked only in this test process, including draft persistence and conflict responses. Browser checks additionally exercise draft save/preview, unchanged public content and a stale-edit response. Passing these checks does not prove the actual Postgres trigger, live Supabase row-level policies or deployment integration. Run the separate persistence verification against the dedicated project before marking the foundation complete.
