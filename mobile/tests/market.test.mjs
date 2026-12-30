import test from 'node:test';
import assert from 'node:assert/strict';
import {browse,findListing,listingsOf,noFilters} from '../src/lib/catalogue.ts';
import {pointFromEwkb,toMarket} from '../src/lib/market.ts';

// Veliko Tarnovo as PostgREST returns a geography(Point, 4326) column.
const tarnovo='0101000020E61000005917B7D1009E39405227A089B0894540';
const farm=(id,extra={})=>({id,name:'Ферма '+id,description:'',settlement:'Велико Търново',region_code:'BG-04',sales:'both',public_point:tarnovo,
  approved_at:'2026-12-01T00:00:00Z',hidden_at:null,...extra});
const now=Date.parse('2026-12-20T00:00:00Z');
const row=(id,farm_id,title,wholesale,extra={})=>({id,farm_id,title,price_cents:250,unit:'кг',min_quantity:wholesale?10:1,wholesale,
  availability:'available',confirmed_at:'2026-12-17T00:00:00Z',category:{name_bg:'Плодове и зеленчуци'},
  listing_photos:[{storage_path:'fixtures/Tomato.jpg',sort:0}],...extra});

test('reads PostGIS points longitude first',()=>{
  const [lng,lat]=pointFromEwkb(tarnovo);
  assert.ok(Math.abs(lng-25.6172)<1e-9&&Math.abs(lat-43.0757)<1e-9);
});

test('maps database rows to the shapes the screens use',()=>{
  const m=toMarket([farm('a'),farm('empty')],[
    row('1','a','Домати',false),row('2','a','Домати',true),
    row('3','a','Мед',false,{category:{name_bg:'Мед'},availability:'sold_out',listing_photos:[]}),
  ],'',now);
  assert.deepEqual(m.farmers.map(f=>f.id),['a'],'farms without public listings stay off the map');
  const [f]=m.farmers;
  assert.deepEqual(f.products,['Домати','Мед']);
  assert.deepEqual(f.categories,['Плодове и зеленчуци','Мед']);
  const honey=m.listings.find(o=>o.id==='3');
  assert.equal(honey.available,false);
  assert.equal(m.listings[0].photo,'Tomato');
  assert.equal(m.listings[0].seller,f);
  assert.equal(m.listings[0].updated,Date.UTC(2026,11,17));
});

test('what guests cannot see is hidden from its own seller in the market too',()=>{
  const m={...toMarket([farm('a'),farm('new',{approved_at:null}),farm('gone',{hidden_at:'2026-12-10T00:00:00Z'})],[
    row('1','a','Домати',false),row('paused','a','Мед',false,{availability:'paused'}),
    row('stale','a','Круши',false,{confirmed_at:'2026-11-20T00:00:00Z'}),row('sold','a','Чушки',false,{availability:'sold_out'}),
    row('2','new','Ябълки',false),row('3','gone','Сливи',false),
  ],'',now),regionNames:{}};
  assert.deepEqual(m.farmers.map(f=>f.id),['a']);
  assert.deepEqual(m.farmers[0].products,['Домати','Чушки']);
  assert.deepEqual(browse(m,noFilters,{kind:'country'},'default').listings.map(p=>p.id),['1','sold']);
  assert.deepEqual(listingsOf(m,'a'),{shown:[m.listings[0],m.listings[3]],hidden:0},'paused listings are not blamed on the filters');
  assert.equal(findListing(m,'paused').name,'Мед','requests still find the picture of a paused listing');
});

test('a listing without a photo never borrows another product\'s picture',()=>{
  const m=toMarket([farm('a')],[
    row('1','a','Домати',false,{listing_photos:[]}),
    row('2','a','Чушки',false,{listing_photos:[{storage_path:'a/2/1-5.jpg',sort:1},{storage_path:'a/2/0-5.jpg',sort:0}]}),
  ],'https://photos/',now);
  assert.deepEqual([m.listings[0].photo,m.listings[0].photoUrl,m.listings[0].sample],['',undefined,false]);
  assert.deepEqual([m.listings[1].photo,m.listings[1].photoUrl],['','https://photos/a/2/0-5.jpg']);
});
