import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {farmProblem,emptyFarm,settlementLabel,provinceAt,ewkt,hasDistricts,placeName} from '../src/lib/seller.ts';

const provinces=JSON.parse(readFileSync('src/data/bulgaria-provinces.json','utf8')).features;

test('GPS points resolve to the right province',()=>{
  assert.equal(provinceAt([25.6172,43.0757],provinces),'BG-04'); // Велико Търново
  assert.equal(provinceAt([24.7453,42.1354],provinces),'BG-16'); // Пловдив
  assert.equal(provinceAt([27.9147,43.2141],provinces),'BG-03'); // Варна
  assert.equal(provinceAt([13.4,52.5],provinces),null); // Берлин
});

test('same-named settlements are told apart by municipality and province',()=>{
  const names={'BG-04':'Велико Търново','BG-18':'Русе','BG-16':'Пловдив'};
  const p=(code)=>names[code];
  assert.equal(settlementLabel({id:1,name:'Арбанаси',municipality:'Велико Търново',region_code:'BG-04',is_town:false},p),'Арбанаси · общ. Велико Търново, обл. Велико Търново');
  assert.equal(settlementLabel({id:2,name:'Пловдив',municipality:'Пловдив',region_code:'BG-16',is_town:true},p),'Пловдив · обл. Пловдив');
  assert.notEqual(settlementLabel({id:3,name:'Брестовица',municipality:'Борово',region_code:'BG-18',is_town:false},p),
    settlementLabel({id:4,name:'Брестовица',municipality:'Родопи',region_code:'BG-16',is_town:false},p));
  assert.equal(ewkt([25.66,43.1]),'SRID=4326;POINT(25.66 43.1)');
});

test('farm form explains the first missing piece',()=>{
  const ok={...emptyFarm,name:'Ферма Мария',settlement:{id:733643,name:'Арбанаси',municipality:'Велико Търново',region_code:'BG-04',is_town:false},address:'ул. Лозарска 7',phone:'0888 123 456'};
  assert.equal(farmProblem(ok),null);
  assert.match(farmProblem({...ok,name:''}),/име на фермата/);
  assert.match(farmProblem({...ok,settlement:null}),/от списъка/);
  assert.match(farmProblem({...ok,offersPickup:false}),/начин/);
  assert.equal(farmProblem({...ok,offersPickup:false,marketNote:'Пазар Търново, събота'}),null);
  assert.match(farmProblem({...ok,offersDelivery:true,deliveryKm:'0'}),/200 км/);
  assert.match(farmProblem({...ok,phone:'088-123'}),/цифри/);
  assert.match(farmProblem({...ok,address:''}),/точния адрес/);
  assert.match(farmProblem({...ok,phone:''}),/телефон/);
});

test('districts only in Sofia, Plovdiv and Varna; buyers see city and district, never the address',()=>{
  const village={id:733643,name:'Арбанаси',municipality:'Велико Търново',region_code:'BG-04',is_town:false};
  const town={id:732999,name:'Дряново',municipality:'Дряново',region_code:'BG-07',is_town:true};
  const capital={id:728193,name:'Пловдив',municipality:'Пловдив',region_code:'BG-16',is_town:true};
  assert.equal(hasDistricts(village),false);
  assert.equal(hasDistricts(town),false);
  assert.equal(hasDistricts(capital),true);
  assert.equal(placeName(village,null),'Арбанаси');
  assert.equal(placeName(capital,{id:'plovdiv-06',name:'Тракия'}),'Пловдив, р-н Тракия');
  const ok={...emptyFarm,name:'Ферма',settlement:capital,address:'ул. Тракия 1',phone:'0888 123 456'};
  assert.match(farmProblem(ok),/района/);
  assert.equal(farmProblem({...ok,district:{id:'plovdiv-06',name:'Тракия'}}),null);
});

test('Google verdicts become found, unclear or not found for the team',async()=>{
  const {addressCheck}=await import('../../supabase/functions/check-address/verdict.ts');
  assert.equal(addressCheck({validationGranularity:'PREMISE'}),'found');
  assert.equal(addressCheck({validationGranularity:'PREMISE',hasUnconfirmedComponents:true}),'unclear');
  assert.equal(addressCheck({validationGranularity:'ROUTE'}),'unclear');
  assert.equal(addressCheck({validationGranularity:'OTHER'}),'not_found');
  assert.equal(addressCheck(undefined),'not_found');
});
