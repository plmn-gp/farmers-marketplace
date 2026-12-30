import test from 'node:test';
import assert from 'node:assert/strict';
import {tabFor,tabs} from '../src/lib/navigation.ts';
import {basketSummary} from '../src/lib/basket.ts';

test('the market is the first screen and old Продукти links open it',()=>{
  assert.equal(tabFor(undefined),'Пазар');
  assert.equal(tabFor('Продукти'),'Пазар');
  assert.equal(tabFor('Карта'),'Карта');
  assert.equal(tabFor('нещо'),'Пазар');
  assert.ok(!tabs.includes('Продукти'));
});

test('the basket bar counts products and totals cents',()=>{
  const line=(cents,quantity)=>({listing:{cents},quantity});
  assert.deepEqual(basketSummary([line(288,3),line(264,2)]),{label:'Кошница, 2 продукта',cents:1392});
  assert.deepEqual(basketSummary([line(161,1)]),{label:'Кошница, 1 продукт',cents:161});
  assert.equal(basketSummary([line(333,0.5)]).cents,167);
});
