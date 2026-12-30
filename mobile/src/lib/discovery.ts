import type { Farmer } from '../data/farmers';

export type Point = [number, number];
export type Bounds = [number, number, number, number];
export type Scope =
  | { kind: 'country' }
  | { kind: 'region'; code: string }
  | { kind: 'near'; center: Point; name: string; radius: number }
  | { kind: 'area'; bounds: Bounds };

export function distance([lon,lat]: Point, [x,y]: Point) {
  const rad = Math.PI / 180;
  const h = Math.sin((y-lat)*rad/2)**2 + Math.cos(lat*rad)*Math.cos(y*rad)*Math.sin((x-lon)*rad/2)**2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1,h)));
}

export function radialBounds([lon,lat]: Point, km: number): Bounds {
  const dy=km/111, dx=dy/Math.max(0.01, Math.cos(lat*Math.PI/180));
  return [lon-dx,lat-dy,lon+dx,lat+dy];
}

export function within([x,y]: Point,[w,s,e,n]: Bounds) {
  return x>=w && x<=e && y>=s && y<=n;
}

export function inScope(matches: Farmer[], scope: Scope) {
  const unique = [...new Map(matches.filter(f=>f.active!==false).map(f=>[f.id,f])).values()];
  switch(scope.kind) {
    case 'region': return unique.filter(f=>f.regionCode===scope.code);
    case 'near': return unique.filter(f=>distance(scope.center,f.coordinates)<=scope.radius)
      .sort((a,b)=>distance(scope.center,a.coordinates)-distance(scope.center,b.coordinates));
    case 'area': return unique.filter(f=>within(f.coordinates,scope.bounds));
    default: return unique;
  }
}

export function countsByRegion(matches: Farmer[]) {
  const counts: Record<string,number>={};
  for (const f of inScope(matches,{kind:'country'})) counts[f.regionCode]=(counts[f.regionCode]??0)+1;
  return counts;
}

export function sellerCount(n:number) {
  return n===1?'1 производител':n+' производители';
}

// MapLibre uses a 512-pixel world at zoom zero. Test the actual square
// touch targets in projected pixels, including diagonal overlaps.
function overlaps(a: Point, b: Point, zoom: number) {
  const scale = 512 * 2 ** zoom / (2 * Math.PI);
  const radians = Math.PI / 180;
  if (Math.abs(a[0] - b[0]) * radians * scale >= 48) return false;
  const mercator = (lat: number) => Math.asinh(Math.tan(lat * radians));
  return Math.abs(mercator(a[1]) - mercator(b[1])) * scale < 48;
}

export function groupSellers(sellers: Farmer[], zoom: number) {
  const groups: { center: Point; members: Farmer[] }[] = [];
  for (const farmer of sellers) {
    let center = farmer.coordinates;
    const members = [farmer];
    // Merging shifts the centroid. Recheck that it hasn't covered another control.
    let index = groups.findIndex(g => overlaps(g.center, center, zoom));
    while (index >= 0) {
      const [other] = groups.splice(index, 1);
      const ratio = other.members.length / (members.length + other.members.length);
      center = center.map((v, i) => v + (other.center[i] - v) * ratio) as Point;
      members.push(...other.members);
      index = groups.findIndex(g => overlaps(g.center, center, zoom));
    }
    groups.push({center, members});
  }
  return groups;
}

// Farms share a point when they are in the same settlement; zooming in never separates them,
// so the map lists them instead.
export function samePlace(members: { coordinates: Point }[]): boolean {
  const [x, y] = members[0].coordinates;
  return members.every((m) => Math.abs(m.coordinates[0] - x) < 1e-6 && Math.abs(m.coordinates[1] - y) < 1e-6);
}
export function placeBounds([x, y]: Point): Bounds {
  return [x - 0.002, y - 0.002, x + 0.002, y + 0.002];
}

// The order of producers in the market: nearest first around a chosen place,
// otherwise the ones whose offers were confirmed most recently.
export function sellerOrder(sellers: Farmer[], offers: { seller: Farmer; updated: number }[], scope: Scope) {
  if (scope.kind === 'near') {
    return [...sellers].sort((a, b) => distance(scope.center, a.coordinates) - distance(scope.center, b.coordinates));
  }
  const latest = latestBySeller(offers);
  return [...sellers].sort((a, b) => (latest.get(b.id) ?? 0) - (latest.get(a.id) ?? 0));
}

export function latestBySeller(offers: { seller: Farmer; updated: number }[]) {
  const latest = new Map<string, number>();
  for (const o of offers) latest.set(o.seller.id, Math.max(latest.get(o.seller.id) ?? 0, o.updated));
  return latest;
}

// "обновено днес", "обновено вчера", "обновено преди 5 дни": calendar days, not 24-hour periods.
export function updatedText(updated: number, now: number) {
  const day = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const days = Math.max(0, Math.round((day(now) - day(updated)) / 86400000));
  return days === 0 ? 'обновено днес' : days === 1 ? 'обновено вчера' : `обновено преди ${days} дни`;
}
