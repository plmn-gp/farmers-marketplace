# Farmers Marketplace — mobile prototype

An independent mobile frontend for the Младите лидери project with Agri BG. The application name is provisional. No real businesses or transactions are represented.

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

Use [the project handoff](../PROJECT_CONTEXT.md) when pulling or pushing. Start a feature branch from the latest `main`. Check `git status` and coordinate changes with your teammate before creating follow-up branches. Run all mobile commands from `mobile/`; do not commit generated native directories, build outputs, credentials or nested Git metadata.
