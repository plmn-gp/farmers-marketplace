import type { FeatureCollection, Polygon, MultiPolygon, MultiLineString, Position } from 'geojson';
import type { Point } from './discovery';

function insideRing([x,y]: Point, ring: Position[]) {
  let inside = false;
  for (let i=1; i<ring.length; i++) {
    const [ax,ay] = ring[i-1];
    const [bx,by] = ring[i];
    if ((ay>y)!==(by>y) && x < (bx-ax)*(y-ay)/(by-ay)+ax) inside = !inside;
  }
  return inside;
}

// A map feature query can include several provinces inside one touch box.
// Resolve the geographical tap itself, including holes such as Sofia city.
export function provinceAt(point:Point, data:FeatureCollection<Polygon | MultiPolygon, {code:string}>) {
  for (const {properties,geometry} of data.features) {
    const polygons = geometry.type==='Polygon' ? [geometry.coordinates] : geometry.coordinates;
    if (polygons.some(([outer,...holes]) =>
      insideRing(point,outer) && !holes.some(ring=>insideRing(point,ring))
    )) return properties.code;
  }
  return null;
}

export function sheetStep(step:number, stops:number[], dy:number, velocity:number) {
  const target=stops[step]-dy;
  const nearest=stops.reduce((best,n,i)=>Math.abs(n-target)<Math.abs(stops[best]-target)?i:best,step);
  if (nearest!==step) return nearest;
  if (Math.abs(dy)<32 && !(Math.abs(dy)>12 && Math.abs(velocity)>0.55 && velocity*dy>0)) return step;
  return Math.max(0,Math.min(2,step-Math.sign(dy)));
}

// Shared polygon edges are drawn once, with both neighbouring province IDs for selection.
export function boundaryLines(data:FeatureCollection<Polygon | MultiPolygon, {code:string}>):FeatureCollection<MultiLineString, {codes:string[]}> {
  const edges=new Map<string,{points:Position[];codes:string[]}>();
  for(const {properties:{code},geometry} of data.features){
    const rings=geometry.type==='Polygon'?geometry.coordinates:geometry.coordinates.flat();
    for(const ring of rings)for(let i=1;i<ring.length;i++){
      const points=[ring[i-1],ring[i]],key=points.map(p=>p.join(',')).sort().join('|');
      const edge=edges.get(key);
      if(edge){if(!edge.codes.includes(code))edge.codes.push(code)}
      else edges.set(key,{points,codes:[code]});
    }
  }
  const groups=new Map<string,{codes:string[];lines:Position[][]}>();
  for(const {points,codes} of edges.values()){
    const key=codes.sort().join('|'),group=groups.get(key);
    if(group)group.lines.push(points);
    else groups.set(key,{codes,lines:[points]});
  }
  return {type:'FeatureCollection',features:[...groups.values()].map(({codes,lines})=>({
    type:'Feature',properties:{codes},geometry:{type:'MultiLineString',coordinates:lines},
  }))};
}
