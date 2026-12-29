# Agri Data and Farmers Marketplace project handoff

[plmn-gp/farmers-marketplace](https://github.com/plmn-gp/farmers-marketplace) · Agri.bg · Code to grow

**Build the statistical atlas first.** Agri Data is a Bulgarian-language website where farmers, journalists, students, businesses and institutions can see where agricultural production is concentrated, compare regions and check the official source. Farmers Marketplace, a directory of participating producers and places to buy, comes later. The repository name reflects the earlier Местен пазар prototype by Младите лидери in Veliko Tarnovo.

The Agri.bg assignment *Agri_Data_Zadanie - code to grow.docx* sets the goals. The [current product plan](docs/AGRI_DATA_PLAN.md) includes the example, sources and release order, so teammates can work without a local copy of the Word file. The [architecture notes](docs/ARCHITECTURE.md) describe both applications. The [v0.3 plan](docs/FARMERS_MARKETPLACE_PLAN_v0.3.md) is archived marketplace guidance.

## Product names and repository layout

Agri Data is the agricultural statistics website. Farmers Marketplace is the mobile farmers marketplace, also called Местен пазар in its Bulgarian UI. Agri Map is an older name for the mobile directory and is not a third product. The root npm package is agri-data-web; mobile/package.json identifies farmers-marketplace-mobile. Website routes and shared code remain in src/app/ and src/agri-data/. The mobile application remains in mobile/ and its backend in supabase/. The GitHub repository and local clone can still be named farmers-marketplace without changing which product a file belongs to.

Read [the naming map](docs/PROJECT_NAMING.md) for directory ownership, retained account identifiers and optional owner-side renames. The archived marketplace proposal is now docs/FARMERS_MARKETPLACE_PLAN_v0.3.md. The shared atlas map component is now src/agri-data/comparison-map.tsx. Standard framework filenames and original data/source filenames remain descriptive within their directories. Do not infer that the root package runs the marketplace because of the historical GitHub name.

This naming clarification explicitly updates this handoff at the owner's request. Continue reading context after pulls and updating it before pushes. No GitHub, Expo or local clone rename has been performed. Render deployment remains pending. Naming validation passed all 26 website tests, website lint, production build with TypeScript, and mobile lint/typecheck. The renamed comparison component preserves its contents, and both package locks match their manifests.

## Where to start

Hosting fix: the root page redirects to `/agri-data` so the Vercel domain opens the statistical atlas. Production build and TypeScript checks passed. The existing Vercel project is `code-to-grow1/agri-data`, connected to this repository's `main` branch, with repository root `.`, `npm ci` and `npm run build`. Production domain is https://agri-data-seven.vercel.app. Verify the live redirect after deployment.

1. Check git status and preserve local work. PRs #3–#6 and the naming clarification are published on main. Compact ranking labels and complete yellow selection outlines are included.
2. Run `npm ci` and `npm run dev` at the root with a current Node.js LTS. Open [the atlas](http://localhost:3000/agri-data). The main `/` address now redirects to `/agri-data`, replacing the old marketplace placeholder that appeared on the hosted website. Keep the existing atlas URLs working. The atlas needs no Expo, Supabase or GPS access. If development compilation stalls, try `npm run build` and `npm start`. The original cause on one teammate's machine is unresolved.
3. **Next task.** Complete physical Android and iOS testing and mobile integration. The atlas currently runs as a Next.js website and is not integrated into Expo. See [remaining work](docs/REMAINING_WORK.md).
4. Prioritise longer-term trend charts, remaining publisher questions, official boundary validation and production integration with Agri.bg. Hosting and the update schedule remain open. All seven themes have initial datasets.

## What the atlas does

- **Home and themes.** The atlas links to vegetables, fruit, field crops, vineyards, livestock, beekeeping and farm structure. Routes live under src/app/agri-data, with shared code in src/agri-data. Keep Bulgarian Agri.bg styling, Fira Sans and darker green for higher values. Default to six regions. Optional province detail stays behind a compact geographic control. Selection follows the region outline and suppresses the rectangular browser ring.
- **Data and functions.** Six annual themes cover 2019–2025. Farm structure covers 2020 and 2023. The optional orchard province survey has twelve groups and planted area for 2023 with preliminary status. Year and geography selection, map and table synchronisation, region comparison, CSV export and copied links work. Decimal yields and estimated holding counts retain appropriate precision. Shared definitions live in datasets.ts, selection.ts, geography.ts, statistics.ts and themes.ts. [Source coverage](docs/DATA_SOURCES.md) records source editions, import scripts and known differences. Animated year comparisons, absolute/percentage differences and regional ranks now work across all seven themes. Longer-term trend charts remain open.
- **Acceptance example.** Домати → Производство → 2025 must show six NUTS 2 regions. Южен централен leads with **57 158 т** of **105 235 т** in Bulgaria, or **54,3%**. That is the total for five provinces together. Cite МЗХ № 468, table 3, page 3, published 31 March 2026. The PDF is under `src/agri-data/sources/` and the figures are in `data/vegetables-2025.json` under the same module.

## Rules for every dataset

- Preserve originals, source table, reference year, publication and import dates, status, units, scope and boundary version. Use official NUTS or ЕКАТТЕ codes. `scripts/build-regions.mjs` under `src/agri-data/` groups 28 bundled province outlines into six regions. Values come from the published table. Never assign regional figures to individual provinces.
- Keep the 2025 six-region layer separate from the four-region classification starting 1 January 2027. Compare years only across compatible geography, definitions, units and methods. Warn and withhold misleading comparisons.
- Show missing or confidential values as **„Няма публични данни“**. Keep true zeros. Name percentage denominators and use published totals. For averages show the national average. Tomato production includes greenhouses, but reported area and yield cover open fields. The bulletin leaves finality unstated.
- Keep official statistics separate from producer profiles, fixture data and listings. A future link may take readers to participating farms in a region without suggesting they represent all holdings.

## Remaining release work

[REMAINING_WORK.md](docs/REMAINING_WORK.md) tracks the release tasks. **Mobile testing and integration are required.** Test the atlas on physical Android and iOS devices and integrate it into the mobile experience. Also finish comparable historical changes, source and boundary validation, public deployment and Agri.bg integration.

## Farmers Marketplace work retained for stage 2

The [mobile roadmap](mobile/ROADMAP.md) covers search, profiles, producer confirmation, editorial approval, administration and outdated-profile reports. The current Supabase policy makes farm rows public immediately. Add approval controls and protect private contacts and addresses before publishing a directory. Transactions and fees remain outside these priorities.

- **Prototype.** `mobile/` is an Expo SDK 58 React Native app with MapLibre and Expo Router. `mobile/src/app/index.tsx` owns tabs and shared filters. The map scrolls away with results, expands on tap and closes on the map. Retain the compact count, dark green divider and warm white rows. Keep Inter, independent touch targets and integer euro cents for this app. The catalogue has retail and wholesale, session favourites and photo credits. Local fixtures include 35 fictional producers and 59 listings.
- **Backend.** `mobile/src/lib/use-market.ts` loads Supabase data with fixture fallback. `account.tsx`, `seller.tsx` and `listing-editor.tsx` in `mobile/src/components/` cover email accounts, farm creation, listing edits and up to four uploaded photos. The [development backend](supabase/README.md) includes PostGIS, membership, access policies, requests, messages and reminders. The app takes no payments.
- **Limitations.** Follow [mobile setup](mobile/README.md). Rebuild native clients for `expo-image-picker` and `expo-sqlite`. Signed-in farm creation and photo uploads still need end-to-end testing. Keep `EXPO_PUBLIC_EMAIL_CODES=false` until custom SMTP and code templates are enabled. The team reports confirmation links and team-only email delivery in development. Password reset is hidden. Google, Apple and push delivery remain pending.

## Latest refinement — ranking labels and map outlines

- Ranking labels use compact metric-first wording, such as **Производство · 2-ро място**, throughout summaries and both comparison modes. Removed the visible “with published data” phrasing and denominator; ranking calculations and handling of ties/missing values are unchanged. Bulgarian ordinal endings are covered by regression tests.
- The large map draws a separate yellow selected outline after all region fills. Neighbouring shapes no longer paint over shared selected borders. The overlay ignores pointer events and is hidden during comparison animations. Browser checks confirmed North-West and North-Central selections.
- Validation: 26 tests, web lint, typecheck and production build pass. No dataset or dependency changes in this refinement. Physical-phone testing and Expo integration remain required.

## Latest implementation — 26 December 2026

- **Source audit.** All 45 datasets received structural checks; 181 national crop observations were compared with a retained Eurostat snapshot. Corrected 2019 BG34 bee colonies from 158,601 to 168,601 using original bulletin 368. Eight field-crop differences trace to an earlier preliminary release. Twelve grape differences are qualified by vineyard versus all-grape coverage; individual wine/table allocation remains unconfirmed. Two fruit differences still need publisher clarification. Reader notes, retained originals and repeatable importers preserve the decisions. See docs/DATA_AUDIT_2026-12-26.md and src/agri-data/audits/.
- **Map comparisons.** The controls clearly identify Region A/B and Year A/B. The original SVG region paths translate and scale from the country map into a box-free comparison layout. Year mode shrinks the region to a silhouette and reveals a two-bar graph. Reduced-motion preferences are respected. The selected outline is always yellow; the summary card stays separate.
- **Metrics and ranks.** No new top-level indicators were added. Comparison tables show all compatible existing metrics, absolute and percentage differences, and country shares for totals. Clicking a metric updates the visualisation. Ranks appear in summaries and comparisons; ties share competition rank (1,1,3), missing values stay unranked, and ranks refer only to published observations.
- **Coverage safeguards.** Year comparisons support every theme and available crop/metric with matching geography, boundary edition and display units. Source-unit factors normalise livestock thousands versus heads. Cross-2025 silage-maize comparisons are blocked because 2025 includes energy use; melon-production comparisons crossing 2025 are blocked because greenhouse coverage differs. Missing crops or measures are excluded. Province data still has only 2023, so year comparison is unavailable. Never fabricate oblast production from regional totals.
- **Validation.** 25 root tests, web lint and typecheck pass. Browser checks exercised both comparison modes, both year selectors, multi-metric selection, livestock conversions and 2020/2023 farm structure. Original imports were reproduced in isolation after the source correction. The final production build passes for all routes. Physical-phone testing and Expo integration remain outstanding.

## Checks and collaboration

- At the root run `npm test`, `npm run lint -- src tests`, `npm run typecheck` and `npm run build` for web changes. The root `check` script omits atlas tests. For mobile changes run lint, typecheck and tests in `mobile/`.
- **Evidence for this publication.** The earlier publication passed 18 root tests and its production build. The current follow-up passes 25 tests, web lint and typecheck; see the latest validation entry above for its production build. Browser checks covered every theme, six-region defaults, provinces, historical years, selection, decimal values, CSV download and sharing. No physical-phone atlas checks or Expo integration have been completed. Earlier mobile lint/type checks and 31 mobile tests passed in a temporary copy with locked dependencies and generated Expo types. Those are historical checks, not verification of the new atlas on mobile.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md). Use the installed Next.js docs for site work and [mobile instructions](mobile/AGENTS.md) for Expo work. Check available skills first. Download and install missing skills relevant to the task from their publisher using the agent's skill installer. Read the relevant `SKILL.md` and skip duplicate installs.
- The repository's [design](.agents/skills/agri-design-system/SKILL.md), [map](.agents/skills/agri-map-development/SKILL.md), [marketplace](.agents/skills/marketplace-development/SKILL.md) and [mobile review](.agents/skills/mobile-quality-review/SKILL.md) skills cover stage 2. Open the linked files directly if needed. For Expo tasks, look for `expo-router`, `expo-native-ui` and `expo-dev-client` as appropriate.

## Git handoff for both agents

**After a successful pull**, read the updated root `PROJECT_CONTEXT.md`. This also applies when GitHub Desktop or a teammate performed the pull. **Before pushing**, update it with outgoing changes, decisions, checks, limitations and the next step. Preserve teammates' useful notes and commit the update with the work in the same push. Prepare it before handing off a manual push.

These are the only routine triggers. Skip context maintenance on ordinary edits, fetches and local commits. Keep personal paths, credentials and signing material out of this shareable file.

## Latest mobile update — 29 December 2026

- Configured Supabase browsing now starts with an empty catalogue and a loading message. Failed requests show a Bulgarian retry action. Fictional fixtures are used only when Supabase is not configured.
- Map headings, the expanded results sheet, catalogue and producer profile headings label bundled examples according to the active data source. The results sheet applies its browser touch-action style only on web.
- Validation passed mobile ESLint, TypeScript and all 31 tests. A fresh x86_64 Android development APK built successfully and installed on the API 35 AgriData_Pixel emulator. Metro bundled successfully.
- Emulator acceptance remains incomplete. Android repeatedly displayed a System UI unresponsive dialog, preventing reliable screen and gesture checks. Physical Android and iOS checks and signed-in seller/photo-upload testing remain outstanding.
- Local Windows native builds required shorter CMake staging paths and a temporary drive mapping to avoid Ninja path-length failures. Generated native directories, local build adjustments and emulator screenshots are excluded from this publication. No dependency or backend schema changes are included.
- Next steps are to stabilize the emulator and complete discovery/navigation/accessibility checks, improve manual settlement search, and design producer confirmation, editorial approval and public contact permissions before a public directory release.
