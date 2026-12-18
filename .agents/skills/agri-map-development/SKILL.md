---
name: agri-map-development
description: Use for AgriBG province selection, ArcGIS data, MapLibre rendering, camera movement, clustering, nearby search or map performance.
---

# agri map development

Read mobile/README.md, mobile/ROADMAP.md and plan §§2 and 10.5. Inspect mobile/src/components/map-panel.native.tsx and map-panel.web.tsx, shared discovery logic and bundled ADM1 metadata. Keep MapLibre renderers. For approved ArcGIS layers verify ownership, licensing, attribution, pagination, spatial reference and query limits. Normalize to longitude-first WGS84 GeoJSON with stable province IDs and validated Polygon/MultiPolygon rings. Test all 28 области including separate Sofia city and province. Keep restricted credentials server-side.

Count distinct eligible farms using the same filtered set as the list. Selecting a region highlights and automatically fits the entire geometry with measured header, safe area and sheet padding. Preserve filters, respect reduced motion and reset to Bulgaria on back. Move from counts to clusters to individual markers with zoom. Open a preview before a profile. Separate taps from pan, pinch and sheet drag. Offer “Търси в тази зона” after manual movement.

Use viewport bounds, spatial indexes, minimal fields, cached geometry, debounced queries and stale-response cancellation. Confirm radius distances across borders. Request location only on demand, provide manual selection and an accessible list, publish approximate locations and exclude precise positions from logs and persistent cache. Test border taps, rapid selection, denied GPS, empty areas and dense marker sets on both renderers.
