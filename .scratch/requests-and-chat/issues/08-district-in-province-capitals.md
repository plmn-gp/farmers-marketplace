# 08: Choose a district in the 27 province capitals

**What to build:** A seller in a province capital chooses a district, and the farm's Approximate Location is that district. Spec story 58.

**Blocked by:** 07 (Place farms at the centre of their settlement)

**Status:** ready-for-agent

- [ ] All 27 province capitals offer districts, from a source recorded with its licence. Any city without a usable source is raised with Dimitar rather than guessed.
- [x] The district choice appears only for these cities.
- [x] The public point is in the chosen district and is set by the server.
- [x] Buyers see the city and district, never the address.
- [x] Unit tests cover a village, a small town and a province capital.

## Comments

- 29 December 2026: only Sofia, Plovdiv and Varna have official districts (райони); the other 24 capitals have only informal neighbourhoods. Raised with Dimitar, who chose option A ("а"): official districts only, city centre elsewhere. Built on the branch with migration `20261229120100_city_districts.sql` (not pushed): 24 Sofia districts from GeoNames ADM3 (CC BY 4.0, ЕКАТТЕ codes 68134-01…24), 6 Plovdiv and 5 Varna districts from the OpenStreetMap boundary label points via Nominatim (ODbL). The trigger takes the district's point and shows "Град, р-н Район"; a district from another city is refused. The form asks for the district only in those three cities. Unit tests cover a village, a small town and a province capital; database checks cover the district point and the refusal (not run yet; they need the push).
- 29 December 2026: Dimitar chose option A, official districts only, so this covers Sofia (24), Plovdiv (6) and Varna (5). The other 24 capitals have no official districts and use the city centre. The first criterion stays open as written; it is settled by that choice. Pushed to the hosted project, and the checks passed.
