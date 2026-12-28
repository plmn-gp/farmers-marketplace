# 02: Put Requests, chat and Farm Approval on the hosted database

**What to build:** The app works against the real backend: a buyer can send a Request and a seller can answer it, a new farm waits for Farm Approval, and Dimitar and Plamen can approve it.

**Blocked by:** 01 (Fix the gaps found before the first push), and Dimitar's explicit yes to the push

**Status:** ready-for-human (only the last two criteria remain)

- [x] Dimitar has said yes to this push in his own words or on a decision card. Approval of these tickets is not that yes.
- [x] The migrations and database access checks pass together in a rehearsal that is rolled back.
- [x] The migrations are applied and the access checks pass on the hosted database, leaving no test data behind.
- [x] The existing example farms are still visible to guests.
- [ ] Dimitar and Plamen are team members and see the farms waiting for approval. Other accounts do not.
- [ ] One Request is sent, answered and discussed live between two test accounts in the browser.

Only the push needs a person's decision. An agent does the rest.

## Comments

- 28 December 2026: Dimitar's yes: "така започни със задачите като приключиш една продължаваш към следващата" (reply to the three-step push plan). 20261228120000 applied alone (the new enum value cannot be used in the transaction that adds it) and marked applied; 120100 and 120200 plus all of rls-checks.sql passed in a rolled-back rehearsal on the hosted database, then were pushed; rls-checks.sql passed again afterwards ("all checks passed"), leaving 0 users and 0 requests. Guests still see 35 farms and 78 listings; guests get permission denied on profiles. Advisors: only the expected warnings for signed-in RPCs that check the caller themselves (block_request_party, share_farm_contact, farm_contact, accept_farm_invite, delete_my_account) and three multiple-permissive-policy performance notes.
- Still open: the hosted project has no accounts yet. Dimitar and Plamen sign up in the app, then `insert into public.team_members (user_id) select id from auth.users where email in (...)`; a two-account browser test of a Request follows (creating accounts needs Dimitar).
