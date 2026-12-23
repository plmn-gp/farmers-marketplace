# Farmers Marketplace | Project handoff

[plmn-gp/farmers-marketplace](https://github.com/plmn-gp/farmers-marketplace) · 23 December 2026

## How agents exchange context

- **On pull**, read the root `PROJECT_CONTEXT.md` after a successful pull, so you see the instructions and decisions that just arrived. If GitHub Desktop or a teammate performed the pull, read the updated copy when they hand you the checkout.
- **Before pushing**, update this file to reflect the outgoing work. Include decisions that affect future work, what works, what was checked, material limitations and the next step. Preserve teammates' useful changes. Commit the update with the work so it travels in the same push. For a manual push, prepare the update before handing back to the person pushing.
- These are the only routine triggers. Skip context maintenance on ordinary edits, local commits and fetches. Keep the document concise and safe to share. Leave out personal paths, credentials and signing material.

Use `git status -sb` to identify the checkout and preserve work in progress. Follow [CONTRIBUTING.md](CONTRIBUTING.md) for a feature branch and pull request. This handoff covers the map and catalogue changes developed on `feature/map-interactions`. Start new work from an updated `main`.

## What we are building

A Bulgarian marketplace for finding food from nearby producers, developed by Младите лидери in Veliko Tarnovo with Agri.BG. The working title is **Местен пазар**. A customer should be able to browse as a guest, find a producer without giving GPS access, compare products and see how to collect them. The planned seller experience lets a person offer goods from the same account without building a storefront.

The design reference is the [AgriBG product plan v0.3](docs/AgriBG_Product_Plan_v0.3.md), dated 17 December 2026. Sections 2 and 10 cover interaction and design, 10.5 the map, and 3 and 10.6 the catalogue and profiles. Use the latest team-approved plan if supplied. The following decisions include feedback since that draft.

## What works today

- **Discovery.** Open on the compact map of Bulgaria. Tapping anywhere on it expands the map. The close button belongs on the expanded map. The compact map scrolls away with the producer list. Keep the list available for people who prefer browsing without the map.
- **Map and search.** The 28 provinces include separate Sofia city and Sofia province. Count distinct matching producers. Support province, settlement and radius, and searching the visible area. Preserve search and filters between map and catalogue. A match for one product should not expose unrelated products from that farm.
- **Catalogue.** Retail is the default. The two-column grid shows square photos, prices, units, town or distance, and minimum quantities for wholesale. Compare prices within a common unit. Keep favourite taps independent from opening a listing. Details include a quantity calculator, seller link and photo credits.
- **Prototype limits.** The local fixtures contain 35 fictional producers and 59 listings across sales modes. Prices, dates, availability and fulfilment terms are examples. Favourites last for the session. Publishing and order management are placeholders. The app takes no orders or payments.

Use natural Bulgarian, Inter with Cyrillic support, and euro prices such as `2,50 €/кг`. Store prices in integer cents. The palette uses forest green `#245C3B`, cream `#FBF7EE`, sage `#DDE9D8` and restrained orange `#E98B32`. Keep the producer count compact. A dark green divider separates the cream map summary from warm white `#FFFEFA` farm rows. The team rejected a pale green list background. Prefer readable labels, flat layouts and distinct touch areas of at least 48 logical units. Check that dragging or scrolling never activates an adjacent control.

## Where to work

| Area | Starting point |
| --- | --- |
| Mobile app and Expo web preview | `mobile/` uses Expo SDK 58, React Native, TypeScript and Expo Router. `mobile/src/app/index.tsx` owns the tabs and shared state. |
| Map | `mobile/src/components/map-panel.native.tsx` and `map-panel.web.tsx` use MapLibre. Shared styling and markers live in `map-shared.tsx`. See `places.tsx` and `results-sheet.tsx` for location and results. |
| Data and interactions | Under `mobile/src/`, see `data/farmers.ts`, `data/regions.ts` and `lib/{search,discovery,interaction}.ts`. Coordinates use longitude first. The default map uses bundled data. |
| Catalogue | `mobile/src/lib/catalogue.ts` defines demo terms and sorting. `mobile/src/components/catalogue.tsx` renders the grid and details. Keep `mobile/assets/products/credits.json` with the photos. |
| Visual conventions | `mobile/src/theme.ts`, `components/touch.tsx` and `components/icons.native.tsx` under the same source tree. Native icons use raster assets for compatibility with older builds. |
| Agri Data (statistics site) | `src/app/agri-data/` holds the routes and `src/agri-data/` the data and map. See "Agri Data" below. |
| Public site | The root project is a separate Next.js 16 landing page at `src/app/page.tsx`. Run `npm ci` and `npm run dev` at the root for this site. |

## Agri Data

The Agri.bg assignment for the team "Code to grow" asks for a statistics map before the marketplace map. On 23 December 2026 Dimitar chose to build **Agri Data** first, as a website. The marketplace in `mobile/` is unchanged and becomes stage two (Agri Map).

- **Pages.** `/agri-data` is the home page: a crop picker in the headline, a clickable map and the list of themes. `/agri-data/zelenchuci` shows map, legend, table and source for 9 vegetable groups, with production, area and average yield for 2025. The crop and indicator live in the address (`?kultura=peppers&pokazatel=yield`), so an article can link to an exact map. The marketplace landing page at `/` is untouched.
- **Data.** `src/agri-data/data/vegetables-2025.json` keeps the figures as published in table 3 of Ministry of Agriculture bulletin 468; the original PDF is in `src/agri-data/sources/`. Values are converted only for display. Production includes greenhouses, while area and yield are open-field only, so do not combine them. The bulletin does not say whether the figures are final.
- **Rules from the assignment.** Never invent province values. Show missing or confidential data as "Няма публични данни", never as zero. Keep unit, source and boundary version with the data. NUTS 2 changes from six to four regions on 1 January 2027, so 2025 data stays on the six regions.
- **Map.** Plain SVG without a map library. `scripts/build-regions.mjs` merges the mobile app's 28 provinces into the six regions.
- **Design.** Colours and Fira Sans follow agri.bg, separately from the marketplace palette. Dimitar chose a single green scale, map above table on phones, one page per theme, three dropdowns and no base map. The intro shows the agri.bg leaf mark and fades. The dark green home page still awaits Dimitar's confirmation.
- **Checked.** 6 root tests (`npm test`), TypeScript, ESLint and `next build` pass. All 42 regional rows were compared with the PDF. Browser checks at phone and desktop widths. Not tried on a physical phone.
- **Known problem.** On Dimitar's PC `npm run dev` stayed on "Compiling /agri-data" for several minutes, cause unknown. `npm run build` followed by `npm start` works.
- **Next.** The other themes (field crops, fruit, vineyards, livestock, beekeeping, farm structure), more years and hosting.

## Getting a teammate running

Follow the applicable [root instructions](AGENTS.md) and [mobile instructions](mobile/AGENTS.md). Use the installed Next.js docs for site work and matching Expo SDK docs for native work. See the [mobile README](mobile/README.md) for development build options.

1. For the marketplace, run `npm ci` from `mobile/` with a compatible Node.js LTS and npm. Use `npm run web` for the Expo browser preview.
2. Use a development build for native MapLibre. Expo Go lacks this module. With an Android SDK, full JDK and running emulator, use `npm run android:local` for the first local build. With the development client already installed, use `npx expo start --dev-client`. Rebuild when native configuration or dependencies change.
3. On Windows, if Ninja reports a 260-character path error, try a short checkout and native build directory. The working Pixel build used a local Gradle override shortening CMake staging paths and setting `CMAKE_OBJECT_PATH_MAX=245` for the app. That override is machine-local. Keep generated native code and build outputs out of commits.
4. Mobile checks are `npm run typecheck`, `npm run lint` and `npm test` from `mobile/`. The root `npm run check` covers both apps after installing dependencies in both directories.

## Skills for the receiving agent

Check your installed skills and any `.agents/skills/` directories in the checkout. **Download and install missing skills needed for the current task** through your agent's skill installer using the publisher's documented source. Read the relevant `SKILL.md` before applying it. Skip skills already available.

- For Expo work, look for `expo-router`, `expo-native-ui` and `expo-dev-client` as needed. For interaction reviews, look for `accessibility` and `agent-device` where supported.
- The repository includes [design](.agents/skills/agri-design-system/SKILL.md), [map development](.agents/skills/agri-map-development/SKILL.md), [marketplace development](.agents/skills/marketplace-development/SKILL.md) and [mobile quality review](.agents/skills/mobile-quality-review/SKILL.md). If your agent does not discover these automatically, open the relevant linked file directly.

## What to verify and build next

The last development pass recorded 18 passing mobile tests, TypeScript and lint checks. A Pixel 8 Android emulator showed map expansion and collapse, two separate photo columns, retail and wholesale switching, saving a favourite and opening the correct product. The final producer heading, divider and warm white row adjustments still need a visual check. Physical Android and iOS checks remain open, particularly province borders, scrolling, accessibility and accidental taps.

**Backend architecture agreed (21 December 2026).** See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): Supabase in the EU with PostGIS, email/password plus Google and Apple sign-in, one account with optional farms that can have several members, structured requests with a message thread and the exact address unlocked only after acceptance, a self-hosted Protomaps map of Bulgaria on Cloudflare R2, and Vercel plus EAS Build for hosting. The first backend files are in [supabase/](supabase/README.md): schema and access-rule migrations, a seed generated from the fixtures and SQL behaviour checks. The hosted Supabase project `mestni-pazar` (EU, Ireland) has all migrations in `supabase/migrations` and the seed applied, and `supabase/tests/rls-checks.sql` passes there (it rolls back its test data). The database also covers farm invites, realtime request chat, a `notifications` inbox with daily stale-listing reminders, avatars and account deletion. The remaining advisor warnings are the three intended signed-in RPCs (`accept_farm_invite`, `delete_my_account`, `farm_contact`). Push delivery (Edge Function to Expo) and Google/Apple sign-in setup are not done yet. The mobile app has a Supabase client in `mobile/src/lib/supabase.ts` reading `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from `mobile/.env.local` (see `.env.example`); the map, catalogue, producer profiles and town picker now load farms and listings from Supabase through `lib/use-market.ts` (mapping in `lib/market.ts`, tested in `tests/market.test.mjs`) and show the bundled fixtures until the answer arrives or when offline. The Профил tab has an account panel (`components/account.tsx`): email and password sign-in and sign-up, email confirmation and password reset by 6-digit code, sign-out and account deletion. The hosted auth settings match `supabase/config.jsonc` (pushed 23 December 2026: 8-character passwords, 6-digit OTPs, app and local web redirect URLs). Supabase's Free plan refuses custom email templates without custom SMTP, so the Bulgarian code templates in `supabase/templates/` are parked (commented in the config) and the app runs with `EXPO_PUBLIC_EMAIL_CODES=false`: sign-up emails carry Supabase's default confirmation link (redirecting to the app scheme on phones) and password reset is hidden. After setting up SMTP, enable the templates, push the config and set the flag to true. Supabase's built-in email sender only reaches project team addresses; real users need custom SMTP. Google and Apple sign-in are not set up. The Добави tab (`components/seller.tsx`) asks guests to sign in, then shows "Започни да продаваш": farm name, settlement, description, sales mode, pickup/delivery/market, location by GPS (province detected from the bundled borders, public pin rounded to ~1 km, exact point kept private) or a manual province, and optional private address and phone. Signed-in sellers see their farms with their listings: "+ Нова обява" opens a three-step editor (`components/listing-editor.tsx`: product, category, description and up to 4 photos uploaded to the `listing-photos` bucket; unit, price in euro, minimum, wholesale; availability, delivery and a review), and each listing can be edited, confirmed (renews the 30-day visibility), paused or deleted. Uploaded photos show in the catalogue from Storage (`photoUrl`); photo picking needs `expo-image-picker`, so phones need a new development build. The farm form and listing editor have not been exercised end to end with a signed-in account yet. Phones keep the session through `expo-sqlite`; the web build uses the browser's localStorage (`lib/session-storage*.ts`). `expo-sqlite` was added for session storage, so native development builds must be rebuilt. Its build order starts with the Supabase project, migrations and a seed from the fixtures, then swaps the fixture search behind `lib/search.ts` without changing map or catalogue components.

Follow [mobile/ROADMAP.md](mobile/ROADMAP.md). Complete product and seller details next, including product information, collection preferences, persistent favourites and reporting. Then build an explicitly simulated request flow. Seller eligibility, payment processing, fees and operating responsibilities remain team decisions. Real accounts, live listings and a production data service are future work.
