# 05: Let the team hide any farm at once

**What to build:** A team member finds any approved farm in the app and hides it immediately. It can be shown again later. Spec stories 50 and 51. Today the app can hide a farm only while it is under review.

**Blocked by:** 02 (Put Requests, chat and Farm Approval on the hosted database)

**Status:** ready-for-agent

- [ ] A team member can find an approved farm by name and hide it, after a confirmation.
- [ ] The farm and its products disappear from the map, search, catalogue and photos for guests and buyers, and new Requests to it are refused.
- [ ] The farm's own members still see it and are told that it is hidden.
- [ ] The team can make the farm visible again.
- [ ] Other accounts neither see the control nor can use it through the server; a database access check proves it.

## Comments

- 28 December 2026: built in the branch with migration `20261228130000_farm_details_and_hiding.sql`. Criteria are met in code and covered by checks in `supabase/tests/rls-checks.sql`, but the database part is not on the hosted project yet: it waits for Dimitar's OK to push, then a rolled-back rehearsal. Tick the boxes after that run passes. Photos: rows in `listing_photos` disappear with the listing, but files stay reachable by direct link because the bucket is public; nobody can find the link without the row.
