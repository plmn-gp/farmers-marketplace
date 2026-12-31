# Farmers Marketplace mobile prototype

This is the existing Expo marketplace prototype for the later [producer directory](ROADMAP.md). The [Agri Data website](../README.md) is the current priority. Run the website from the repository root. The instructions below are for the mobile app only.

## Android development build (recommended, no Android Studio)

Use a shared Expo project that your team controls. Create a free account at https://expo.dev/signup if needed.

1. Open the cloned repository in Rider. Start from the latest main branch, then enter the mobile app folder:

```powershell
git fetch origin
git switch main
git pull --ff-only origin main
cd mobile
npm ci
```

If you are already in the `mobile` directory on the updated branch, skip the Git commands and run `npm ci`.

2. Sign in to your Expo account and request a development APK:

```powershell
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile development
```

On the first build, EAS will guide you through creating or linking the Expo project and Android signing credentials. Select the intended team-owned project/account, and let EAS generate a new Android keystore if this is the first build for the project. Do not share passwords, API tokens or signing keys in Git. If EAS adds a project identifier to `app.json`, review and commit that non-secret identifier on the feature branch so your teammate uses the same Expo project. Check your account's free build allowance before upgrading or accepting any paid service.

3. When the cloud build finishes, open its installation link on your Android phone and install the APK. Only install your team's build; if Android asks for permission, allow installation from the browser temporarily and disable that permission after installation. Keep the installation link within your team.

4. Connect your phone and computer to the same Wi-Fi network. In Rider, from `mobile/`, start the development server:

```powershell
npx expo start --dev-client
```

Open the installed Farmers Marketplace development app and scan the development server QR code. Allow Node.js on trusted private networks if Windows Firewall prompts you. JS/TS and UI changes normally reload without rebuilding the APK. Rebuild if native libraries or native configuration change.

Standard Expo Go cannot load this project's MapLibre native module. The development APK is its replacement for this project. The Android emulator/local SDK setup below is optional.

## Optional: build locally in Rider (Windows / Android)

1. Open the cloned repository in Rider. From the repository root, enter the mobile directory and install its dependencies:

```powershell
cd mobile
npm ci
npm run typecheck
npm test
```

2. Install Android Studio (Android SDK, emulator or connected Android device with USB debugging) and set up the Expo Android environment: https://docs.expo.dev/get-started/set-up-your-environment/.
3. Install and run a native development build:

```powershell
npm run android:local
```

Subsequent development sessions:

```powershell
npx expo start --dev-client
```

MapLibre contains native libraries, so the standard Expo Go app cannot run the map. iOS requires a macOS/Xcode environment or a configured Expo cloud development build. Earlier Android emulator checks used an older binary. Rebuild after adding `expo-image-picker` and `expo-sqlite`.

On Windows, if Ninja reports a 260-character path error, try a short checkout and a short native build directory. The working Pixel emulator build used a machine-local Gradle override shortening CMake staging paths and setting `CMAKE_OBJECT_PATH_MAX=245` for the app. Keep that override and generated files out of commits.

## Browser smoke test

```powershell
npm run web
```

This previews the Expo app using MapLibre GL JS. Native and web previews share province boundaries and the same marketplace data source. The Next.js statistical atlas runs separately.

## What works in the prototype

- 28 selectable Bulgarian provinces with locally bundled geographical boundaries.
- Click a province or choose it from the selector to filter listings; tap it again to clear.
- One Разгледай screen shares search, location and filters between Ферми and Продукти. The compact map supports pan, pinch and zoom buttons; only its expand button opens the full map. Scroll the farm/product results outside the map. Camera position and zoom stay in place when switching views, selecting a farm or expanding/collapsing the map.
- Farms use separate warm white cards with green borders, bold names, landscape product previews and catalogue links. The compact map occupies roughly one-third of the screen and uses separated farm clusters at both map sizes. Profile shows guest guidance without a configured backend, loading feedback and a retry action when session loading fails. Product cards link to the farm catalogue, with return navigation to the previous screen.
- Любими keeps separate session lists for farms and products. Заявки and seller tools keep their existing behavior.
- Product search, category filters and matching map markers.
- Open product details and farmer profiles from the catalogue and map.
- Clear filters, show all of Bulgaria, empty-result states.

