import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { provinceAt, sheetStep, boundaryLines } from '../src/lib/interaction.ts';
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
test('province taps use exact geography independent of draw order', () => {
  for (const ordered of [features, [...features].reverse()]) {
    const data={features:ordered};
    for (const [code,point] of Object.entries(anchors)) assert.equal(provinceAt(point,data),code);
    assert.equal(provinceAt([23.32,42.69],data),'BG-22');
    assert.equal(provinceAt([28.7,42.5],data),null);
  }
});

test('short drags stay put, deliberate swipes snap, and the sheet stops at each end', () => {
  const stops=[78,260,520];
  assert.equal(sheetStep(1,stops,9,1),1);
  assert.equal(sheetStep(0,stops,-25,-0.8),1);
  assert.equal(sheetStep(1,stops,-210,0),2);
  assert.equal(sheetStep(2,stops,245,0),1);
  assert.equal(sheetStep(0,stops,65,0),0);
  assert.equal(sheetStep(2,stops,-65,0),2);
});

test('diagonally overlapping seller buttons cluster until zoom separates them', () => {
  const shifted = {...farmers[1], coordinates:[25.6472,43.0977]};
  const pair = [farmers[0], shifted];
  assert.equal(groupSellers(pair,10).length,1);
  assert.equal(groupSellers(pair,11).length,2);
});

test('farms in the same settlement are listed together instead of zooming forever',async()=>{
  const {samePlace,placeBounds}=await import('../src/lib/discovery.ts');
  assert.equal(samePlace([{coordinates:[25.66652,43.09815]},{coordinates:[25.66652,43.09815]}]),true);
  assert.equal(samePlace([{coordinates:[25.66652,43.09815]},{coordinates:[25.6172,43.0757]}]),false);
  const [x1,y1,x2,y2]=placeBounds([25.66652,43.09815]);
  assert.ok(x1<25.66652&&25.66652<x2&&y1<43.09815&&43.09815<y2);
});

test('province borders draw each shared edge once and retain all 28 selection IDs',()=>{
  const data={type:'FeatureCollection',features};
  const expected=new Map();
  const key=points=>points.map(p=>p.join(',')).sort().join('|');
  for(const f of features)for(const ring of f.geometry.coordinates)for(let i=1;i<ring.length;i++){
    const edge=key([ring[i-1],ring[i]]);
    if(!expected.has(edge))expected.set(edge,new Set());
    expected.get(edge).add(f.properties.code);
  }
  const lines=boundaryLines(data),drawn=new Set(),codes=new Set();
  for(const f of lines.features){
    for(const code of f.properties.codes)codes.add(code);
    for(const edge of f.geometry.coordinates){
      const id=key(edge);
      assert.ok(!drawn.has(id),'shared borders must not be stroked twice');
      drawn.add(id);
      assert.deepEqual(new Set(f.properties.codes),expected.get(id));
    }
  }
  assert.equal(drawn.size,expected.size);
  assert.equal(codes.size,28);
  assert.ok(lines.features.some(f=>f.properties.codes.includes('BG-22')&&f.properties.codes.includes('BG-23')),'Sofia city and province stay distinct');
  assert.deepEqual(boundaryLines({type:'FeatureCollection',features:features.map(f=>({...f,geometry:{type:'MultiPolygon',coordinates:[f.geometry.coordinates]}}))}),lines);
});
