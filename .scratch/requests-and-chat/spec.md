# Requests and chat

Status: ready-for-agent
Agreed with: Dimitar, 28 December 2026
Applies to: Farmers Marketplace (mobile app and its backend). Terms follow the Farmers Marketplace glossary.

## Problem Statement

A buyer can find a farm's produce in the app but has no way to ask for it. A seller has no way to hear from buyers without publishing a phone number or a home address, and small producers do not want strangers to know where they live. Buyers, for their part, cannot tell a real farm from a dishonest one.

## Solution

The buyer gathers products in a Basket and sends a Request to each farm. A Request is non-binding until the seller accepts it. The buyer and the farm talk in a chat that belongs to that Request and opens as soon as it is sent. The seller may accept, decline, or make a Proposed Change that only the buyer can accept.

The app never shows a farm's Exact Address or phone to a buyer. The seller sends either one personally, by a button that asks first. New farms appear publicly only after Farm Approval. Payment happens in person, outside the app.

## User Stories

### Basket and sending

1. As a buyer, I want to add products to a Basket, so that I can ask for several things at once.
2. As a buyer, I want to add products from different farms to the same Basket, so that I can shop without thinking about who sells what.
3. As a buyer, I want the Basket grouped by farm, so that I understand I am about to send separate Requests.
4. As a buyer, I want one Request per farm when I send, so that each farm sees only what concerns it.
5. As a buyer, I want to change quantities or remove products before sending, so that I can correct mistakes.
6. As a buyer, I want to be told when my quantity is below the listing's minimum, so that I do not send something the farm will refuse.
7. As a buyer, I want to choose pickup, market or delivery from what the farm offers, so that my Request is realistic.
8. As a buyer, I want to add a preferred time and a note, so that the seller has what they need to answer.
9. As a buyer, I want the price fixed when I send, so that a later change to the listing does not surprise me.
10. As a buyer, I want it stated that a Request does not bind me until it is accepted, so that I feel free to ask.
11. As a guest, I want to be asked to sign in only when I send, so that I can browse freely.
12. As a buyer, I want to confirm my email before sending, so that sellers get fewer fake Requests.

### Answering

13. As a seller, I want a notification for a new Request, so that I can answer in time.
14. As a seller, I want to accept a Request, so that the buyer knows we have an agreement.
15. As a seller, I want to decline a Request, so that the buyer can look elsewhere.
16. As a seller, I want to choose which buyer gets limited produce, so that the app does not decide for me.
17. As a seller, I want to propose a different quantity, price or time, so that I can offer what I really have.
18. As a seller, I want to remove a missing product through a Proposed Change, so that the rest of the Request can go ahead.
19. As a buyer, I want to see the original and proposed terms side by side, so that I know what I am agreeing to.
20. As a buyer, I want to accept a Proposed Change, so that it becomes the agreement.
21. As a buyer, I want declining a Proposed Change to return the Request to waiting on its original terms, so that the conversation can continue.
22. As a buyer, I want to cancel an open Request, so that I am not stuck with it.
23. As either side, I want accepted terms to stay fixed, so that nobody changes them behind my back.
24. As a seller, I want to mark an accepted Request as completed, so that my list shows only what is still ahead.
25. As a seller, I want to withdraw from an accepted Request with a short reason, so that I can be honest when a crop fails.
26. As a buyer, I want to be notified with the reason when a seller withdraws, so that I can ask another farm.

### Time limits

27. As a seller, I want a reminder after 24 hours, so that I do not forget a buyer.
28. As a buyer, I want an unanswered Request to expire after 72 hours, so that I am not left waiting.
29. As a buyer, I want a notification when a Request expires, so that I can ask another farm.
30. As either side, I want the chat of a closed Request to stay readable, so that I can check what was said.

### The "Заявки" tab

31. As a user, I want all my Requests in one tab called "Заявки", so that I know where to look.
32. As a user who both buys and sells, I want "Купувам" and "Продавам" sections, so that the two do not mix.
33. As a seller, I want to see how many Requests are new, so that I can answer those first.
34. As a user, I want each Request to show its products, total and status, so that I can scan the list.
35. As a user, I want the word "Заявка" used everywhere, so that I am not led to think it is a binding order.

### Chat and sharing contact details

36. As a buyer, I want to write to the farm as soon as I send, so that we can settle details before acceptance.
37. As either side, I want messages to arrive live, so that we can talk normally.
38. As either side, I want to agree on a meeting place in free text, so that we can meet anywhere that suits us.
39. As a seller, I want an "Изпрати адреса ми" button, so that I do not retype my address for every buyer.
40. As a seller, I want an "Изпрати телефона ми" button, so that I share my number only with people I choose.
41. As a seller, I want every automatic send button to ask for confirmation and say that sending cannot be undone, so that I never share by accident.
42. As a buyer, I want a sent address to open in Google Maps or Waze, so that I can get there easily.
43. As a seller, I want my address and phone never shown automatically, not even after acceptance, so that I stay in control.
44. As a user, I want a warning before contact details are first shared, so that I know the app is not responsible for what people share in the chat.
45. As a buyer, I want to see "Не плащай предварително" in the chat, so that I am less likely to be cheated.

