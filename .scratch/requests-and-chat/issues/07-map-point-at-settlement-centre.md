# 07: Place farms at the centre of their settlement

**What to build:** The seller picks the settlement from a list, and the farm's Approximate Location is that settlement's centre, so the map cannot lead anyone to the house. This replaces rounding GPS to about 1 km. Spec story 57.

**Blocked by:** 02 (Put Requests, chat and Farm Approval on the hosted database)

**Status:** ready-for-agent

- [ ] The settlement list comes from an official or openly licensed source, recorded with its licence.
- [ ] Settlements with the same name are told apart by municipality and province.
- [ ] GPS may suggest the nearest settlement; the seller confirms it, and the exact point is never public.
- [ ] The server sets the public point from the chosen settlement, so the phone cannot publish a precise one.
- [ ] Existing farms move to their settlement centre; any that cannot be matched are listed for the team.
- [ ] Several farms in one settlement can all be opened from the map.
- [ ] Unit tests cover the map point rules, and a database access check covers the public point.
