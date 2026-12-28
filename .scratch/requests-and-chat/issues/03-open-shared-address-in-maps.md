# 03: Share contact details safely and open an address in maps

**What to build:** The seller knows that sending an address or phone cannot be undone. The buyer taps a sent address and gets directions. Spec stories 41, 42 and 44.

**Blocked by:** 02 (Put Requests, chat and Farm Approval on the hosted database)

**Status:** ready-for-agent

- [x] The confirmation for both send buttons says that sending cannot be undone.
- [x] Before contact details are first shared in a chat, the person sees that the app is not responsible for what people share there.
- [x] An address sent by the button offers Google Maps and Waze, and works when Waze is not installed.
- [x] A phone number sent by the button can be tapped to call.
- [x] Ordinary messages remain plain text; the app does not guess addresses in them.
- [ ] Checked in the browser and on an Android phone.

## Comments

- 28 December 2026: built in `components/requests.tsx` with `sharedContact()` in `lib/requests.ts` (tested). Only messages from the farm's side with the button's prefix become links, so a buyer typing the same words gets plain text; Google Maps and Waze open as web links, which work without the apps. Browser and phone checks wait for two signed-in accounts (ticket 02, ticket 11).
