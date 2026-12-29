# Remaining release work

The atlas has seven initial themes. Six annual themes cover 2019–2025. Farm structure covers 2020 and 2023. The optional province view covers planted orchard area in 2023. The default is six NUTS 2 regions.

## Mobile testing and integration required

- Test on physical Android Chrome and iOS Safari. Cover border taps, scrolling, dropdowns, text scaling, orientation, slow connections, downloads, link copying, back navigation and saved links. Record device, OS, browser and results.
- Test keyboard navigation and screen readers. Selection must match the details and table. Every value must be available without relying on colour.
- Integrate Agri Data with the mobile experience. The atlas currently runs in Next.js. The Expo app still contains the separate producer prototype. Choose and implement the entry point, rendering approach, navigation and shared data or links. Verify the integration on Android and iOS.
- Rebuild Expo development clients when native dependencies change. Check the emulator and physical devices. Keep official statistics separate from producer records.
- Exercise the existing mobile farm creation, listing editor and photo uploads with an authorised signed-in test account. Those flows still need end-to-end verification.

## Data and comparisons

- Review imports and source discrepancy notes with Agri.bg. The 26 December audit traced eight field-crop comparisons to earlier estimates and qualified twelve grape comparisons by coverage. Two 2023 fruit differences and the Eurostat wine/table allocation still need publisher clarification; see DATA_AUDIT_2026-12-26.md. Validate the simplified boundaries against the matching official NSI edition.
- Build year-over-year comparisons and trends only after checking geography, population, units and methods. Year and region comparisons now cover all seven themes, with all available metrics, changes, shares and regional ranks. Known 2025 silage-maize and melon-production scope breaks are excluded. Province data still has only one year. Longer trend charts and further source comparability review remain open.
- Expand coverage where useful. Poultry, organic agriculture, farm specialisation and size classes remain outside the initial data pages.
- Add smaller geographic levels only when an official source publishes matching figures. Review the later final 2023 orchard release before replacing the current preliminary province survey.
- Define source ownership, update schedules and a corrections process. Current imports are bundled snapshots.

## Public website and partner integration

- Agree on hosting ownership, the public address and deployment. Publishing to GitHub does not deploy the site.
- Integrate the atlas with Agri.bg navigation or embedding, confirm branding and attribution, and test deployed links.
- Check production performance, accessibility and metadata. Investigate the development compilation delay if it recurs.
- Extend automated browser coverage for filters, saved links, map and table synchronisation, CSV downloads and mobile layouts.

## Farmers Marketplace later stage

Follow [the mobile roadmap](../mobile/ROADMAP.md). Producer confirmation, editorial approval, moderation and stale-profile reports are required before a public directory. The current development policy makes farm rows public immediately. SMTP, Google and Apple sign-in, push delivery and signed-in mobile verification remain open. Orders, payments and fees require separate prioritisation.

Agreed with the owner for requests and chat (28 December 2026), still to build or decide before release:

- **The app on `main` cannot create farms against the hosted project.** The hosted database already has the requests and chat migrations, which require a settlement and dropped `farm_private.show_phone`. Farm creation works only from `feature/requests-chat` until it is merged. All 35 hosted farms are seed data from 21 December, so no real farm was approved without contact details.
- **Team-only farm columns are readable by guests.** `approved_by`, `hidden_by`, `address_check` and `review_requested_at` come back with public farm rows. Move them behind a column grant or a view.
- **Buyers lose the farm name if a farm is hidden.** Past requests show no farm name after the team hides it. Copy the name onto the request when it is sent.
- **Phone check by SMS code.** Only the email is verified today. Phone verification must come before a public release.
- **Automatic address check (Google), now in scope.** Runs before manual approval of new farms, with the API key kept on the server. Needs a Google Cloud account, key and possibly billing from the owner, with the steps and price shown to him first.
- **Farm approval.** New farms stay visible only to their members and the team until Dimitar or Plamen approves them (needs a team role). Marked by the owner for a further check.
- **Lawyer's review of the terms** before release, including that the app is not responsible for what people share in the chat.

## Verified for this publication

All 18 root tests, web lint, TypeScript and the production build passed. Browser checks exercised all seven themes, six-region defaults, optional provinces, historical years, keyboard selection, decimal yields, CSV download and link sharing. Physical Android and iOS atlas tests and mobile integration remain open.

[DATA_SOURCES.md](DATA_SOURCES.md) records retained source files, import scripts, coverage and known edition differences.
