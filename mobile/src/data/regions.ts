import type { FeatureCollection, Polygon, MultiPolygon } from 'geojson';
import provinceData from './bulgaria-provinces.json';
import { boundaryLines } from '../lib/interaction';

export type RegionProperties = { code: string; name: string; nameEn: string };
export const provinces = provinceData as FeatureCollection<Polygon | MultiPolygon, RegionProperties>;
export const provinceBorders = boundaryLines(provinces);
export const regions = provinces.features.map((feature) => feature.properties).sort((a, b) => a.name.localeCompare(b.name, 'bg'));

export function provinceBounds(code: string | null): [number, number, number, number] {
  const shape = provinces.features.find(f => f.properties.code === code)?.geometry;
  if (!shape) return [22.2, 41.22, 28.7, 44.25];
  const points = shape.type === 'Polygon' ? shape.coordinates.flat() : shape.coordinates.flat(2);
  const x = points.map(p => p[0]);
  const y = points.map(p => p[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
}
