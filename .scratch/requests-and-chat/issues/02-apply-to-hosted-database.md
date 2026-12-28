# 02: Put Requests, chat and Farm Approval on the hosted database

**What to build:** The app works against the real backend: a buyer can send a Request and a seller can answer it, a new farm waits for Farm Approval, and Dimitar and Plamen can approve it.

**Blocked by:** 01 (Fix the gaps found before the first push), and Dimitar's explicit yes to the push

**Status:** ready-for-human

- [ ] Dimitar has said yes to this push in his own words or on a decision card. Approval of these tickets is not that yes.
- [ ] The migrations and database access checks pass together in a rehearsal that is rolled back.
- [ ] The migrations are applied and the access checks pass on the hosted database, leaving no test data behind.
- [ ] The existing example farms are still visible to guests.
- [ ] Dimitar and Plamen are team members and see the farms waiting for approval. Other accounts do not.
- [ ] One Request is sent, answered and discussed live between two test accounts in the browser.

Only the push needs a person's decision. An agent does the rest.
