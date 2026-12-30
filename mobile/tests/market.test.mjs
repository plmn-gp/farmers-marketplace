import test from 'node:test';
import assert from 'node:assert/strict';
import {pointFromEwkb,toMarket,offersFor} from '../src/lib/market.ts';

// Veliko Tarnovo as PostgREST returns a geography(Point, 4326) column.
const tarnovo='0101000020E61000005917B7D1009E39405227A089B0894540';
const farm=(id,sales='both')=>({id,name:'Ферма '+id,description:'',settlement:'Велико Търново',region_code:'BG-04',sales,public_point:tarnovo});
const row=(id,farm_id,title,wholesale,extra={})=>({id,farm_id,title,price_cents:250,unit:'кг',min_quantity:wholesale?10:1,wholesale,
  availability:'available',offers_delivery:false,confirmed_at:'2026-12-17T00:00:00Z',category:{name_bg:'Плодове и зеленчуци'},
  listing_photos:[{storage_path:'fixtures/Tomato.jpg',sort:0}],...extra});

test('reads PostGIS points longitude first',()=>{
  const [lng,lat]=pointFromEwkb(tarnovo);
  assert.ok(Math.abs(lng-25.6172)<1e-9&&Math.abs(lat-43.0757)<1e-9);
});

test('maps database rows to the shapes the screens use',()=>{
  const m=toMarket([farm('a'),farm('empty')],[
    row('1','a','Домати',false),row('2','a','Домати',true),
    row('3','a','Мед',false,{category:{name_bg:'Мед'},availability:'sold_out',listing_photos:[]}),
  ]);
  assert.deepEqual(m.farmers.map(f=>f.id),['a'],'farms without public listings stay off the map');
  const [f]=m.farmers;
  assert.deepEqual(f.products,['Домати','Мед']);
  assert.deepEqual(f.categories,['Плодове и зеленчуци','Мед']);
  const honey=m.offers.find(o=>o.id==='3');
  assert.equal(honey.available,false);
  assert.equal(m.offers[0].photo,'Tomato');
  assert.equal(m.offers[0].seller,f);
  assert.equal(m.offers[0].updated,Date.UTC(2026,11,17));
});

test('sales modes pick retail, wholesale, or one row per product',()=>{
  const m=toMarket([farm('a'),farm('b','wholesale')],[
    row('1','a','Домати',false),row('2','a','Домати',true),row('3','b','Ябълки',true),
  ]);
  assert.deepEqual(offersFor(m,'retail').map(o=>o.id),['1']);
  assert.deepEqual(offersFor(m,'wholesale').map(o=>o.id),['2','3']);
  assert.deepEqual(offersFor(m,'all').map(o=>o.id),['1','3']);
  assert.deepEqual(offersFor(m,'all',[m.farmers[1]]).map(o=>o.id),['3']);
});

test('a listing without a photo never borrows another product\'s picture',()=>{
  const m=toMarket([farm('a')],[
    row('1','a','Домати',false,{listing_photos:[]}),
    row('2','a','Чушки',false,{listing_photos:[{storage_path:'a/2/1-5.jpg',sort:1},{storage_path:'a/2/0-5.jpg',sort:0}]}),
  ],'https://photos/');
  assert.deepEqual([m.offers[0].photo,m.offers[0].photoUrl,m.offers[0].sample],['',undefined,false]);
  assert.deepEqual([m.offers[1].photo,m.offers[1].photoUrl],['','https://photos/a/2/0-5.jpg']);
});
