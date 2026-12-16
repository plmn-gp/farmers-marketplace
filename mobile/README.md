# Farmers Marketplace — mobile prototype

An independent mobile frontend for the Младите лидери project with Agri BG. The application name is provisional. No real businesses or transactions are represented.

## Start in Rider (Windows / Android)

1. Place this `mobile/` directory inside your existing `farmers-marketplace` repository. Do not copy a nested `.git`, generated `android/`, `ios/` or `node_modules/` directory.
2. Open the repository in Rider. In its terminal:

```powershell
cd mobile
npm ci
npm run typecheck
npm test
```

3. Install Android Studio (Android SDK, emulator or connected Android device with USB debugging) and set up the Expo Android environment: https://docs.expo.dev/get-started/set-up-your-environment/.
4. Install and run a native development build:

```powershell
npm run android:local
```

Subsequent development sessions:

```powershell
npx expo start --dev-client
```

MapLibre contains native libraries, so the standard Expo Go app cannot run the map. iOS requires a macOS/Xcode environment or a configured Expo cloud development build. No native binary has been built or tested in this workspace.

## Browser smoke test

```powershell
npm run web
```

This uses MapLibre GL JS for a convenient browser preview; it is not the eventual Next.js website. Both native and web maps read the same province geometry and mock fixtures.

## What works in the prototype

- 28 selectable Bulgarian provinces with locally bundled geographical boundaries.
- Click a province or choose it from the selector to filter listings; tap it again to clear.
- Product search, category filters and matching map markers.
- Tap a listing or marker to open a fictional farmer profile.
- Clear filters, show all of Bulgaria, empty-result states.

The initial map is a boundary-only local style, not a road/navigation basemap. No external API key, account or paid map service is needed. If desired, copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_MAP_STYLE_URL` to a licensed and compatible map style URL. Public Expo environment variables are visible to clients; never use server credentials there. Configure attribution and production billing before launch.

## Data and APIs

- `src/data/farmers.ts`: fictional sample listings; approximate settlement coordinates, no personal contacts. Replace with a real data service when ready.
- `src/data/bulgaria-provinces.json`: simplified geoBoundaries/Wikimedia ADM1 boundaries, representing 2019, 28 provinces. The saved source metadata identifies the dataset licence as Public Domain. Names have been localised; polygon geometry was not edited. Source API: https://www.geoboundaries.org/api/current/gbOpen/BGR/ADM1/ . Full metadata is bundled in `src/data/geoboundaries-metadata.json`. Verify recency and data rights for production.
- `src/lib/search.ts`: deterministic filtering logic, separate from the renderer. `map-panel.native.tsx` uses MapLibre Native, `map-panel.web.tsx` uses MapLibre GL JS.

## Next steps after prototype

1. Verify on physical Android and iOS devices and configure production bundle identifiers and icons.
2. Connect an Agri BG-owned Supabase/PostgreSQL project; add RLS and proper user authentication before introducing real producers. A development project with fixtures is deliberately not a public marketplace.
3. Evaluate approved ArcGIS feature layers/REST services. Expose data as GeoJSON or normalise it server-side; add routing only as needed. Do not make school credentials the production service owner.
4. Decide on a production map provider and configure attribution and request budgets.

## Git collaboration

From the existing repository root, confirm `git status` is clean and the current branch is appropriate, then use a new branch `setup/mobile-app` (or another agreed branch). Add only `mobile/`, commit and push. Open a PR; do not overwrite existing Next.js files. The archive intentionally contains no nested Git metadata.
