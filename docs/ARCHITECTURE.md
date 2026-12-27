# Agri Data and Farmers Marketplace architecture

The [Agri Data plan](AGRI_DATA_PLAN.md) sets the delivery order. The repository has two applications with different data and audiences.

| Product | Runtime | Geographic meaning | Data source |
| --- | --- | --- | --- |
| **Agri Data · current** | Next.js at `/agri-data` | Official observations on the reporting boundaries of each dataset | Published statistics, original files and versioned geometry |
| **Farmers Marketplace · later** | Expo under `mobile/`, with a web preview | Participating producers, approximate locations and places to buy | A Supabase development backend and fictional fixtures |

The atlas runs independently of mobile sign-in, location permission, a tile service or a database. The products can share geographic code and geometry where versions match. Never use marketplace profiles, pins, listings or sales to derive official values.

## Agri Data as implemented in the vegetables prototype

| Responsibility | Location |
| --- | --- |
| Home, theme routes and Bulgarian layout | [src/app/agri-data](../src/app/agri-data/) and [home-map.tsx](../src/agri-data/home-map.tsx) |
| Published values and metadata | [vegetables-2025.json](../src/agri-data/data/vegetables-2025.json) and the [original bulletin](../src/agri-data/sources/mzh-468-vegetables-2025.pdf) |
| Conversion, ranking, shares and legend breaks | [statistics.ts](../src/agri-data/statistics.ts) builds one view for map and table |
| Filters, linked selection, accessible table and source | [statistics-map.tsx](../src/agri-data/statistics-map.tsx) reads `kultura` and `pokazatel` from the URL |
| Map, palette and projection | [region-map.tsx](../src/agri-data/region-map.tsx), [palette.ts](../src/agri-data/palette.ts) and [projection.ts](../src/agri-data/projection.ts) render an SVG without a basemap |
| Checks | [tests/agri-data.test.mjs](../tests/agri-data.test.mjs) covers the tomato example, totals, units, gaps, breaks and geometry |

[build-regions.mjs](../src/agri-data/scripts/build-regions.mjs) dissolves the bundled 28 province geometries into six outlines using [regions.json](../src/agri-data/data/regions.json). It merges boundaries only. The six **values** come directly from МЗХ. These simplified geoBoundaries outlines are a prototype. Validate them against the matching НСИ layer before publication. Keep the NUTS edition, underlying geometry source and simplification details identifiable.

The current page assumes one year and six regions. Region labels, source copy and the geometry builder reflect this. Before supporting another geography, select the layer by dataset version, make those labels data-driven and test every code against the layer. The current classification algorithm tries all splits for a few regions. Revisit its cost and legend rounding before using it for hundreds of municipalities or decimal measures.

## Adding a statistical series

1. **Keep the evidence.** Retain the original file, preferably Excel, in the source collection. Record publisher, edition, URL, file, table or sheet, page, publication date, import date and any methodology notes. A corrected release needs a distinguishable revision.
2. **Describe each observation.** Shared dataset metadata can supply repeated fields. A reader must be able to recover every field below for any displayed number.
3. **Join by code.** Use NUTS or ЕКАТТЕ together with geographic level and boundary version. Reject duplicate keys, unmatched codes and unexplained gaps. Names are display labels. Keep the six-region and four-region layers separate. Never overwrite the layer for an older series when adding a newer one.
4. **Validate before display.** Compare regional values and the national figure with the original. Document rounding differences. Test a real zero, a missing or confidential value, an absent denominator and a national average. Keep the same data behind the map, legend, ranking and selected region.
5. **Publish only supported combinations.** Make available themes, years, dimensions and measures derive from verified data. Check a saved link, the source citation, keyboard selection and a narrow phone layout. Run the [root checks](../README.md) for each import.

| Observation fields | Required interpretation |
| --- | --- |
| Reference year, geographic level, code, boundary version | Use the geography in the source. Store national totals separately. |
| Sector, crop or species, indicator, population and method | Preserve scope such as open-field production, greenhouses, holdings or specialised holdings. |
| Original value, original unit, display unit and conversion factor | Retain source precision. Convert ha to дка by multiplying by 10 and кг/ха to кг/дка by dividing by 10. Round only for display. |
| Availability and publication status | A null observation displays „Няма публични данни“. Preserve suppression reasons where provided. Record final, preliminary or unstated independently of availability. |
| Source reference and dates | Every value resolves to the original table, date of publication and date of import. |

