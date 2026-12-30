import type { StyleSpecification, FillLayerSpecification, LineLayerSpecification } from 'maplibre-gl';

// Our own style for the OpenMapTiles schema. Geography comes from OpenStreetMap via OpenFreeMap.
// Public tiles need no key. Keep the bundled fallback for failed or unavailable network resources.
export const landscapeStyle = {
  version: 8,
  name: 'Местен пазар · зелена карта',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { landscape: { type: 'vector', url: 'https://tiles.openfreemap.org/planet',
    attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a href="https://openmaptiles.org">© OpenMapTiles</a>' } },
  layers: [
    { id: 'land', type: 'background', paint: { 'background-color': '#D7E8C8' } },
    { id: 'fields', type: 'fill', source: 'landscape', 'source-layer': 'landuse',
      filter: ['match', ['get', 'class'], ['farmland', 'farm', 'orchard', 'vineyard'], true, false],
      paint: { 'fill-color': '#E2EDCF', 'fill-opacity': 0.8 } },
    { id: 'meadows', type: 'fill', source: 'landscape', 'source-layer': 'landcover',
      filter: ['match', ['get', 'class'], ['grass', 'scrub'], true, false],
      paint: { 'fill-color': '#C3DFA9', 'fill-opacity': 0.65 } },
    { id: 'forests', type: 'fill', source: 'landscape', 'source-layer': 'landcover',
      filter: ['==', ['get', 'class'], 'wood'], paint: { 'fill-color': '#AACE91', 'fill-opacity': 0.8 } },
    { id: 'parks', type: 'fill', source: 'landscape', 'source-layer': 'park',
      paint: { 'fill-color': '#B9D99F', 'fill-opacity': 0.4 } },
    { id: 'settlements', type: 'fill', source: 'landscape', 'source-layer': 'landuse',
      filter: ['match', ['get', 'class'], ['residential', 'suburb', 'neighbourhood'], true, false],
      paint: { 'fill-color': '#DFE7CF', 'fill-opacity': 0.65 } },
    { id: 'lakes', type: 'fill', source: 'landscape', 'source-layer': 'water',
      paint: { 'fill-color': '#91CAD8' } },
    { id: 'rivers', type: 'line', source: 'landscape', 'source-layer': 'waterway',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#73B6CE', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.8, 10, 1.5, 15, 3] } },
    { id: 'local-roads', type: 'line', source: 'landscape', 'source-layer': 'transportation', minzoom: 8,
      filter: ['match', ['get', 'class'], ['minor', 'tertiary', 'secondary', 'service'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#FFFEF8', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.8, 12, 1.8, 15, 4], 'line-opacity': 0.9 } },
    { id: 'main-roads', type: 'line', source: 'landscape', 'source-layer': 'transportation',
      filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], true, false],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#FFFFFF', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.6, 8, 1.8, 11, 3, 15, 5] } },
    { id: 'town-labels', type: 'symbol', source: 'landscape', 'source-layer': 'place', minzoom: 7,
      filter: ['match', ['get', 'class'], ['town', 'village'], true, false],
      layout: { 'text-field': ['coalesce', ['get', 'name:bg'], ['get', 'name']],
        'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 11, 11, 14],
        'text-max-width': 8, 'text-padding': 6, 'text-offset': [0, -0.5], 'text-anchor': 'bottom' },
      paint: { 'text-color': '#253C26', 'text-halo-color': '#FAFFF2', 'text-halo-width': 1.6 } },
    { id: 'city-labels', type: 'symbol', source: 'landscape', 'source-layer': 'place', minzoom: 4,
      filter: ['==', ['get', 'class'], 'city'],
      layout: { 'text-field': ['coalesce', ['get', 'name:bg'], ['get', 'name']],
        'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 8, 14, 11, 16],
        'text-max-width': 8, 'text-padding': 8, 'text-offset': [0, -0.5], 'text-anchor': 'bottom' },
      paint: { 'text-color': '#203621', 'text-halo-color': '#FAFFF2', 'text-halo-width': 1.8 } },
  ],
} satisfies StyleSpecification;

// The selection overlay must leave roads, rivers and land cover visible.
export function regionFill(code: string) {
  return { 'fill-color': '#659653', 'fill-opacity': ['case', ['==', ['get', 'code'], code], 0.12, 0], 'fill-antialias': false } satisfies NonNullable<FillLayerSpecification['paint']>;
}
export function regionBorder(code: string) {
  return { 'line-color': ['case', ['in', code, ['get', 'codes']], '#38683D', '#84A47C'],
    'line-width': ['case', ['in', code, ['get', 'codes']], 1.8, 0.6],
    'line-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.6, 10, 0.3] } satisfies NonNullable<LineLayerSpecification['paint']>;
}
