# Atlas admin foundation

Status: accepted for local implementation; live integration pending.

The owner selected a dedicated Supabase project for Agri Data administration. Use Supabase Auth with the supported SSR library, verified server-side users and an independent `atlas_staff` membership table. Marketplace membership never grants atlas access. Public readers need no account.

Use Postgres for immutable private draft revisions, audit entries and release jobs. Store original evidence in a private `atlas-sources` bucket. All tables and objects enforce row-level security. No service-role key is needed by the website at this stage. Initial staff provisioning happens through the dedicated project's SQL console. Owner management UI belongs to ticket 07.

Keep the public atlas on bundled JSON. A later publishing worker will export explicitly selected validated revisions to a repository release commit, build/deploy it and verify `/api/release` against the requested release ID. Failed or mismatched deployments leave the preceding live release intact. Never label a release live from a successful save or build alone.

The first implementation supplies lossless dataset export, release-state transition tests, schema, persistence verification script, private sign-in, role checks and read-only catalogues. Repository write credentials, deployment integration and live provider verification remain unconfigured. Build-time publication is a proposed integration boundary, not a verified live capability.

No local filesystem persistence is used by production code. No development authentication bypass is provided. Missing project configuration leads to a setup screen. Administrative pages use request-time session checks and private, no-store responses.

Admin segments explicitly opt out of instant-navigation validation using the installed Next.js `instant = false` option. Every protected navigation checks current membership on the server. Public atlas routes keep their existing navigation behaviour.

References: `.scratch/atlas-admin/spec.md`, `docs/admin/SETUP.md`, Supabase SSR guidance at https://supabase.com/docs/guides/auth/server-side/creating-a-client and the installed Next.js authentication/Cache Components documentation.
