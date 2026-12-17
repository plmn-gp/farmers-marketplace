import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { anchors } from '../src/data/anchors.ts';
import { farmers } from '../src/data/farmers.ts';
import { filterFarmers } from '../src/lib/search.ts';
import { countsByRegion, inScope, distance, radialBounds, groupSellers, within } from '../src/lib/discovery.ts';

test('counts and results exclude inactive and duplicate sellers',()=>{
  const sellers=[...farmers, farmers[0],{...farmers[1],id:'hidden',active:false}];
  const matches=filterFarmers(sellers,'','Всички',null,'retail');
  const counts=countsByRegion(matches);
  assert.equal(counts['BG-04'],2);
  assert.equal(Object.values(counts).reduce((a,b)=>a+b),inScope(matches,{kind:'country'}).length);
  assert.equal(inScope(matches,{kind:'region',code:'BG-04'}).length,2);
  assert.equal(countsByRegion(filterFarmers(sellers,'мед','Мед',null,'retail'))['BG-04'],1);
  assert.equal(countsByRegion(filterFarmers(sellers,'мед','Мед',null,'wholesale'))['BG-04'],undefined);
});
test('radius search crosses province lines and is ordered by distance',()=>{
  const center=farmers[0].coordinates;
  const near=inScope(farmers,{kind:'near',center,radius:25});
  assert.equal(near[0].id,'1');
  assert.ok(near.some(f=>f.regionCode==='BG-07'));
  assert.ok(near.every(f=>distance(center,f.coordinates)<=25));
  assert.equal(inScope(farmers,{kind:'near',center,radius:5}).length,1);
  assert.ok(near.every(f=>within(f.coordinates,radialBounds(center,25))));
  assert.deepEqual(inScope(farmers,{kind:'near',center:[0,0],radius:100}),[]);
});
test('viewport search includes boundary points and clusters separate at street scale',()=>{
  const area=inScope(farmers,{kind:'area',bounds:[25.6172,43.0757,25.8,43.2]});
  assert.deepEqual(area.map(f=>f.id),['1','2']);
  assert.equal(groupSellers(area,7).length,1);
  assert.equal(groupSellers(area,12).length,2);
});

const { features } = JSON.parse(readFileSync(new URL('../src/data/bulgaria-provinces.json',import.meta.url)));
const regionNames = Object.fromEntries(features.map(f => [f.properties.code, f.properties.name]));

test('search combines product and province, even for farms outside the provincial capital', () => {
  const match = filterFarmers(farmers, 'мед Велико Търново', 'Мед', null, 'retail', regionNames);
  assert.deepEqual(match.map(f => f.id), ['2']);
  const province = filterFarmers(farmers, 'Велико Търново', 'Всички', null, 'retail', regionNames);
  assert.deepEqual(province.map(f => f.id), ['1', '2']);
  assert.deepEqual(filterFarmers(farmers, 'мед Велико Търново', 'Мед', null, 'wholesale', regionNames), []);
});

function insideRing([x,y], ring) {
  let inside = false;
  for (let i=1; i<ring.length; i++) {
    const [ax,ay] = ring[i-1];
    const [bx,by] = ring[i];
    if ((ay>y)!==(by>y) && x < (bx-ax)*(y-ay)/(by-ay)+ax) inside = !inside;
  }
  return inside;
}

test('all 28 count markers and all demo farms fall inside the assigned province', () => {
  assert.equal(Object.keys(anchors).length, 28);
  for (const {properties:{code},geometry} of features) {
    const polygons = geometry.type==='Polygon' ? [geometry.coordinates] : geometry.coordinates;
    const points = [anchors[code], ...farmers.filter(f=>f.regionCode===code).map(f=>f.coordinates)];
    for (const p of points) {
      assert.ok(p && polygons.some(([outer,...holes]) =>
        insideRing(p,outer) && !holes.some(ring=>insideRing(p,ring))
      ), code+' has a misplaced marker '+p);
    }
  }
});
