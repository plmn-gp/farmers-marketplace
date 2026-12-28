# 10: Check a farm's address automatically

**What to build:** When a farm is created or its address changes, the team sees whether Google finds that address before deciding on Farm Approval. The result only informs the person approving. Spec story 47.

**Blocked by:** 02 (Put Requests, chat and Farm Approval on the hosted database) and 09 (Set up Google Cloud for the address check)

**Status:** ready-for-agent

- [ ] A new farm shows found, not found or unclear in the team's review list without anyone starting the check.
- [ ] A changed address clears the old result and is checked again.
- [ ] If Google is unavailable, the farm can still be created and approved, and the team can retry.
- [ ] The result never approves or rejects a farm by itself, and only the server can set it.
- [ ] The team's screen says that this proves the address exists, not that the seller is there.
- [ ] Tried with a real village address, a real city address and an invented one.

## Comments

- 29 December 2026: code written on the branch, not deployed: Edge Function `supabase/functions/check-address` (reads the key from the server secret `GOOGLE_ADDRESS_KEY`, checks the caller can read the farm's private details, calls Address Validation with region BG, stores found / not_found / unclear with the service role), the verdict mapping in `verdict.ts` (unit tested), the app calling it after the address is saved, a team retry button and the explanation on the team's screen. Migration `20261229120200_address_check_reset.sql` clears the result on any address change. Waits for ticket 09 (Dimitar's key) and his OK to deploy; then try a village, a city and an invented address, and tune the mapping if Bulgarian villages come back as unclear.
