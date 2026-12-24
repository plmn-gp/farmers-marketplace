# Agri Data project handoff

[plmn-gp/farmers-marketplace](https://github.com/plmn-gp/farmers-marketplace) · Agri.bg · Code to grow

**Build the statistical atlas first.** Agri Data is a Bulgarian-language website where farmers, journalists, students, businesses and institutions can see where agricultural production is concentrated, compare regions and check the official source. Agri Map, a directory of participating producers and places to buy, comes later. The repository name reflects the earlier Местен пазар prototype by Младите лидери in Veliko Tarnovo.

The Agri.bg assignment *Agri_Data_Zadanie - code to grow.docx* sets the goals. The [current product plan](docs/AGRI_DATA_PLAN.md) includes the example, sources and release order, so teammates can work without a local copy of the Word file. The [architecture notes](docs/ARCHITECTURE.md) describe both applications. The [v0.3 plan](docs/AgriBG_Product_Plan_v0.3.md) is archived marketplace guidance.

## Where to start

1. Check git status and preserve local work. This publication is on feature/agri-data-website-expansion, based on feature/agri-data at 6e4c9ed. The original [PR #3](https://github.com/plmn-gp/farmers-marketplace/pull/3) remains open. Merge that base before the follow-up, or retarget the follow-up after the base merges. The latest fetched main is 02f3599.
2. Run `npm ci` and `npm run dev` at the root with a current Node.js LTS. Open [the atlas](http://localhost:3000/agri-data). The older marketplace landing page is still at `/`. The atlas needs no Expo, Supabase or GPS access. If development compilation stalls, try `npm run build` and `npm start`. The original cause on one teammate's machine is unresolved.
3. **Next task.** Complete physical Android and iOS testing and mobile integration. The atlas currently runs as a Next.js website and is not integrated into Expo. See [remaining work](docs/REMAINING_WORK.md).
4. Prioritise comparable historical changes, trends, source review, official boundary validation and production integration with Agri.bg. Hosting and the update schedule remain open. All seven themes have initial datasets.

## What the atlas does

- **Home and themes.** The atlas links to vegetables, fruit, field crops, vineyards, livestock, beekeeping and farm structure. Routes live under src/app/agri-data, with shared code in src/agri-data. Keep Bulgarian Agri.bg styling, Fira Sans and darker green for higher values. Default to six regions. Optional province detail stays behind a compact geographic control. Selection follows the region outline and suppresses the rectangular browser ring.
- **Data and functions.** Six annual themes cover 2019–2025. Farm structure covers 2020 and 2023. The optional orchard province survey has twelve groups and planted area for 2023 with preliminary status. Year and geography selection, map and table synchronisation, region comparison, CSV export and copied links work. Decimal yields and estimated holding counts retain appropriate precision. Shared definitions live in datasets.ts, selection.ts, geography.ts, statistics.ts and themes.ts. [Source coverage](docs/DATA_SOURCES.md) records source editions, import scripts and known differences. Calculated historical changes and trend charts remain open.
- **Acceptance example.** Домати → Производство → 2025 must show six NUTS 2 regions. Южен централен leads with **57 158 т** of **105 235 т** in Bulgaria, or **54,3%**. That is the total for five provinces together. Cite МЗХ № 468, table 3, page 3, published 31 March 2026. The PDF is under `src/agri-data/sources/` and the figures are in `data/vegetables-2025.json` under the same module.

## Rules for every dataset

- Preserve originals, source table, reference year, publication and import dates, status, units, scope and boundary version. Use official NUTS or ЕКАТТЕ codes. `scripts/build-regions.mjs` under `src/agri-data/` groups 28 bundled province outlines into six regions. Values come from the published table. Never assign regional figures to individual provinces.
- Keep the 2025 six-region layer separate from the four-region classification starting 1 January 2027. Compare years only across compatible geography, definitions, units and methods. Warn and withhold misleading comparisons.
- Show missing or confidential values as **„Няма публични данни“**. Keep true zeros. Name percentage denominators and use published totals. For averages show the national average. Tomato production includes greenhouses, but reported area and yield cover open fields. The bulletin leaves finality unstated.
- Keep official statistics separate from producer profiles, fixture data and listings. A future link may take readers to participating farms in a region without suggesting they represent all holdings.

## Remaining release work

[REMAINING_WORK.md](docs/REMAINING_WORK.md) tracks the release tasks. **Mobile testing and integration are required.** Test the atlas on physical Android and iOS devices and integrate it into the mobile experience. Also finish comparable historical changes, source and boundary validation, public deployment and Agri.bg integration.

## Agri Map work retained for stage 2

The [mobile roadmap](mobile/ROADMAP.md) covers search, profiles, producer confirmation, editorial approval, administration and outdated-profile reports. The current Supabase policy makes farm rows public immediately. Add approval controls and protect private contacts and addresses before publishing a directory. Transactions and fees remain outside these priorities.

- **Prototype.** `mobile/` is an Expo SDK 58 React Native app with MapLibre and Expo Router. `mobile/src/app/index.tsx` owns tabs and shared filters. The map scrolls away with results, expands on tap and closes on the map. Retain the compact count, dark green divider and warm white rows. Keep Inter, independent touch targets and integer euro cents for this app. The catalogue has retail and wholesale, session favourites and photo credits. Local fixtures include 35 fictional producers and 59 listings.
- **Backend.** `mobile/src/lib/use-market.ts` loads Supabase data with fixture fallback. `account.tsx`, `seller.tsx` and `listing-editor.tsx` in `mobile/src/components/` cover email accounts, farm creation, listing edits and up to four uploaded photos. The [development backend](supabase/README.md) includes PostGIS, membership, access policies, requests, messages and reminders. The app takes no payments.
- **Limitations.** Follow [mobile setup](mobile/README.md). Rebuild native clients for `expo-image-picker` and `expo-sqlite`. Signed-in farm creation and photo uploads still need end-to-end testing. Keep `EXPO_PUBLIC_EMAIL_CODES=false` until custom SMTP and code templates are enabled. The team reports confirmation links and team-only email delivery in development. Password reset is hidden. Google, Apple and push delivery remain pending.

## Publication follow-up

The branch was renamed to describe the implemented website expansion. The follow-up PR covers seven themes, historical statistics, map interactions, comparison, exports and sharing. Mobile testing and integration remain required as listed above. This publication follow-up changes the branch name and handoff only. The recorded application checks remain the evidence from the website implementation.

## Checks and collaboration

- At the root run `npm test`, `npm run lint -- src tests`, `npm run typecheck` and `npm run build` for web changes. The root `check` script omits atlas tests. For mobile changes run lint, typecheck and tests in `mobile/`.
- **Evidence for this publication.** All 18 root tests, web lint, TypeScript and the production build passed. Browser checks covered every theme, six-region defaults, provinces, historical years, selection, decimal values, CSV download and sharing. No physical-phone atlas checks or Expo integration have been completed. Earlier mobile lint/type checks and 31 mobile tests passed in a temporary copy with locked dependencies and generated Expo types. Those are historical checks, not verification of the new atlas on mobile.
- Follow [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md). Use the installed Next.js docs for site work and [mobile instructions](mobile/AGENTS.md) for Expo work. Check available skills first. Download and install missing skills relevant to the task from their publisher using the agent's skill installer. Read the relevant `SKILL.md` and skip duplicate installs.
- The repository's [design](.agents/skills/agri-design-system/SKILL.md), [map](.agents/skills/agri-map-development/SKILL.md), [marketplace](.agents/skills/marketplace-development/SKILL.md) and [mobile review](.agents/skills/mobile-quality-review/SKILL.md) skills cover stage 2. Open the linked files directly if needed. For Expo tasks, look for `expo-router`, `expo-native-ui` and `expo-dev-client` as appropriate.

## Git handoff for both agents

**After a successful pull**, read the updated root `PROJECT_CONTEXT.md`. This also applies when GitHub Desktop or a teammate performed the pull. **Before pushing**, update it with outgoing changes, decisions, checks, limitations and the next step. Preserve teammates' useful notes and commit the update with the work in the same push. Prepare it before handing off a manual push.

These are the only routine triggers. Skip context maintenance on ordinary edits, fetches and local commits. Keep personal paths, credentials and signing material out of this shareable file.
