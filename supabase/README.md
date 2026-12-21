# Supabase backend

Database schema, access rules and demo data for the backend described in [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md). The mobile app does not use it yet.

| Path | What it is |
| --- | --- |
| `migrations/20261221120000_initial_schema.sql` | Tables, PostGIS search function `search_listings`, `farm_contact` (exact address after an accepted request) and Row Level Security. |
| `migrations/20261221130000_harden_function_access.sql` | Moves access helpers to a private schema, locks trigger functions and tunes policies, from the Supabase advisors. |
| `migrations/20261221140000_farm_invites.sql` | Owners invite members by email; `accept_farm_invite` adds them. |
| `migrations/20261221140100_realtime_and_notifications.sql` | Realtime for requests and messages, a `notifications` inbox filled by triggers, daily stale-listing reminders (pg_cron). |
| `migrations/20261221140200_profile_photos_and_account_deletion.sql` | `avatars` bucket, listing photo replacement, `delete_my_account`. |
| `migrations/20261221120100_listing_photo_storage.sql` | Public `listing-photos` bucket; only farm members upload to `<farm_id>/…`. |
| `seed.sql` | The 35 fictional producers from `mobile/src/data/farmers.ts` and their listings. Regenerate with `node supabase/scripts/build-seed.mjs` from the repository root after changing fixtures. |
| `tests/` | `stub-supabase.sql` fakes Supabase's `auth` schema and roles; `rls-checks.sql` checks search, privacy and request rules. |

## Apply to a Supabase project

The project is linked with the Supabase CLI (installed at the repository root). After `npx supabase login`, preview with `npx supabase db push --dry-run` and apply with `npx supabase db push`. The hosted project `mestni-pazar` already has the first two migrations and the seed (21 December 2026).

Create the project in the Central EU (Frankfurt) region. In the dashboard SQL editor, run the two migrations in order, then `seed.sql`. Never commit the database password or the `service_role` key; the app only needs the project URL and the public anon key, kept in `mobile/.env.local` (ignored by Git).

## Check the rules

In the Supabase SQL editor, run `tests/rls-checks.sql` after the seed. It rolls everything back and ends with "all checks passed".

## Check without Supabase

With Docker running, from this folder:

```sh
docker run -d --rm --name mp-pg -e POSTGRES_PASSWORD=test postgis/postgis:17-3.5
docker exec mp-pg createdb -U postgres -T template0 mp
for f in tests/stub-supabase.sql migrations/20261221120000_initial_schema.sql seed.sql tests/rls-checks.sql; do
  docker exec -i mp-pg psql -U postgres -d mp -v ON_ERROR_STOP=1 -q < $f || break
done
docker stop mp-pg
```

The storage migration needs Supabase's `storage` schema and is skipped here.
