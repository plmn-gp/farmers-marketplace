# Marketplace product and design plan v0.3 (archived)

> **Historical reference for Farmers Marketplace (formerly called Agri Map).** The [Agri Data product plan](AGRI_DATA_PLAN.md) now sets project priorities. Stage 1 is the statistical atlas. The [stage 2 roadmap](../mobile/ROADMAP.md) covers the future producer directory and editorial approval. The priorities, instructions and design specifications below belong to the original marketplace proposal. They do not govern the atlas or authorise transactions.

**Project:** Mladite Lideri (Young Leaders), Veliko Tarnovo · **Version:** 0.3 · **Date:** 17 December 2026

**Status at the time of writing. Consolidated marketplace reference. The UI/UX design baseline is finalized for development; monetization, legal eligibility, commercial operating arrangements and payment implementation remain unresolved.**

## 1. Product direction and scope

The project is a map-first Bulgarian agricultural marketplace connecting consumers and producers directly. Agri.BG is the partner organization, not necessarily the name of the app. The product should combine the ease of publishing on OLX with geographic discovery and, potentially, integrated purchasing. Its guiding principles are: easy to find, easy to sell, easy to buy.

### User needs
- Consumers can discover fresh products nearby, compare availability and prices, and find producers they would not otherwise know about.
- Small producers, occasional eligible sellers and established farms can reach customers without building their own online stores.
- Support both retail and wholesale. Retail is the default consumer-facing browsing and listing mode. Wholesale-only and mixed listings, minimum quantities and separate wholesale pricing are supported; advanced bulk pricing and quote-based workflows are optional. No arbitrary platform-wide maximum quantity restriction is proposed, subject to legal, payment, stock and fulfilment constraints.

### Agri.BG positioning
Agri.BG already provides agricultural news, a forum, advice, video, business directories, jobs, land and equipment resources, and Agro Borsa classified listings. Agro Borsa supports offers, buying requests, services and barters; its inventory includes many professional agricultural categories. The new app should complement it rather than recreate it. Focus on nearby food and agricultural products, current availability, simple seller onboarding and convenient transactions. News, machinery, jobs and forums are outside the core app scope. Relevant content links, shared accounts and existing listings may be explored with Agri.BG's permission. [1–2]

LocalStore.bg is an existing competitor in local producer discovery. On 17 December 2026, its public site displayed 1,241 producers, 1,710 shops, 27 markets, 4 listings and 92 blog posts. These are website counters, not verified measures of active users or sales. The opportunity is to differentiate through a map-first experience and active listings, simple selling, availability, orders and local fulfilment. [3]

### Decision status
| Status | Meaning |
|---|---|
| Core direction | Map-based discovery, province zoom, low-friction selling, universal accounts subject to legal eligibility, retail and wholesale support with retail as default. |
| Design baseline | Section 10: warm cream, forest green and harvest orange; five-tab navigation; restrained, functional UI; accessible Bulgarian interface; simple three-step listing flow. |
| Proposed | Reservation orders, local pickup first, pilot scope, feature sequencing and optional advanced wholesale features. |
| Open / not approved | Commission rate, fee structure, payment provider, advanced wholesale negotiation and B2B workflows, commercial operator, legal eligibility rules, final app name and logo. |

This document incorporates the final visual design plan in Section 10. Its design instructions supersede earlier design proposals and mockups. “АгроПазар” is a working product name, not an approved brand; the logo and branding such as “Powered by Agri.BG” require approval. Visual approval does not constitute approval of commercial, legal or payment decisions.

## 2. App experience and interactive map

