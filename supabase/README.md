# Farmers Marketplace development backend

The [Expo prototype](../mobile/README.md) uses Supabase for accounts, farms, listings and photos when configured. The [Agri Data atlas](../docs/AGRI_DATA_PLAN.md) reads published statistics separately. See [architecture](../docs/ARCHITECTURE.md) for the existing access rules and the editorial approval work needed before a public directory.

| Path | What it is |
| --- | --- |
| `migrations/20261221120000_initial_schema.sql` | Tables, PostGIS search function `search_listings`, `farm_contact` (exact address after an accepted request) and Row Level Security. |
| `migrations/20261221130000_harden_function_access.sql` | Moves access helpers to a private schema, locks trigger functions and tunes policies, from the Supabase advisors. |
| `migrations/20261221140000_farm_invites.sql` | Owners invite members by email; `accept_farm_invite` adds them. |
| `migrations/20261221140100_realtime_and_notifications.sql` | Realtime for requests and messages, a `notifications` inbox filled by triggers, daily stale-listing reminders (pg_cron). |
| `migrations/20261221140200_profile_photos_and_account_deletion.sql` | `avatars` bucket, listing photo replacement, `delete_my_account`. |
| `migrations/20261221120100_listing_photo_storage.sql` | Public `listing-photos` bucket; only farm members upload to `<farm_id>/…`. |
| `migrations/20261230100000_security_fixes.sql` | Farm members join only by invite; the server dates listings and messages; photos stay in their listing's folder; a moved farm is reviewed again. |
| `migrations/20261230110000_delete_photos_with_account.sql` | Which farms go with a deleted account; the `delete-account` function removes their photos first. |
| `seed.sql` | The 35 fictional producers from `mobile/src/data/farmers.ts` and their listings. Regenerate with `node supabase/scripts/build-seed.mjs` from the repository root after changing fixtures. |
| `tests/` | `stub-supabase.sql` stands in for the parts Supabase provides; `rls-checks.sql` checks search, privacy and request rules; `security-checks.sql` attacks them as the wrong person. |

## Development project

The previous handoff reports that `mestni-pazar` in Ireland has the six migrations above and the development seed. Confirm the linked project and migration history before any database changes. Use `npx supabase db push --dry-run` from the repository root to preview pending migrations. Keep the fixture seed confined to development.

For the mobile client, set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `mobile/.env.local` following [the example](../mobile/.env.example). Keep database passwords and privileged keys out of Git and client code.

## Check the rules

In the Supabase SQL editor, run `tests/rls-checks.sql` after the seed. It rolls everything back and ends with "all checks passed". Run
`tests/security-checks.sql` only on a throwaway or local database: its status check needs a database superuser.

## Check without Supabase

With Docker running, from the repository root:

```sh
npm run check:db
```

It builds a throwaway database, applies every migration in order, loads the seed, runs both check files, compares
`mobile/src/lib/database.types.ts` with the schema and removes the database, whether the checks pass or fail. It needs
`npm ci` in the root. `npm run types:db` does the same and rewrites the types; run it after a new migration. New migrations are picked up by themselves. GitHub runs the same
command on every pull request. `tests/stub-supabase.sql` stands in for Supabase's own parts (accounts, file storage,
scheduled jobs, realtime); extend it when a migration starts using another one. Sending email, uploading files and
running the scheduled jobs are not covered.

## Settlements

`public.settlements` (migration `20261229120000_settlements.sql`) lists 5,934 settlements of Bulgaria from
[GeoNames](https://www.geonames.org) (`export/dump/BG.zip` and `export/dump/alternatenames/BG.zip`), licensed
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the farm form shows the credit. Rebuild with
`python -I -X utf8 supabase/scripts/build_settlements.py <BG.txt> <alternatenames BG.txt>`. Province comes from the
point's position in `mobile/src/data/bulgaria-provinces.json`. Known limits of the source: some names keep GeoNames'
capitalisation ("Ново Село" instead of "Ново село"), a few have spelling slips, and it lists more places than the
official ЕКАТТЕ register (about 5,250). Cross-checking names against ЕКАТТЕ is a follow-up.

`public.districts` (migration `20261229120100_city_districts.sql`) holds the official districts of Sofia (24, from
GeoNames, CC BY 4.0), Plovdiv (6) and Varna (5) (label points of the OpenStreetMap district boundaries,
© OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/)). Other province capitals have no
official districts, so farms there sit at the city centre.
