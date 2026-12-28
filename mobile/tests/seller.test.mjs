import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {farmProblem,emptyFarm,publicPoint,provinceAt,ewkt} from '../src/lib/seller.ts';

const provinces=JSON.parse(readFileSync('src/data/bulgaria-provinces.json','utf8')).features;

test('GPS points resolve to the right province',()=>{
  assert.equal(provinceAt([25.6172,43.0757],provinces),'BG-04'); // Велико Търново
  assert.equal(provinceAt([24.7453,42.1354],provinces),'BG-16'); // Пловдив
  assert.equal(provinceAt([27.9147,43.2141],provinces),'BG-03'); // Варна
  assert.equal(provinceAt([13.4,52.5],provinces),null); // Берлин
});

test('the public pin is rounded to about a kilometre',()=>{
  assert.deepEqual(publicPoint([25.66123,43.10049]),[25.66,43.1]);
  assert.equal(ewkt([25.66,43.1]),'SRID=4326;POINT(25.66 43.1)');
});

test('farm form explains the first missing piece',()=>{
  const ok={...emptyFarm,name:'Ферма Мария',settlement:'Арбанаси',regionCode:'BG-04',address:'ул. Лозарска 7',phone:'0888 123 456'};
  assert.equal(farmProblem(ok),null);
  assert.match(farmProblem({...ok,name:''}),/име на фермата/);
  assert.match(farmProblem({...ok,regionCode:null}),/област/);
  assert.match(farmProblem({...ok,offersPickup:false}),/начин/);
  assert.equal(farmProblem({...ok,offersPickup:false,marketNote:'Пазар Търново, събота'}),null);
  assert.match(farmProblem({...ok,offersDelivery:true,deliveryKm:'0'}),/200 км/);
  assert.match(farmProblem({...ok,phone:'088-123'}),/цифри/);
  assert.match(farmProblem({...ok,address:''}),/точния адрес/);
  assert.match(farmProblem({...ok,phone:''}),/телефон/);
});
