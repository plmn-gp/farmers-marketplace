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

// Use the same screen-space threshold on native and web, independent of latitude.
export function groupSellers(sellers: Farmer[], zoom: number) {
  const groups: { center: Point; members: Farmer[] }[]=[];
  for(const farmer of sellers) {
    const near=groups.find(g=>distance(g.center, farmer.coordinates)*512*2**zoom/
      (40075*Math.cos(g.center[1]*Math.PI/180)) < 40);
    if (!near) groups.push({center:farmer.coordinates,members:[farmer]});
    else {
      near.members.push(farmer);
      const n=near.members.length;
      near.center=near.center.map((v,i)=>v+(farmer.coordinates[i]-v)/n) as Point;
    }
  }
  return groups;
}