The app should be approachable, mobile-first and Bulgarian-first. Users should be able to browse without signing in. Apply the consolidated UI/UX specification in Section 10: dominant warm cream (#F8F2E4), forest green (#245C3B), restrained harvest orange (#E98B32), Inter typography, authentic photography and flat, functional layouts. Decorative icon containers, generic dashboard patterns and promotional hero sections on the map are prohibited.

### Final navigation design
| Screen / tab | Purpose |
|---|---|
| Карта (Map) | Main discovery experience; nationwide and local views. |
| Продукти (Products) | Searchable product catalogue with filters. |
| Добави (Add) | Prominent entry point for creating listings. |
| Поръчки (Orders) | Purchases and sales; order requests and statuses. |
| Профил (Profile) | Account, favourites, listings, seller settings. |

### Map behaviour
1. **National overview:** the map is the default screen. On first opening, display Bulgaria's 28 provinces (области), with counts of active matching producers; on return, the last selected area may be restored. Default to retail-compatible listings. If location permission is granted, offer a nearby view; otherwise the national view must work independently.
2. **Province selection:** tapping a province smoothly fits the camera to its geographic bounds, highlights it with a transparent harvest-orange fill and clear boundary, de-emphasizes neighbouring areas and reveals producer markers or clusters. Preserve search and category filters. Example: selecting Велико Търново opens its regional map and matching producer list.
3. **Producer selection:** tapping a marker opens a compact preview with seller name, location or distance, product examples, availability and a link to the seller page. Do not force users off the map immediately.
4. **Map and list:** a draggable results panel (collapsed region/count, half-expanded previews, fully expanded scrollable list) shows matching producers; map and list share the same filters. A national reset / back action returns to Bulgaria. Pinch zoom and pan remain available; offer “Търси в тази зона” after moving the map.
5. **Nearby mode:** allow location or selected settlement and radius (suggested 5, 10, 25, 50, 100 km). Do not exclude a nearby producer simply because they are across a provincial border. If no results, suggest widening the search or adjacent provinces.

Use GeoJSON province boundaries and fit-to-bounds camera behavior with padding for the bottom panel. MapLibre is a candidate consistent with the earlier prototype; confirm the actual SDK/version in the repository before implementation. [4]

### Map acceptance criteria
- Tapping any province fits its entire boundary, including on smaller screens; no province is hidden under navigation or results panels.
- Search updates both province counts and visible results; counts represent distinct eligible active sellers, not total listings.
- Location denial, empty results and manual zoom do not prevent browsing; approximate private seller locations remain protected.

## 3. Catalogue, seller pages and discovery

### Product catalogue
Use a search field, a simple category selector and a two-column, photography-led, predominantly flat product grid. Show product name, price and unit (or clearly marked price-on-request where supported), settlement/distance when available, and favourite control. Show seller name where useful without crowding the card; use availability indicators when relevant, wholesale minimum quantity when applicable and ratings only from actual reviews. The map and catalogue should share search and filters. Sort by relevance, distance, newest or price where comparable; do not compare €/kg with €/piece without a clear distinction.

| Category | Examples |
|---|---|
| Fruit and vegetables | Apples, tomatoes, potatoes, peppers |
| Dairy and eggs | Milk, cheese, yoghurt, chicken or quail eggs |
| Bee products | Honey, beeswax |
| Meat and fish | Only where legally eligible and fulfilment is safe |
| Grain, herbs and spices | Wheat, corn, flour, herbs |
| Processed products | Jams, juices, preserves; additional compliance fields |
| Other agricultural products | Category eligibility to be decided before launch |

Filters: product/category, province, settlement, distance, price/unit, availability, pickup/delivery and sales type (Всички / На дребно / На едро). Retail is selected by default on the map and in the catalogue; wholesale and mixed listings must remain discoverable through the appropriate filters. Product search should also find relevant sellers and settlements. Avoid enabling regulated categories by default until the team has validated their requirements.

### Seller page
Automatically generate a public page from seller data and eligible listings. Required minimum: display name, general location, contact method, and collection options; legally required identity disclosures remain separate. Farm name, logo, description, cover photo, gallery, opening hours and social links are optional unless required for the activity. Display active products, availability, favourite and reporting actions. Directions may be offered for public pickup points, not necessarily private homes.

### Product detail page
Display photos, title, price or clearly marked price-on-request, unit, quantity or availability, update date, seller, description and eligible fulfilment options. Include origin, ingredients, allergens or other mandatory product details where relevant. Offer an order/request action if enabled and a way to ask questions. Show the total price before any binding commitment; do not label a request as a completed purchase.

### Retention and discovery
Favourites for products and producers; seasonal availability and last-updated information; repeat orders; restock notifications; product bundles; and a shopping-list matching feature that finds nearby sellers supplying multiple desired items. Guest favourites may be local; account-based favourites sync across devices when implemented. Buyer requests and farmers' market discovery can be explored later.

## 4. Seller onboarding and listing management

Use one account for buying and selling. Do not ask a person to choose a permanent farmer role or create a farm before drafting a listing. A seller can use their personal name, garden name or farm/business name. Generate the public seller page automatically after the first eligible listing is published.

### Three-step listing flow
| Step | Required interaction |
|---|---|
| 1. Product | Take/upload at least one photo, enter title, select category, choose sales type (retail by default), set price and unit. Price-on-request may be supported for eligible quote-based listings. |
| 2. Availability & location | Enter stock or availability, reuse or select settlement/pin and allowed pickup/delivery methods; add optional description unless required, mandatory category-specific details, and conditional wholesale minimum quantity and pricing if relevant. |
| 3. Review & publish | Preview price, product, location, stock, fulfilment and seller status. Complete any mandatory compliance checks before publishing. |

Save the location, contact details and delivery preferences for reuse. The target for a returning, legally eligible seller is to publish an ordinary listing in under one minute. First-time compliance or payment onboarding may take longer; never imply that these checks are optional. Provide autosaved drafts and plain-language instructions when more information is required.

### Access and verification principles
| Action | Proposed gate |
|---|---|
| Browse map and products | No account required. |
| Save synced favourites, draft a listing | Universal account; email or phone verification as appropriate. |
| Publish a regulated product | Applicable legal eligibility and platform checks must be satisfied. |
| Accept online payments / receive payouts | Payment-provider identity and bank checks, where required. |
| Display an enhanced trust badge | Optional additional checks, not a substitute for legal compliance. |

Avoid a blanket manual farm approval process. Verify legally required information at the appropriate stage, reuse saved information and investigate public-register checks. Where automation is not reliable, provide targeted manual review. Keep account identity, legal eligibility, payout eligibility and optional trust badges as separate statuses. Never suggest all sellers are verified just because they have an account.

### Seller management
Provide a simple “Моите продажби” seller overview with “Моите обяви” listing management, not a complicated business dashboard. Prioritize orders requiring action, active orders and stock; show a plain earnings summary with no decorative graphs or statistic tiles. Sellers can edit, duplicate, pause, mark available/sold out/seasonal, reactivate and manage photos. Reconfirm stale listings or automatically hide them after a defined period; send reminders. Support simple stock adjustments, order notifications, sales summaries and saved templates. Decrease exact stock only through consistent order/reservation logic; sellers with uncertain quantities may confirm manually. Offer clear large tap targets, straightforward wording and error recovery.

## 5. Bulgarian legal and operational constraints

**Commercial launch blocker:** this is a planning summary, not legal advice or a definitive determination of eligibility. Obtain written guidance from the Bulgarian Food Safety Agency (БАБХ / BFSA), the relevant regional directorate (ОДБХ) and a qualified Bulgarian adviser before accepting real food listings or transactions.

Company registration, agricultural producer registration, food establishment registration, direct-supply eligibility and distance-food-trading registration are different concepts. Do not assume a seller needs an EOOD/OOD in every case, or that someone selling surplus garden produce is exempt from all requirements.

The Bulgarian Food Act (Закон за храните), Articles 37–39, addresses direct supplies of small quantities of primary food products. Articles 59–61 address distance food trading; Article 60 covers eligible food business operators and service providers operating distance communication facilities. Article 61 requires registration information including participating operators and food traceability arrangements and an application at least 14 days before activity begins. The official administrative service is no. 3181. Ordinance No. 12/2021 also governs distance food sales. A classifieds or pickup-only label is not a reliable exemption. [5–7]

| Category | Compliance questions to resolve |
|---|---|
| Fresh fruit, vegetables, herbs | Primary production, direct-supply rules, occasional garden surplus and applicable registration. |
| Honey, eggs, raw milk | Animal-origin rules, producer/holding registration, hygiene and supply limits. |
| Cheese, meat, fish | Establishment approval/registration, category restrictions, hygiene, traceability and temperature-controlled fulfilment. |
| Jams, juice, preserves | Processing, premises, ingredients, allergen and labelling obligations. |
| Live animals, seeds, plants | Separate veterinary/plant-health rules; not default consumer-food categories. |

Ordinance No. 26/2010 concerns small quantities of animal-origin products. The Ministry published a proposed replacement on 13 October 2026; check the enacted rules before launch. [8–9]

### Other compliance work
- GDPR: minimize collection, restrict access to legal records and private location data, establish retention and user rights.
- Consumer protection and electronic commerce: identify seller/trader status, show required price and food information, define cancellation/refund rules (including perishables), complaints and responsibilities.
- DSA: assess platform notice/reporting duties and trader traceability, including applicable micro/small-enterprise exemptions. DAC7: assess seller reporting and tax data. The goods-sale exclusion generally requires both fewer than 30 transactions and at most €2,000 consideration within the reporting period; it is not a tax exemption or permission to sell. Recheck current rules. [10–11]
- Define the legal operator, seller of record, food traceability, recalls, insurance, tax/accounting and payment responsibilities. Do not store card details or operate informal escrow.

## 6. Proposed ordering, fulfilment and trust

**Status: Proposed workflow, contingent on the business model and legal review.** Preserve discovery and listing functionality even if integrated payments are postponed.

### Reservation-first ordering
1. A buyer selects products and quantities from one seller, chooses an available fulfilment method and submits a request.
2. The seller receives a notification and accepts, proposes a revised quantity/price/time, or declines. Confirm availability and reserve quantities where appropriate.
3. The buyer reviews the final total, fees and pickup/delivery arrangement, accepts any changes and pays if the approved payment model requires it.
4. The seller prepares the order, confirms readiness or dispatch, and records completion. A suitable payment provider handles money routing/payouts if enabled.
5. Provide cancellation, expiry, refund and dispute paths. A later four-digit pickup code or QR confirmation can help record fulfilment.

Initially keep each order to one seller. A customer can create separate orders from other producers; a multi-seller checkout is a future complexity. Handle variable-weight products, stock changes, reservation expiry and payment failure explicitly.

| Order state | Meaning |
|---|---|
| Requested / change proposed | Awaiting seller or buyer confirmation. |
| Confirmed / awaiting payment | Final amount and terms agreed; payment outstanding if applicable. |
| Paid / preparing | Payment received; seller prepares products. |
| Ready / dispatched | Pickup ready or delivery in progress. |
| Completed | Fulfilment recorded. |
| Declined / expired / cancelled / refunded | Terminal or refund outcomes, with reason and record. |

### Fulfilment
Start with collection from the producer or an agreed pickup point. Seller-managed local delivery is a proposed extension; sellers define service area and price. Courier delivery can follow for eligible goods only. Perishable products may require specific packaging, temperature control and registered transport. Do not automatically offer a standard courier for every category. A centralized delivery network is out of the initial scope.

### Keeping transactions on the platform
Direct contact and cash arrangements outside the app are difficult to track and cannot reliably generate a commission. Make on-platform transactions worthwhile through confirmed availability, convenient payment, pickup scheduling, order history, repeat orders, seller records, complaint handling and purchase-linked reviews. Avoid aggressive communication restrictions. Cash collection, payment at pickup and their commission mechanisms remain unresolved. Do not promise buyer protection until the operator and actual policies support it.

## 7. Monetization — UNFINISHED / requires further work

**The team's stated intention is to earn a small percentage of successful sales. This is a business-model hypothesis, not a finalized pricing policy. Do not hard-code a fee, select a provider, enable real payments or promise commercial terms based solely on this document.**

### Models to evaluate
The working proposal is free registration, free listings, no mandatory subscription, and commission only on successful sales. Compare 3%, 5% and 7% scenarios; 5% is an illustrative midpoint, not an agreed fee. Consider optional promoted listings only after marketplace adoption. Alternatives include subscriptions, listing fees, buyer service fees and advertising; weigh their effect on small sellers, buyers and the visual experience.

| Order value | 3% | 5% | 7% |
|---|---:|---:|---:|
| €5 | €0.15 | €0.25 | €0.35 |
| €10 | €0.30 | €0.50 | €0.70 |
| €20 | €0.60 | €1.00 | €1.40 |
| €50 | €1.50 | €2.50 | €3.50 |
| €100 | €3.00 | €5.00 | €7.00 |
| €200 | €6.00 | €10.00 | €14.00 |

### Payment provider and unit economics
Stripe Connect is one candidate, not an approved integration. Stripe's Bulgarian pricing displayed 1.5% + €0.25 for standard EEA cards on 17 December 2026. Some Connect configurations charge €4 per active payout account/month and 0.25% + €0.60 per payout; other configurations have Stripe bill connected accounts directly without those additional platform fees. Compare providers, seller eligibility, onboarding, fees and settlement options. [12–13]

| Order | 5% gross fee | Example card cost | Remainder if platform pays |
|---|---:|---:|---:|
| €5 | €0.25 | €0.33 | -€0.08 |
| €10 | €0.50 | €0.40 | €0.10 |
| €20 | €1.00 | €0.55 | €0.45 |
| €30 | €1.50 | €0.70 | €0.80 |
| €50 | €2.50 | €1.00 | €1.50 |
| €100 | €5.00 | €1.75 | €3.25 |

This simplified example assumes one standard card charge per order, rounded to cents. It excludes payouts, account fees, other payment methods, taxes, refunds, disputes, support, infrastructure and marketing. Small orders can lose money even before those costs. Wholesale transactions may require a different fee model due to high value and negotiated terms. Wholesale is supported without an arbitrary platform-wide maximum quantity restriction, subject to applicable constraints; no special commission rate is approved.

## 8. Monetization — scenarios and decision checklist

### Illustrative monthly revenue, not a forecast
Assumptions: average order €25, 5% gross fee, one standard EEA card payment per order, platform absorbs card fee. Card cost is €0.625 before per-transaction rounding. The last column uses unrounded arithmetic for illustration; actual payment fees may differ. None of these figures represent profit.

| Orders/month | Gross sales (GMV) | Gross commission | After example card costs |
|---:|---:|---:|---:|
| 100 | €2,500 | €125 | €62.50 |
| 500 | €12,500 | €625 | €312.50 |
| 1,000 | €25,000 | €1,250 | €625 |
| 5,000 | €125,000 | €6,250 | €3,125 |
| 10,000 | €250,000 | €12,500 | €6,250 |
| 50,000 | €1,250,000 | €62,500 | €31,250 |

### Decisions that must be made before commercial implementation
- Validate expected order value, frequency, seasonal demand, farmer margins and willingness to pay through seller/buyer interviews and pilot data.
- Decide whether commission is the primary model, rate, fee base (products, delivery, discounts, VAT), minimum or cap, and retail vs wholesale rules.
- Decide who pays processing fees, how fees are disclosed, which payment methods to offer and whether cash/pickup payments can be tracked sustainably.
- Determine when commission is earned (payment, fulfilment or another agreed event), how refunds and partial fulfilment reverse fees, and who bears dispute/chargeback costs.
- Compare regulated marketplace payment providers, payout identity requirements, per-seller and per-payout costs, supported Bulgarian sellers, payout timing and refund responsibility.
- Identify the legal operator and commission recipient, VAT/accounting treatment, support costs, platform obligations and commercial agreement with Agri.BG.
- Assess alternative models if fee collection or low-value orders are not viable. Establish success criteria and obtain team/operator approval before implementing real pricing.

### Engineering guardrails
For the demonstration use mock orders, mock payments and clearly labeled simulated fees. Keep potential fee calculations and order totals configurable and server-authoritative when a backend is added. Do not embed 5% in UI copy as a real commercial promise. Payment and fee collection must be isolated from the core listing/discovery features so the model can change without rewriting the app. A real integration will need auditable transactions, idempotent payment events, refunds and reconciliation; details remain to be designed.

## 9. MVP roadmap, administration and architecture

### Implementation sequence (proposed)
| Phase | Deliverable |
|---|---|
| 1 | Map, visual system, navigation, province zoom and mock sellers. |
| 2 | Product catalogue, filters, seller and product pages. |
| 3 | Database, universal accounts, authentication and image storage. |
| 4 | Drafts, fast listing creation, automatic seller pages and stock status. |
| 5 | Order requests, seller confirmation and simulated order management. |
| 6 | Legal review, operator registration, seller eligibility, payment design and integration only after approval. |
| 7 | Admin tools, reports, traceability, complaints, refunds and testing. |
| 8 | Pilot with real eligible producers after required permissions; proposed Veliko Tarnovo region. |
| 9 | Commercial launch only after compliance, business model and operational readiness sign-off. |
| 10 | Iteration and national expansion. |

### Feature priorities
Core demonstration: guest map/catalogue, search, province zoom, seller pages, quick listings, availability, favourites, and simulated orders. Commercial essentials: category-specific eligibility, moderation/reporting, safe fulfilment, disclosures, privacy, and reliable order/payment handling if approved. Next: repeat orders, seasonal expiry, restock alerts, product bundles, shopping-list matching, buyer requests, farmers' markets, messaging and completed-purchase reviews. Later: optional trust badges, voice-assisted listing, Agri.BG account/content integration, and promotion features. No real regulated sales in the demonstration.

### Admin and technical baseline
Admin features: review reports, remove unsafe or misleading listings, manage users/categories, targeted compliance review, track changes and incidents, handle complaints and refunds, view aggregate marketplace and regional activity without exposing private data.

Earlier mobile prototype discussions referenced React Native, Expo, TypeScript, Expo Router, MapLibre and GeoJSON; the project also discussed React/Next.js. Verify the actual repository and team architecture decision before committing to either client approach. PostgreSQL/Supabase with PostGIS, authentication and image storage was proposed, not selected. GitHub and Rider are the existing collaboration direction. Suggested data entities: user, seller profile, seller eligibility, listing, category, location, favourites, order/line items, fulfilment, report and (if approved) payment/fee/payout records. Restrict exact private locations and compliance records; use role-based access and auditable state changes.

## 10. Final UI/UX design specification

**Design direction:** a modern, natural, restrained and functional map-first marketplace. The interface should feel like an established product, not a generic AI-generated or “vibe-coded” template. The latest warmer cream concept is the visual baseline; exact design tokens and written rules below take precedence over visual discrepancies in generated mockups. This specification is mobile-first and does not settle the framework choice.

### 10.1 Colour palette and usage

| Token / role | HEX | Use |
|---|---|---|
| `primary` — forest green | `#245C3B` | Brand, primary actions, active navigation, map markers |
| `primaryLight` — sage | `#DDE9D8` | Selected states and limited secondary surfaces |
| `accent` — harvest orange | `#E98B32` | Add-listing action, selected map marker/region, occasional important seller action |
| `background` — warm cream | `#F8F2E4` | Dominant screen and navigation background |
| `surface` — white | `#FFFFFF` | Elevated or distinct surfaces only as needed |
| `text` — charcoal | `#202820` | Primary text, prices, text on orange |
| `textSecondary` — muted grey | `#71766F` | Secondary visual elements; use contrast-safe text variant where necessary |
| `border` — warm border | `#DED9CE` | Subtle dividers and borders |
| `success` | `#357A42` | Success and availability |
| `warning` | `#B7791F` | Pending, warning and low-stock indicators |
| `error` | `#B83A3A` | Errors and destructive actions |
| `disabled` | `#B7B8B0` | Inactive controls |
| `onPrimary` | `#FFFFFF` | Text on forest green |
| `onAccent` | `#202820` | Text on harvest orange |

Approximate visual balance: 65% cream and neutral surfaces, 20% forest/sage green, 10% text and secondary colours, 5% orange. These are guidelines, not pixel quotas. Keep backgrounds visibly creamy; do not replace them with white cards everywhere. Use green as the identity, orange sparingly as a contrasting accent, and natural product photography for additional colour. Prices are charcoal, not orange. Inputs may be cream or white with a subtle border. Selected filters use a green underline or restrained sage highlight.

Accessibility implementation note: the approved muted grey and warning amber do not meet a 4.5:1 normal-text contrast ratio on the cream background (approximately 4.16:1 and 3.26:1 respectively). Retain the palette for appropriate non-text/decorative uses and use darker variants for small text where needed, e.g. `#62685F` for secondary text and `#875411` for warning text. Dark charcoal on harvest orange provides approximately 5.92:1 contrast; white text on forest green provides approximately 7.87:1. Check actual component combinations and focus states rather than assuming that all palette colours are accessible in every role.

### 10.2 Mandatory design principles and restrictions

Functional, consistent, accessible, authentic and restrained: every element must serve a clear purpose. Establish visual hierarchy using typography, spacing, dividers, authentic photography and the distinctive Bulgarian map rather than decorative containers.

| Do not use | Preferred approach |
|---|---|
| Decorative icons inside tinted rounded-square containers (including those beside headings, counts or empty states) | Standalone functional icons or plain text |
| Gradients, glassmorphism, blurred/frosted surfaces or decorative blobs | Solid, opaque, clean surfaces |
| Excessive rounding, pills or floating navigation islands | Moderate radii, conventional navigation, underlined tabs and rectangular controls |
| Cards around every section, cards within cards, generic bento layouts | Flat content hierarchy, spacing and dividers |
| Heavy shadows, floating decorative cards | Subtle elevation only for genuinely overlaid UI |
| Generic statistic tiles, decorative graphs or fake dashboards | Plain numerical summaries and task-oriented order/listing rows |
| Giant marketing headlines, promotional hero banners on the map, filler introductions | Practical screen titles and immediate functionality |
| Emoji icons, mixed icon styles, unnecessary decorative illustrations | Consistent vector icons and genuine product photos |
| Unsubstantiated “Bio”, “Premium”, “Top” badges, excessive status pills | Meaningful verified claims and plain readable states |
| Artificially excessive whitespace or animation | Balanced information density and purposeful transitions |
| Generic AI copy or literal translations | Direct, natural Bulgarian wording |

The prohibition on decorative icon containers is strict. A container is allowed when it is a real interactive control, e.g. GPS, photo upload, zoom or the orange add-listing button. Do not put an icon in a tinted square merely to decorate adjacent text. No decorative bar chart in the seller dashboard, even though one appeared in a generated concept. Do not copy other apps' visual identities; familiar interaction patterns from OLX, Vinted, Google Maps, Airbnb, Apple Maps and Wolt may inform usability.

### 10.3 Typography, spacing and responsive layout

Use **Inter** with Bulgarian Cyrillic support throughout. Use one font family, restrained weights, and typography-based hierarchy; support device text scaling. Sizes below are logical pixels (or their equivalent in the chosen framework).

| Text role | Size | Weight |
|---|---:|---:|
| Main screen title | 26 | 600–700 |
| Product detail title | 24 | 600 |
| Section heading | 20 | 600 |
| Subheading | 18 | 600 |
| Product card title | 16 | 500–600 |
| Product price | 18 | 700 |
| Large financial value | 28 | 700 |
| Body / input | 16 | 400 |
| Button | 16 | 600 |
| Secondary | 14 | 400 |
| Status | 13 | 500 |
| Navigation label | 12 | 500 |

| Spacing token | Logical px | Use |
|---|---:|---|
| `xs` | 4 | Icon/text separation |
| `sm` | 8 | Related elements |
| `md` | 12 | Component spacing, product-grid gap |
| `lg` | 16 | Screen padding, form field separation |
| `xl` | 24 | Section separation |
| `xxl` | 32 | Major content separation |
| `xxxl` | 48 | Exceptional larger gaps |

Standard screen padding: 16; product-grid gap: 12; form field separation: 16; section separation: 24; border thickness: 1. Minimum interactive target: 48 × 48 logical pixels; standard input and button height: 48–52 (default 50). Respect safe areas, screen-size variation, keyboard overlap and text scaling. Avoid hardcoded device dimensions. Visible icons may be smaller than their touch areas.

### 10.4 Components and iconography

| Component | Radius (logical px) / styling |
|---|---|
| Buttons, input fields, dropdowns | 8 |
| Product images | 8 |
| Product cards (only when necessary) | 10 |
| Search field | 10 |
| Dialogs | 12 |
| Bottom sheets | 16 |
| Map markers and add-listing navigation button | Circular |

Primary button: solid forest green with white text. Accent button: harvest orange with dark charcoal text. Secondary: transparent with green border. Tertiary: text only. Destructive: red text or outline. Disabled: muted neutral surface. Use clear action labels. No default button shadows.

Prefer flat product layouts with photos and text directly on the cream background; cards may be used for clear boundaries in order or map previews and dialogs. Use subtle shadows only on overlaid map controls, dropdowns or bottom sheets. The navigation uses a top divider, not a shadow. Ordinary forms, sections and product grids should not rely on elevation.

Use a consistent outline icon library such as Lucide, with matching custom vector agricultural icons if needed. Standard size 24, smaller icons 16–20, stroke width approximately 1.75–2. Default charcoal, selected forest green, accent orange only when meaningful. Category icons appear beside or above text labels without separate decorative tiles.

| Category label | Icon concept |
|---|---|
| Зеленчуци | Carrot |
| Плодове | Apple |
| Млечни продукти | Milk bottle |
| Яйца | Egg |
| Пчелни продукти | Honey jar |
| Месо | Meat cut |
| Зърнени култури | Wheat |
| Билки и подправки | Herb sprig |
| Разсад и семена | Seedling |
| Други | More options |

This is an icon vocabulary, not a decision to enable every category commercially; apply the category eligibility rules in Section 5.

### 10.5 Screen specifications — navigation and map

The five tabs in Section 2 are the final navigation layout: Карта, Продукти, Добави, Поръчки, Профил. Use a conventional fixed cream bottom bar, a thin top divider, green active icon/text and charcoal or muted inactive items. The central circular orange Добави button with dark readable foreground is the standout action. No floating islands or selection bubbles. Favourites live on listings and in the profile, with a shortcut in discovery headers where useful.

**Map (default screen):** compact brand header and favourites/notification shortcut; search for product, producer or place; underlined Всички / На дребно / На едро tabs with retail selected initially; horizontally scrollable compact category filters; large interactive map; zoom and GPS controls; draggable result panel; bottom navigation. No promotional banner or decorative producer-count icon.

| Map element | Treatment |
|---|---|
| Land | Muted cream and green |
| Water | Desaturated blue |
| Roads | Light neutral shades |
| Province boundaries | Muted green outlines |
| Unselected provinces | Neutral fill |
| Selected province | Transparent harvest-orange highlight |
| Producer count and clusters | Forest-green circles with readable white counts |
| Selected producer | Harvest-orange marker with contrasting foreground |
| Settlement names | Charcoal |
| Map controls | Solid neutral surfaces, subtle elevation only if needed |

Use accurate boundaries for all 28 Bulgarian provinces, not generated map art. Animate province selection to fit bounds including padding for headers, safe areas, bottom navigation and the results sheet. Keep existing filters; transition counts to clusters/individual markers as zoom increases. Back/reset returns to Bulgaria; manual panning offers “Търси в тази зона”. Nearby discovery must work across provincial borders. See Section 2 for full interactions and acceptance criteria.

Results sheet positions: collapsed (region and producer count), half expanded (producer previews), fully expanded (scrollable results). Keep the map partly visible when practical. Producer marker preview contains seller name, location/distance, available products and an action to view listings. Do not force users off the map on first marker tap.

### 10.6 Screen specifications — catalogue, product and seller

**Catalogue:** title and favourites shortcut; search; underlined sales-type selector; compact location and filter controls; result count and sort selector; two-column grid; bottom navigation. Use real square product thumbnails, radius 8, 12-unit grid gap and restrained or no card boundary. Keep product names and charcoal prices prominent, favourite action accessible, and settlement/distance readable. Show minimum quantities and wholesale terms when relevant. Do not mark products as certified organic without substantiation. Availability/last-updated information should help the customer rather than create repetitive decoration. Include nearest, newest and comparable price sorting, category, location/radius, availability and collection filters.

**Product details:** back, favourite and overflow/report actions; large photo gallery; title and price/unit; availability and update date; seller row; description; mandatory food/product information; retail/wholesale terms; collection options; quantity control and total; accessible purchase/request action near the bottom. Separate sections with dividers, not nested cards. Show tiered wholesale prices as a simple table when supported. The wording must reflect whether the action creates a request, reserves stock or actually purchases goods. Do not imply payment or real checkout in the prototype.

**Seller profile:** automatically generated, with active listings as the main content. Display name, general location, required disclosures and collection preferences are the minimum; contact method and reporting remain available as appropriate. Farm name, logo, photo, cover, biography, hours and social links are optional unless required. Respect location privacy. Display reviews only when actual supported reviews exist. No mandatory farm-building process.

### 10.7 Screen specifications — listing creation and wholesale

The orange Добави tab opens the three-step flow directly for an authenticated seller, with sign-in only when required. Reuse seller details and location; save drafts. Use a simple horizontal progress bar (“Стъпка 1 от 3”), not a large decorative multi-step diagram. Field labels remain visible, controls are large and conventional, and the continuation button is easy to reach. Use inline Bulgarian validation and keep optional advanced settings collapsed.

| Step | Layout and controls |
|---|---|
| 1 — Product | Functional photo upload (at least one photo), product name, category, radio selection На дребно / На едро / И двете, price and unit; retail preselected |
| 2 — Details | Stock/availability, saved or selected location, eligible collection methods, description if useful/required, mandatory category-specific information; wholesale minimum and separate pricing only if relevant, optional bulk tiers |
| 3 — Preview and publication | Preview listing with price, unit, quantity, location, fulfilment and compliance status; complete mandatory checks before publication |

A returning eligible seller should be able to publish an ordinary listing in under one minute. First-time compliance/payout requirements are separate and may take longer. No logo, cover photo, long biography or separate farm creation required.

Both retail and wholesale are supported. Buyers select Всички / На дребно / На едро; default is retail. Sellers choose retail, wholesale or both. Mixed listings must be visible in the appropriate filtered modes. Minimum order quantities and separate wholesale prices are supported; quantity discounts and price-on-request are optional where implemented. No arbitrary platform-imposed maximum order quantity is proposed, subject to legal/payment/fulfilment constraints. Advanced B2B negotiation and recurring orders may be deferred. Do not imply that wholesale sellers are exempt from category-specific legal checks or promise a wholesale commission rate.

### 10.8 Screen specifications — orders and checkout

Use the proposed reservation-first flow in Section 6: choose products and quantities from one seller → review → choose collection → seller confirms or proposes changes → buyer accepts final amount and pays if the approved model requires it → fulfilment → completion. Demonstration payments remain simulated. No multi-seller checkout initially.

Checkout: compact thumbnail rows, simple quantity controls, standard radio selection for collection, clear pickup/delivery details, standard payment-method selection when enabled, plain price/fee breakdown, prominent total and a single main action. Disclose all charges before commitment. No upsell banners, decorative checkout animations or hardcoded fee claims.

| Bulgarian status label | Visual treatment |
|---|---|
| Очаква потвърждение | Amber text / small indicator |
| Предложена промяна | Amber text |
| Потвърдена | Green text |
| Очаква плащане | Amber text |
| Платена | Green text |
| Подготвя се | Neutral text |
| Готова за получаване | Green text |
| Изпратена | Neutral or green text as appropriate |
| Завършена | Green text |
| Отказана / Изтекла / Отменена | Red or muted text with explicit label |
| Възстановена сума | Neutral text |

Prefer plain labels and small indicators over brightly coloured status pills. Do not convey state by colour alone. Keep order lifecycle distinctions from Section 6, including revised offers, expiry and refunds.

### 10.9 Screen specifications — seller management, profile and other states

**Моите продажби:** a compact seller overview, not an analytics dashboard. Prioritize orders requiring action, then active orders, product availability, earnings, listing management and payout/account settings. Show monthly earnings and completed order count as plain typography (clearly labelled gross/net if relevant), followed by order rows with customer, items, amount, status and Приеми / Откажи / propose change actions. Моите обяви uses thumbnail rows, price, availability and edit controls. Include an orange Добави обява action. No decorative graphs, statistic icon tiles or nested card grids. Earnings are illustrative in the demonstration.

**Профил:** conventional settings list with thin dividers; account name/photo/contact, favourites and purchase history, sales/listings/earnings, location and notification preferences, language, terms/privacy/help/reporting, sign-out and deletion. Non-sellers see “Започни да продаваш”; no separate mandatory farmer role or farm registration flow. Authentication should use the same accessible fields and buttons and must not interrupt guest browsing.

**Empty, loading and error states:** plain helpful text, optional standalone functional icon and a relevant action. No large decorative illustrations or tinted icon tiles.

| State | Response |
|---|---|
| No nearby producers | Expand radius/area or explore adjacent provinces |
| No matching products | Reset filters or change search |
| No favourites | Explain and offer browsing |
| No orders | Explain next step |
| No listings | Add listing |
| Loading | Neutral skeletons matching the actual layout |
| Network failure | Explain and retry |
| GPS permission denied | Manual location selection |
| Payment failure | Clear explanation and appropriate retry, if payments enabled |

### 10.10 Photography and interaction

Use authentic seller-uploaded photos, accepting ordinary smartphone photography. Product thumbnails have consistent square crops; product detail galleries are large and responsive. Seller photos are optional. Modest corner rounding, no decorative overlays, no added watermarks by default, no filters or artificial beautification that misrepresents goods. The generated mockup photography is illustrative, not actual inventory.

Animations communicate state changes, not decoration: smooth map zoom on province selection, natural draggable sheets, native-style navigation, short filter and favourite feedback, subtle order-add confirmation, neutral skeleton loading, form progress and immediate stock toggle feedback. Respect reduced-motion settings. Avoid bouncing controls, entrance staggers, animated gradients and floating effects.

| Animation | Timing guideline |
|---|---:|
| Button feedback | 100–150 ms |
| Selection changes | 150–200 ms |
| Screen transitions | 200–300 ms |
| Bottom sheets | 200–300 ms |
| Map zoom | 400–700 ms (default 550) |

### 10.11 Accessibility and Bulgarian localization

Target WCAG AA contrast, 48 × 48 minimum interactive targets, readable type, visible field labels, clear corrective error messages, screen-reader names and roles, device text scaling, reduced motion and predictable navigation. Important states require text or another non-colour signal. Explain location permission and offer a manual alternative. Make a list alternative to map-only discovery accessible. Check that orange actions have dark text, not the white text shown in some concept images. Dark mode is not required initially.

Initial interface language: Bulgarian. Use natural terminology rather than technical loanwords. Currency: EUR. Use locale-appropriate formatting throughout the interface; keep internal monetary values and business logic separate from display formatting.

| Avoid | Use |
|---|---|
| Създаване на листинг | Добави обява |
| Управление на инвентара | Моите обяви |
| Чекаут | Завърши поръчката |
| Дашборд | Моите продажби |
| Ъпдейт | Обнови |
| Конфигуриране на доставка | Начин на получаване |
| Транзакция успешна | Плащането е успешно |

| Value | Display example |
|---|---|
| Price | `2,50 €` |
| Price per kg | `2,50 €/кг` |
| Distance | `4,2 км` |
| Date | `17.12.2026` |
| Time | `14:30` |
| Quantity | `20 кг` |
| Large quantity | `1 000 кг` |

### 10.12 Centralized implementation tokens

Use a shared theme and reusable components rather than hardcoded screen-specific styles. The TypeScript example below is framework-independent guidance; adapt the mechanism to the actual repository and its chosen stack.

```typescript
export const theme = {
  colors: {
    primary: '#245C3B',
    primaryLight: '#DDE9D8',
    accent: '#E98B32',
    background: '#F8F2E4',
    surface: '#FFFFFF',
    text: '#202820',
    textSecondary: '#71766F',
    border: '#DED9CE',
    success: '#357A42',
    warning: '#B7791F',
    error: '#B83A3A',
    disabled: '#B7B8B0',
    onPrimary: '#FFFFFF',
    onAccent: '#202820',
    // Contrast-safe alternatives for normal text on cream.
    textSecondaryReadable: '#62685F',
    warningText: '#875411',
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 },
  radius: { small: 4, medium: 8, large: 10, dialog: 12, bottomSheet: 16, full: 999 },
  typography: {
    fontFamily: 'Inter', screenTitle: 26, productTitle: 24,
    sectionTitle: 20, subtitle: 18, body: 16, secondary: 14,
    status: 13, caption: 12, price: 18, financialValue: 28,
  },
  dimensions: { touchTarget: 48, buttonHeight: 50, inputHeight: 50, iconSize: 24, screenPadding: 16 },
  animation: { fast: 150, normal: 250, map: 550 },
} as const;
```

### 10.13 Development instructions for Codex / AGENTS.md

The following is a reusable repository instruction block. It is included here for future implementation; it has not been applied to the repository. When integrating it, preserve any unrelated existing repository instructions and resolve conflicting visual rules in favour of this specification.

```markdown
# UI/UX Design Requirements

- Build a mobile-first, map-first agricultural marketplace.
- Use the approved forest green #245C3B, sage #DDE9D8,
  harvest orange #E98B32 and dominant warm cream #F8F2E4.
- Use Inter with Bulgarian Cyrillic support, centralized design tokens
  and reusable components. Do not hardcode brand colours per screen.
- Never use decorative icons inside coloured containers.
  Functional icon buttons are allowed.
- No gradients, glassmorphism, floating navigation islands, excessive
  rounding, generic bento grids, decorative graphs or statistic tiles.
- No unnecessary cards, cards within cards, shadows, badges, emoji icons,
  marketing headlines, hero sections on the map or decorative animations.
- Prefer flat layouts, typography, spacing, dividers and real photography.
- Use the conventional five-tab navigation: Карта, Продукти, Добави,
  Поръчки, Профил. The orange add action is prominent.
- The map is the default screen. Selecting a province fits its bounds,
  highlights it and updates the results while preserving filters.
- Support retail and wholesale. Retail is the default; show advanced
  wholesale fields only when relevant. No arbitrary platform-wide
  maximum quantity restriction is proposed.
- Use universal accounts and automatic seller pages. Do not require
  separate farm setup. Keep listing creation fast, with three simple steps.
- Minimum touch targets 48 x 48; target WCAG AA, support text scaling,
  screen readers and reduced motion. Use dark text on orange buttons;
  never communicate important states through colour alone.
- Use natural Bulgarian interface language and Bulgarian number,
  currency (EUR), date and measurement formatting.
- Respect safe areas, different screen sizes and existing shared components.
- Prioritize usability; introduce no new visual pattern without a clear
  functional reason. The app should look professionally developed.
- Preserve compliance, privacy and eligibility gates. Do not hardcode
  commission rates or enable real payments based on design mockups.
```

### 10.14 Screen design implementation priorities

These are UI delivery priorities, not permission to accept real transactions or a replacement for the functional roadmap in Section 9.

| Priority | Screens / features |
|---|---|
| P0 — Essential | National and regional maps, producer map preview, product catalogue/details, navigation, listing creation, seller profile, authentication |
| P1 — High | Farmer dashboard, orders, checkout, seller compliance onboarding, filters, favourites, profile settings |
| P2 — Secondary | Notifications, reviews, messaging |
| P3 — Future | Advanced sales statistics |

Basic search and filters necessary for a working map/catalogue belong in the early discovery implementation; expanded filter controls can follow. Legal eligibility, operator approval and any required payment infrastructure are mandatory before commercial launch regardless of UI priority. Prototype screens must use fictional inventory, simulated orders and explicitly simulated fees where relevant.

### 10.15 Design acceptance checklist

- Cream `#F8F2E4` is dominant across screens; green is primary and orange is restrained; dark text is used on orange controls.
- No decorative icon tiles, gradients, glass effects, floating nav, generic dashboard charts or ornamental sections. Cards and shadows have a functional reason.
- All five tabs, map region zoom, retail-default filtering, wholesale support and three-step listing flow match this specification.
- Product information is photo-led and readable, forms have persistent labels, and seller tasks require minimal unnecessary input.
- Test small and larger mobile widths, safe areas, keyboard, text scaling, contrast, screen-reader labels, reduced motion, map/list navigation, denied permissions and empty/error/loading states.
- Shared theme/components supply consistent styling and Bulgarian formatting. No unapproved brand, commission, seller certification or legal/payment promise appears in production UI.
- Visual mockups are guidance, not accurate geography, binding product data or a substitute for these written requirements.

## 11. Open questions and reference sources

### Questions for Agri.BG and the team
| Topic | Question |
|---|---|
| Partnership | Can we access the producer network, promote the app, reuse accounts or relevant listings, and use Agri.BG branding? |
| Operator | Who owns and legally operates the marketplace, pays hosting/support costs, receives fees and handles complaints? |
| Compliance | Can Agri.BG help obtain written BFSA/ОДБХ guidance for garden surplus, category eligibility, registration and traceability? |
| Scope | Which legally eligible categories, advanced wholesale capabilities, locations and delivery options are in the first release? Bulgarian is the initial language; retail and wholesale are part of the design baseline. |
| Business model | Which pricing and payment arrangement actually works for small producers and customers? |
| Engineering | Confirm stack, current prototype status, ownership and team responsibilities before changes. |

### Source notes (checked 17 December 2026)
Public references support the research context, not a final legal or provider decision. Recheck before launch. The following links are retained so future project work can verify the underlying information.

[1] [Agri.BG homepage](https://agri.bg/)

[2] [Agro Borsa classifieds](https://agri.bg/agroborsa)

[3] [LocalStore.bg](https://localstore.bg/)

[4] [MapLibre React Native camera documentation](https://maplibre.org/maplibre-react-native/docs/components/camera/)

[5] [Bulgarian Food Act (consolidated text; Ciela)](https://www.ciela.net/svobodna-zona-darjaven-vestnik/document/2137203080/issue/7408/zakon-za-hranite)

[6] [Official administrative service no. 3181](https://iisda.government.bg/adm_services/services/service/7187)

[7] [Ordinance No. 12/2021 (distance food trading)](https://lex.caselaw.bg/akt/naredba-12-2021-11-18/)

[8] [Ordinance No. 26/2010 (consolidated text)](https://magistrat.bg/laws/ee593ae0c618)

[9] [Ministry of Agriculture: draft direct-supply ordinance, 13 October 2026](https://www.mzh.government.bg/bg/normativni-aktove/proekti-na-normativni-aktove/proekt-na-naredba-za-iziskvaniyata-za-direkt131026/)

[10] [EU Digital Services Act, Regulation (EU) 2022/2065](https://eur-lex.europa.eu/eli/reg/2022/2065)

[11] [DAC7 reporting context: European Commission 2026 staff working document](https://eur-lex.europa.eu/legal-content/DE/ALL/?uri=CELEX%3A52026SC0165)

[12] [Stripe Bulgaria standard pricing](https://stripe.com/en-bg/pricing)

[13] [Stripe Connect Bulgaria pricing](https://stripe.com/en-bg/connect/pricing)
