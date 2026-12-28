// Seller onboarding helpers. Pure functions, so they are easy to test.
import type { Point } from './discovery';

export type Sales = 'retail' | 'wholesale' | 'both';
// A settlement from the server's list (GeoNames). Its centre is the farm's only public point.
export type Settlement = { id: number; name: string; municipality: string; region_code: string; is_town: boolean };

export type District = { id: string; name: string };

// Only Sofia, Plovdiv and Varna have official districts (GeoNames ids). Elsewhere the farm sits at the settlement centre.
export const DISTRICT_CITIES: Record<number, string> = { 727011: 'София', 728193: 'Пловдив', 726050: 'Варна' };
export const hasDistricts = (s: Settlement | null) => !!s && s.id in DISTRICT_CITIES;
// What buyers see as the farm's place: never the address.
export const placeName = (s: Settlement, d: District | null) => (d ? `${s.name}, р-н ${d.name}` : s.name);

export type FarmForm = {
  name: string; settlement: Settlement | null; district: District | null; description: string; sales: Sales;
  offersPickup: boolean; offersDelivery: boolean; deliveryKm: string; marketNote: string;
  exactPoint: Point | null; address: string; phone: string;
};

export const emptyFarm: FarmForm = {
  name: '', settlement: null, district: null, description: '', sales: 'retail', offersPickup: true, offersDelivery: false,
  deliveryKm: '10', marketNote: '', exactPoint: null, address: '', phone: '',
};

export function farmProblem(f: FarmForm): string | null {
  if (f.name.trim().length < 2) return 'Въведи име на фермата.';
  if (!f.settlement) return 'Избери населеното място от списъка.';
  if (hasDistricts(f.settlement) && !f.district) return 'Избери района.';
  if (!f.offersPickup && !f.offersDelivery && !f.marketNote.trim()) return 'Избери поне един начин за вземане на продукцията.';
  if (f.offersDelivery && !(Number(f.deliveryKm) >= 1 && Number(f.deliveryKm) <= 200)) return 'Радиусът за доставка е от 1 до 200 км.';
  return contactProblem(f.address, f.phone);
}

// The farm's private details: required, checked by the team, never shown to buyers by the app.
export function contactProblem(address: string, phone: string): string | null {
  if (address.trim().length < 5) return 'Въведи точния адрес на стопанството. Купувачите не го виждат.';
  if (!phone.trim()) return 'Въведи телефон за връзка. Купувачите не го виждат.';
  if (!/^\+?[0-9 ]{6,20}$/.test(phone.trim())) return 'Телефонът може да съдържа само цифри, интервали и +.';
  return null;
}

// Same-named villages are told apart by municipality and province.
export function settlementLabel(s: Settlement, provinceName: (code: string) => string): string {
  const province = provinceName(s.region_code);
  const parts = [s.municipality && s.municipality !== s.name ? `общ. ${s.municipality}` : '', province ? `обл. ${province}` : ''].filter(Boolean);
  return parts.length ? `${s.name} · ${parts.join(', ')}` : s.name;
}

export const ewkt = ([lng, lat]: Point) => `SRID=4326;POINT(${lng} ${lat})`;

type Ring = number[][];
type Geometry = { type: 'Polygon'; coordinates: Ring[] } | { type: 'MultiPolygon'; coordinates: Ring[][] };
type Feature = { properties: { code: string }; geometry: Geometry };

function inRing([x, y]: Point, ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
const inPolygon = (p: Point, rings: Ring[]) => inRing(p, rings[0]) && !rings.slice(1).some((hole) => inRing(p, hole));

// Which province a GPS point falls in, or null outside Bulgaria.
export function provinceAt(point: Point, features: Feature[]): string | null {
  for (const f of features) {
    const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    if (polygons.some((rings) => inPolygon(point, rings))) return f.properties.code;
  }
  return null;
}
