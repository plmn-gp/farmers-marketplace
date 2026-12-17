import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { farmers } from '../src/data/farmers.ts';
import { filterFarmers } from '../src/lib/search.ts';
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
test('product search handles case-insensitive Cyrillic',()=>{
  const found=filterFarmers(farmers,'МЕД','Всички',null);
  assert.ok(found.length>0);
  assert.ok(found.every(f=>f.categories.includes('Мед')));
});
test('search, category and province filters combine',()=>{
  const found=filterFarmers(farmers,'мед','Мед','BG-04');
  assert.deepEqual(found.map(f=>f.id),['2']);
});
test('empty query returns every fixture; wrong search yields no results',()=>{
  assert.equal(filterFarmers(farmers,'','Всички',null).length,farmers.length);
  assert.deepEqual(filterFarmers(farmers,'непознатпродукт','Всички',null),[]);
});

test('sales filters combine with province and search',()=>{
  const results = mode => filterFarmers(farmers,'','Всички','BG-04',mode).map(f=>f.id);
  assert.deepEqual(results('retail'),['1','2']);
  assert.deepEqual(results('wholesale'),['1']);
  assert.equal(filterFarmers(farmers,'Русе','Всички',null,'retail').length,0);
  assert.equal(filterFarmers(farmers,'Русе','Всички',null,'wholesale').length,1);
});
