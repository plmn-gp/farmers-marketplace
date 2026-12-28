# 04: Let a seller edit the farm's address and phone

**What to build:** A seller can see and change the farm's saved Exact Address and phone. An approved farm that changes them returns to the team's review list and stays visible meanwhile. Spec stories 46, 52 and 53. The app already tells sellers to correct these details, but has no screen for it.

**Blocked by:** 02 (Put Requests, chat and Farm Approval on the hosted database)

**Status:** resolved

- [x] A farm member can open, change and save the Exact Address and phone, with the same form checks as when creating a farm.
- [x] The form says why the details are needed and that buyers do not see them.
- [x] If saving the private details failed while creating a farm, the seller can add them here.
- [x] A farm without an address and phone cannot be approved.
- [x] After a change, the seller sees that the farm is being checked again but is still visible, and the team sees it in the review list.
- [x] The old "show phone" setting is gone from the app and no longer affects anything.
- [x] Database access checks cover the review after a change and the refused approval.

## Comments

- 28 December 2026: built in the branch with migration `20261228130000_farm_details_and_hiding.sql`. Criteria are met in code and covered by checks in `supabase/tests/rls-checks.sql`, but the database part is not on the hosted project yet: it waits for Dimitar's OK to push, then a rolled-back rehearsal. Tick the boxes after that run passes.
- 29 December 2026: Dimitar said "ок"; 20261228130000 passed a rolled-back rehearsal with all checks on the hosted database, was pushed, and rls-checks.sql passed again. Signed-in testing in the app still waits for real accounts (ticket 11).
