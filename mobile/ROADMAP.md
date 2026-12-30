# Farmers Marketplace producer directory

**Stage 2 · Deferred until the [Agri Data atlas](../docs/AGRI_DATA_PLAN.md) works.** The current Expo marketplace is a prototype we can reuse. It does not determine the scope of the first release.

## What people should be able to do

1. **Find a place to buy.** Customers, restaurants and shops search participating farms and selling points by settlement, product, sector or radius. Offer manual location entry and an accessible list alongside the map.
2. **Check a profile.** Show the farm name, public location, products, authorised phone or website, how to buy and when the producer last confirmed the information. Explain that editorial approval covers the profile and offers no guarantee of product quality.
3. **Submit a farm.** „Добави своята ферма“ opens a simple form. The producer confirms the details and permitted public fields. The editorial team reviews the submission before publication.
4. **Keep the directory current.** Editors need a queue and controls to edit, approve, hide and update profiles. Visitors can report stale information. A hidden or unapproved farm must disappear from public search, map, listings and related data.

**First engineering task when this stage starts.** Design the confirmation and editorial review states with Agri.bg. The development schema currently makes farms public immediately. Cover direct database reads and related records as well as screens. Keep private phone numbers and exact home addresses private unless publication has a clear basis and permission. See [architecture](../docs/ARCHITECTURE.md).

## Where profiles can come from

Invite producers via Agri.bg archives, trade organisations and farmers' markets. Confirm the profile with the producer before publishing. Check each register's reuse terms before using it.

- [БАБХ registers](https://babh.web.egov.bg/bfsa-web/registers) may help check establishments and relevant registrations. For direct deliveries under Наредба № 26, seek current information from БАБХ or the relevant ОДБХ.
- [МЗХ organic registers](https://www.mzh.government.bg/bg/sektori/rastenievadstvo/biologichno-proizvodstvo/elektronni-registri/) can help check organic operators and control bodies.
- [МЗХ farmer registration guidance](https://www.mzh.government.bg/bg/politiki-i-programi/programi-za-finansirane/direktni-plashaniya/registraciya-na-zemedelski-stopani/) describes procedures and forms. It supplies no general contact list.

A future atlas link may open participating farms in the selected area. Keep that count explicitly separate from the official number of holdings. Never use participant locations or sample listings as agricultural statistics.

## What to keep from the prototype

- **Discovery.** Preserve guest browsing. The approved unified Разгледай screen shares search, location and filters between Ферми and Продукти. Keep the interactive compact map with pan/pinch, zoom controls and a separate expand button, the farm/product counts, the underlined view switch and compact warm white farm rows with bold names, location underneath, landscape product previews and inset forest green dividers. Любими is a separate navigation tab. Retain the 28 provinces, distinct producer counts and shared filters. Keep Sofia city and Sofia province separate. A product search should only return matching products.
- **Catalogue.** Keep retail as the default, wholesale minimums, unit-aware price comparison, euro cents and independent favourite taps. Keep the two-column grid, product details, seller links and `mobile/assets/products/credits.json` photo credits. Session favourites and the sample data are prototype behaviour.
- **Seller tools.** Accounts, farm membership, onboarding, listing editing and photo storage can support future submissions. Verify the signed-in flow and uploads on a rebuilt client before reuse. Existing listing confirmation and editorial approval serve different purposes.
- **Visual design.** Keep Inter Cyrillic, forest green `#1D5735`, cream `#FBF7EE`, sage `#DDE9D8` and restrained orange `#F18A24`. Use warm white `#FFFEFA` for farm rows. The team rejected a pale green list background. Keep 48-unit tap targets and the compatible native raster icons.
- **Device checks.** Revisit border taps, scrolling, expanded map controls, text scaling and screen readers on physical phones. The old emulator checks predate the new native modules.

The [v0.3 marketplace plan](../docs/FARMERS_MARKETPLACE_PLAN_v0.3.md) preserves the earlier visual specifications and ideas. Persistent favourites, ordering, messaging, checkout, payments, commissions and wholesale negotiation require separate prioritisation. They are outside the current atlas and the core directory brief.