### Trust and safety

46. As a seller, I want to be told why my address and phone are required and that buyers do not see them, so that I am comfortable giving them.
47. As the team, we want an automatic check that a farm's address exists, so that obvious fakes stand out.
48. As the team, we want to approve each new farm by hand, so that dishonest farms do not become public.
49. As a seller, I want to see that my farm is waiting for approval, so that I know why buyers cannot find it.
50. As a guest, I want unapproved farms and their products hidden everywhere, so that I see only checked ones.
51. As the team, we want to hide a farm at once, so that we can stop harm quickly.
52. As the team, we want an approved farm that changes its address or phone to come back for review, so that nobody passes the check with real details and then swaps them.
53. As a seller, I want my farm to stay visible during that review, so that an honest change does not cost me buyers.
54. As a user, I want to report a farm, listing, chat or person, so that the team can act.
55. As a user, I want to block someone, so that they can no longer send me Requests or messages.
56. As the team, we want to read reports, so that we can follow them up.

### Location privacy

57. As a seller in a village, I want my map point at the settlement centre, so that nobody can find my house from it.
58. As a seller in one of the 27 province capitals, I want to choose my district, so that buyers get a useful location without my address.
59. As a buyer, I want to see the farm's name, settlement and products but not the seller's personal name, so that I can choose while the seller stays private.

## Implementation Decisions

- **One Request, one farm, several products.** Each product line keeps the title, unit and price copied from the listing by the server. The phone never supplies a price.
- **Status rules.** The server enforces them, and the app shows only the matching buttons:

| From | Who acts | To |
|---|---|---|
| Waiting | Seller | Accepted, declined, or Proposed Change |
| Waiting | Buyer | Cancelled |
| Proposed Change | Buyer | Accepted on the new terms, waiting on the original terms, or cancelled |
| Accepted | Seller | Completed |
| Accepted | Buyer | Cancelled |
| Accepted | Seller | Cancelled, with a required short reason the buyer sees |
| Waiting or Proposed Change | Clock, after 72 hours | Expired |

- **A Request is answered whole.** Product lines have no status of their own.
- **A sent Request is not editable.** Terms change only through an accepted Proposed Change.
- **No stock reservation.** Accepting one Request does not affect others for the same produce.
- **Exact Address.** The app gives it to farm members and the team only. See the ADR on never revealing it. A seller's button posts it as an ordinary chat message, and the same applies to the phone. The old "show phone" setting is dropped.
- **Address and phone are required** when creating a farm.
- **Farm Approval** gates public visibility in the database itself, so search, map, listings, photos and new Requests all follow it. A small team role, initially Dimitar and Plamen, approves and hides farms. A changed address or phone puts an approved farm back in the team's review list while it stays visible, and a changed address runs the address check again.
- **Address check.** Google Address Validation is called from the server, where its key stays. The result only informs the person approving. It shows whether an address exists, not whether the seller is there.
- **Map point.** Settlement centre by default, or a district chosen by the seller in the 27 province capitals. This replaces rounding to about 1 km.
- **Reminders and expiry** run on a schedule on the server.
- **Block and report** are enforced on the server as well as hidden in the app.

## Testing Decisions

A good test acts as a buyer, seller, stranger, guest or team member and checks what that person can see or do. It does not inspect how a rule is written.

- **Primary seam: the database access checks.** They already exist, run in one transaction and roll back. Every privacy and permission rule here belongs in them: status moves, fixed prices, hidden farms, the Exact Address, sharing, blocking and expiry.
- **Secondary seam: the app's pure rule functions.** They already have unit tests for the available actions, Basket splitting, totals and form checks. Add the map point rules here.
- **No new seam.** Screens are checked by hand in the browser and on an Android phone, with one buyer account and one seller account.

## Out of Scope

- Phone check by SMS code. It is deferred and must come before a public release. Until then only the email is confirmed.
- Saved meeting places. The place is agreed in free text.
- Payments, fees, stock tracking and ratings.
- Delivery of push notifications to the phone. This work creates the notification records.
- iPhone release.
- Agri Data.

## Further Notes

### State of the branch, 28 December 2026

Written in the migrations but not yet run or tested, and not yet applied to the hosted database:

- Deleting a listing no longer deletes its Requests and their chat (story 30).
- Products can be added only in the moment of sending.
- A Proposed Change must keep at least one product.
- The 72 hours restart when the buyer declines a Proposed Change.
- Blocking between a buyer and a farm.

Each needs a passing database access check before it counts as done.

Still to build: the seller's withdrawal with a reason, the new review after a changed address or phone, the settlement-centre or district map point, and the Google address check.

### Before release

- A lawyer reviews the terms. The warning in the chat does not remove duties on personal data or on acting on reports.
- Dimitar tells Plamen that this work is happening now, since the mobile roadmap places it later. It is not merged into main before they agree.
- Google's address check needs a Google Cloud project with billing enabled, set up by Dimitar after seeing the price.
