import type { FeatureCollection, Polygon, MultiPolygon } from 'geojson';
import provinceData from './bulgaria-provinces.json';

export type RegionProperties = { code: string; name: string; nameEn: string };
export const provinces = provinceData as FeatureCollection<Polygon | MultiPolygon, RegionProperties>;
export const regions = provinces.features.map((feature) => feature.properties).sort((a, b) => a.name.localeCompare(b.name, 'bg'));