The default map uses our green landscape style with real forests, roads, rivers and Bulgarian town labels. Vector tiles and fonts load from [OpenFreeMap](https://openfreemap.org/quick_start/), with data from OpenStreetMap and OpenMapTiles. No account or API key is required. Internet access is needed for this detail. MapLibre keeps the source attribution control available. Province borders use one bundled dataset with shared edges drawn once; the online style does not add a competing boundary layer. If initial map resources fail or do not load within 15 seconds, the app uses the bundled, simplified Natural Earth/geoBoundaries map and labels it „Опростена карта“. Province selection, farm markers and the accessible results list still work. No offline tile downloads are implemented. An optional `EXPO_PUBLIC_MAP_STYLE_URL` still overrides the default style. Public Expo environment variables are visible to clients; never put privileged credentials there.

## Discovery browser check

With the Expo web server running on port 8082 and root development dependencies installed, run `node mobile/scripts/test-discovery-browser.mjs` from the repository root. This checks shared search, favourites, farm/product navigation, expanded-map switching, scroll restoration and narrow/wide layouts using bundled fixtures. Screenshots are written under `.scratch/explore-review/`. Set `EXPO_TEST_URL` for another server. Run `node mobile/scripts/test-map-browser.mjs` to check compact-map drag, wheel/pinch zoom, real vector tiles, Cyrillic labels, selected markers and the bundled fallback when the map provider is unavailable. This second check needs internet access. Physical Android and iOS checks remain separate.

## Data and APIs

- `src/data/farmers.ts` supplies fictional fixtures when Supabase is not configured. When configured, `src/lib/use-market.ts` loads farms and listings from Supabase and shows a retry action if loading fails. It never substitutes fictional farms for a failed live request. Use `mobile/.env.example` for the public settings in `mobile/.env.local`. See the [backend notes](../supabase/README.md).
- `src/data/bulgaria-provinces.json`: simplified geoBoundaries/Wikimedia ADM1 boundaries, representing 2019, 28 provinces. The saved source metadata identifies the dataset licence as Public Domain. Names have been localised; polygon geometry was not edited. Source API: https://www.geoboundaries.org/api/current/gbOpen/BGR/ADM1/ . Full metadata is bundled in `src/data/geoboundaries-metadata.json`. Verify recency and data rights for production.
- `src/lib/search.ts`: deterministic filtering logic, separate from the renderer. `map-panel.native.tsx` uses MapLibre Native, `map-panel.web.tsx` uses MapLibre GL JS.

## Before public use

The [Farmers Marketplace roadmap](ROADMAP.md) covers producer confirmation, editorial approval, reporting, public contact permissions and device testing. The development database currently exposes farm profiles immediately. Keep this prototype separate from any public directory until the publication rules are in place.

## Git collaboration

Use [the project handoff](../PROJECT_CONTEXT.md) when pulling or pushing. Start a feature branch from the latest `main`. Check `git status` and coordinate changes with your teammate before creating follow-up branches. Run all mobile commands from `mobile/`; do not commit generated native directories, build outputs, credentials or nested Git metadata.

Compact map gestures take priority over list scrolling until all fingers lift. Android uses a TextureView so map controls composite correctly. Clusters update at half-zoom steps during gestures. The scope label always identifies the current results; after panning, the bordered viewport and search hint identify the prospective search area. Farm catalogue actions use a deep green footer.

With public Supabase settings in the ignored `mobile/.env.local`, open Профил → Вход или регистрация. Use Нямаш профил? Създай нов to register, then confirm the email before signing in. Confirmation delivery depends on the project email configuration. The backend-free preview retains its guest state.
