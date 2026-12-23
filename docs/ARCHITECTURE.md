# Backend architecture | Местен пазар

21 December 2026 · Agreed with Dimitar, option by option. This replaces the "proposed, not selected" backend note in the product plan (section 11). No backend code exists yet; the mobile app still runs on the local fixtures.

## Decisions

| # | Topic | Choice | Why |
| --- | --- | --- | --- |
| 1 | Backend | **Supabase** (managed Postgres, Auth, Storage, Row Level Security) | Geo search is the core feature and PostGIS solves it directly. Auth and photo storage come ready. Plain Postgres keeps an exit route. Official client for Expo. |
| 2 | Database and geo | **PostGIS `geography(Point)` with a GiST index** | One query covers radius ("до 20 км"), province and visible map area, all of which the app already supports. |
| 2b | Location privacy | **Two locations per farm**: a private exact address and a public approximate point (settlement centre or rounded to ~1 km) | The plan requires protecting private locations. Only the approximate point is ever sent to the map. |
| 3 | Authentication | **Email + password** (with forgot-password flow), **Sign in with Google**, **Sign in with Apple** | Apple requires its own sign-in on iOS when Google is offered. Guest browsing stays; an account is only needed to sell, save favourites or send a request. |
| 4 | Accounts and producers | **One universal account; "Започни да продаваш" creates a farm** the user owns. Owners can invite members (family, co-op) | Matches the plan (no separate farmer role) and supports family farms. |
| 5 | Customer–producer contact | **Structured request** (product, quantity, fulfilment, time) with **Приеми / Откажи / Предложи промяна**, plus a **message thread inside each request**. Push notifications via Expo | Keeps phone numbers private and gives sellers the order list the plan describes. No payments. |
| 6 | Map tiles | **Self-hosted Protomaps extract of Bulgaria** (one PMTiles file), styled in the app palette. Province borders and counts stay as today | Owned, cheap, nobody can switch it off. Plugs into the existing `EXPO_PUBLIC_MAP_STYLE_URL` hook. |
| 7 | Hosting | **Supabase Cloud (EU; the project was created in Ireland, eu-west-1)**, map file on **Cloudflare R2** (no egress fees), landing page on **Vercel**, app built with **EAS Build** for Google Play and the App Store | Zero cost while developing, no servers to maintain, EU data residency. Supabase Pro (~25 $/month) when real users arrive. |

## Data model (first draft)

```
profiles          id (= auth user), display_name, avatar_path, created_at
farms             id, name, description, settlement, region_code (BG-01..BG-28),
                  public_point geography(Point)      -- approximate, shown on the map
                  sales ('retail' | 'wholesale' | 'both'), fulfilment options, created_at
farm_private      farm_id, exact_address, exact_point geography(Point), phone, show_phone
farm_members      farm_id, user_id, role ('owner' | 'member')
categories        id, name_bg, sort
listings          id, farm_id, category_id, title, description,
                  price_cents int, unit, min_quantity, sales_mode,
                  availability ('available' | 'sold_out' | 'seasonal' | 'paused'),
                  confirmed_at, created_at          -- hidden when confirmed_at is older than ~30 days
listing_photos    id, listing_id, storage_path, sort, credit
favourites        user_id, listing_id
requests          id, listing_id, buyer_id, farm_id, quantity, fulfilment, preferred_time,
                  status ('pending' | 'accepted' | 'declined' | 'changed' | 'completed' | 'cancelled')
request_messages  id, request_id, sender_id, body, created_at
push_tokens       user_id, expo_token, platform
reports           id, reporter_id, target type and id, reason, created_at
```

Prices stay integer euro cents. Coordinates are longitude first, as in the app today.

## Access rules (Row Level Security)

- Anyone, including guests, can read farms (public fields only), active listings, photos and categories.
- Only farm members can create or edit that farm's listings and photos; only owners manage members.
- `farm_private` is readable by farm members, and by a buyer only while that buyer has an **accepted** request with the farm. The exact address then unlocks a "Навигирай" button (Google Maps or Waze); the phone shows only if `show_phone` is on.
- Requests and their messages are visible only to the buyer and the farm's members.
- Search returns only the matching listing, never unrelated products from the same farm.

## Search

A Postgres function (RPC) takes scope (country, province, radius around a point, or visible bounding box), category, sales mode and text, and returns matching listings with their farm's public point and distance. It replaces the fixture filtering in `mobile/src/lib/search.ts` behind the same interface, so map and catalogue components do not change.

## Map tiles

- Build a Bulgaria extract from the Protomaps daily planet build and upload it to R2 behind a public URL with range requests.
- Native: MapLibre Native supports `pmtiles://https://…` sources (Android SDK 11.7+/11.8+; the bundled React Native wrapper uses newer SDKs). Verify on a device.
- Web preview: register the `pmtiles` protocol with MapLibre GL JS once at startup.
- Keep the current offline province style as the fallback when the URL is unset or offline.
- Refresh the extract every few months.

## Open questions

- Who registers and pays for Supabase, Cloudflare, Apple (99 $/year) and Google Play (25 $ once): the operator question in the product plan.
- Exact stale-listing period and whether sellers get a reminder before hiding.
- Moderation of request messages and reports.
- Payments and fees stay out of scope until the team decides (plan section 9).

## Build order

1. Supabase project (eu-west-1), schema migrations in `supabase/migrations`, seed from the current fixtures.
2. Read path: search RPC and catalogue reads replace fixtures; the app keeps working for guests.
3. Auth screens (email/password, Google, Apple) and profile.
4. Farm creation, members and the three-step listing flow with photo upload.
5. Requests, message threads and push notifications.
6. Protomaps tiles on R2 and the branded map style.
