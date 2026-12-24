import boundaries from "./data/nuts2-boundaries.json";
import regions from "./data/regions.json";
import provinces from "../../mobile/src/data/bulgaria-provinces.json";
import { toShapes } from "./projection";
import type { Boundaries } from "./projection";
const provinceGeometry = {
  features: provinces.features.map((feature) => ({
    properties: feature.properties,
    geometry: { coordinates: feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates },
  })),
} as Boundaries;
export const geographies = {
  "NUTS 2": { regions, map: toShapes(boundaries) },
  ADM1: {
    regions: provinces.features.map(({ properties }) => ({ code: properties.code, name: properties.name, provinces: [], provinceNames: [] })).sort((a, b) => a.name.localeCompare(b.name, "bg")),
    map: toShapes(provinceGeometry),
  },
};
