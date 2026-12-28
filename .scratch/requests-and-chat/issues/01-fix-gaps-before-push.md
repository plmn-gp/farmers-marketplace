# 01: Fix the gaps found before the first push

**What to build:** Sellers see who sent a Request, and the server refuses what the app already hides. All five gaps were found by reading the code on 28 December 2026; confirm each before fixing it. Spec stories 30, 36, 55 and 59.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The seller sees the buyer's name in the list and on the Request, not the fallback "Купувач" (the app asks profiles for a column that does not exist).
- [x] When either side has blocked the other, the seller cannot send an address or phone by button either.
- [x] Nobody can write in the chat of a declined, cancelled, completed or expired Request; both sides can still read it.
- [x] A Request without products cannot be created, even by a client that skips the app.
- [x] A buyer cannot obtain the seller's personal name from the server. The seller still sees the buyer's name.
- [x] Each rule has a passing database access check, and the existing checks still pass.

## Comments

- 28 December 2026: the thread that builds this branch is checking and fixing these before the push. Check the branch before starting.
- 28 December 2026: all five confirmed and fixed (profiles `display_name`; `blocked_between` check in `share_farm_contact`; restrictive policy for messages only on open Requests; `guard_request` refuses inserts outside `send_request`; profiles readable only by the person, farms they received Requests from, and the team, not by visitors). New checks are in `supabase/tests/rls-checks.sql`; they have not run yet, so the last criterion stays open until a test database run passes.
- 28 December 2026: the checks passed at 53c7cdc on a throwaway PostGIS 16 database with stand-ins for Supabase auth and storage and the hosted default table grants. For ticket 02: `20261228120000` (the new `expired` value) must be committed on its own first; the other two migrations and the checks then pass together in one rolled-back transaction.
