# 04: Let a seller edit the farm's address and phone

**What to build:** A seller can see and change the farm's saved Exact Address and phone. An approved farm that changes them returns to the team's review list and stays visible meanwhile. Spec stories 46, 52 and 53. The app already tells sellers to correct these details, but has no screen for it.

**Blocked by:** 02 (Put Requests, chat and Farm Approval on the hosted database)

**Status:** ready-for-agent

- [ ] A farm member can open, change and save the Exact Address and phone, with the same form checks as when creating a farm.
- [ ] The form says why the details are needed and that buyers do not see them.
- [ ] If saving the private details failed while creating a farm, the seller can add them here.
- [ ] A farm without an address and phone cannot be approved.
- [ ] After a change, the seller sees that the farm is being checked again but is still visible, and the team sees it in the review list.
- [ ] The old "show phone" setting is gone from the app and no longer affects anything.
- [ ] Database access checks cover the review after a change and the refused approval.