Use the published country total for shares of additive measures. Exclude nulls from colour classes. Withhold an undefined share or incompatible change and explain why. National yield comes from the source. Do not average regional yields or divide greenhouse-inclusive production by open-field area.

The brief also lists [Leaflet](https://leafletjs.com/) and [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) as options if future maps need navigation. If using [OpenStreetMap](https://www.openstreetmap.org/), choose a suitable tile provider and show attribution. The current SVG needs no tiles.

## Farmers Marketplace backend and retained decisions

The original backend design was agreed on 21 December 2026 for the marketplace prototype. The [mobile roadmap](../mobile/ROADMAP.md) defines the smaller future directory. The schema already supports more than that scope. See the [Supabase notes](../supabase/README.md) and migrations for the authoritative definitions.

**Publication gap.** The current `farms are public` select policy allows all farm rows. The directory needs producer confirmation and editorial approval before public visibility. Apply that rule to reads, search, listings and photos as well as the UI. Test that a guest cannot retrieve an unapproved or hidden profile through any path. Keep demo data out of public results.

### Existing marketplace schema overview

```
profiles          id (= auth user), display_name, avatar_path, created_at
farms             id, name, description, settlement, region_code (BG-01..BG-28),
                  public_point geography(Point)      -- approximate, shown on the map
                  sales ('retail' | 'wholesale' | 'both'), fulfilment options, created_at
farm_private      farm_id, exact_address, exact_point geography(Point), phone, show_phone
farm_members      farm_id, user_id, role ('owner' | 'member')
categories        id, slug, name_bg, sort
listings          id, farm_id, category_id, title, description,
                  price_cents int, unit, min_quantity, wholesale, offers_delivery,
                  availability ('available' | 'sold_out' | 'seasonal' | 'paused'),
                  confirmed_at, created_at          -- hidden when confirmed_at is older than ~30 days
listing_photos    id, listing_id, storage_path, sort, credit
favourites        user_id, listing_id
requests          id, listing_id, buyer_id, farm_id, quantity, fulfilment, preferred_time, note,
                  status ('pending' | 'accepted' | 'declined' | 'changed' | 'completed' | 'cancelled')
request_messages  id, request_id, sender_id, body, created_at
push_tokens       user_id, expo_token, platform
reports           id, reporter_id, target_type, target_id, reason, created_at
```

Prices stay integer euro cents. Coordinates are longitude first, as in the app today.

Migrations also cover invitations, notifications and avatars. PostGIS indexes the public point using GiST. [use-market.ts](../mobile/src/lib/use-market.ts) reads farms and listings directly, with local examples during loading or offline. The `search_listings` RPC exists for geographic queries. Keep results limited to matching products.

### Access and operations

- A single account can own a farm and invite other members. Only farm members manage their listings. Owners manage membership. Public locations are approximate. Direct access to `farm_private` is restricted to members. The prototype's `farm_contact` function permits buyer access during an accepted request, with phone visibility controlled by `show_phone`. Directory contact publication requires separate permission.
- The prototype supports structured requests, status changes and message threads in the database. Only the buyer and farm members should see them. Daily reminders and a 30-day listing window concern marketplace offers. Directory profiles need their own confirmation and review process.
- The development project `mestni-pazar` is in Ireland. The previous handoff reports six migrations, seeded fixtures and passing rollback checks in `supabase/tests/rls-checks.sql`. Review intended signed-in access to `accept_farm_invite`, `delete_my_account` and `farm_contact` when changing access rules.
- Email and password work is separate from pending custom SMTP, Google and Apple sign-in, and Expo push delivery. The earlier team proposal used EAS Build, Vercel and a Bulgaria Protomaps extract on Cloudflare R2. The mobile app retains its bundled map fallback. If revisiting PMTiles, test range requests, native support, web protocol registration and offline behaviour.
- Hosting ownership, moderation, transaction flows, seller eligibility, fees and payment arrangements remain separate decisions. None blocks the statistical atlas.
