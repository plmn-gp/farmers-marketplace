import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {farmers} from '../src/data/farmers.ts';
import {listings,sorted,price,money} from '../src/lib/catalogue.ts';
import {filterFarmers} from '../src/lib/search.ts';

const all=listings(farmers,'all');
test('each offer has a stable key, valid category, price and credited JPEG',()=>{
  const credits=JSON.parse(readFileSync('assets/products/credits.json','utf8'));
  assert.equal(new Set(all.map(p=>p.id)).size,farmers.flatMap(f=>f.products).length);
  for(const p of all){
    assert.ok(p.seller.categories.includes(p.category));
    assert.ok(Number.isInteger(p.cents)&&p.cents>0);
    assert.ok(credits[p.photo]?.author&&credits[p.photo]?.source);
    assert.equal(readFileSync('assets/products/'+p.photo+'.jpg').readUInt16BE(),0xffd8);
  }
});
test('retail and bulk terms use cents and Bulgarian display units',()=>{
  const [retail]=listings([farmers[0]],'retail');
  const [bulk]=listings([farmers[0]],'wholesale');
  assert.equal(retail.minimum,1);
  assert.ok(bulk.minimum>1&&bulk.cents<retail.cents);
  assert.equal(price({...retail,cents:250}),'2,50 €/кг');
  assert.equal(money(35*3),'1,05 €');
});
test('product matching does not leak sibling items or unrelated categories',()=>{
  const find=(text,cat)=>all.filter(p=>filterFarmers([{...p.seller,products:[p.name],categories:[p.category]}],text,cat,null).length);
  assert.deepEqual(find('домати Търново','Всички').map(p=>p.name),['Домати']);
  assert.equal(find('мед','Млечни продукти').length,0);
});
test('prices sort within unit groups and newest sort preserves the source',()=>{
  const first=all[0];
  const byPrice=sorted(all,'price');
  const newest=sorted(all,'newest');
  for(let i=1;i<all.length;i++){
    if(byPrice[i-1].unit===byPrice[i].unit)assert.ok(byPrice[i-1].cents<=byPrice[i].cents);
    assert.ok(newest[i-1].updated>=newest[i].updated);
  }
  assert.equal(first,all[0]);
});