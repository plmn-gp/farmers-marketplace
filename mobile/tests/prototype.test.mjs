import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { farmers } from '../src/data/farmers.ts';
const provinces=JSON.parse(readFileSync(new URL('../src/data/bulgaria-provinces.json',import.meta.url)));

test('all 28 provinces have unique stable region codes and polygon data',()=>{
  assert.equal(provinces.features.length,28);
  assert.equal(new Set(provinces.features.map(f=>f.properties.code)).size,28);
  assert.ok(provinces.features.every(f=>['Polygon','MultiPolygon'].includes(f.geometry.type)));
});
test('every example farmer is assigned to a real province',()=>{
  const codes=new Set(provinces.features.map(f=>f.properties.code));
  assert.ok(farmers.every(f=>codes.has(f.regionCode)));
});
