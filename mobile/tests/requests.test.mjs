import test from 'node:test';
import assert from 'node:assert/strict';
import {actionsFor,amountText,fulfilmentsFor,requestProblem,quantityProblem,isOpen,messageTime,splitBasket,requestTotal,waysText,stepsDone,statusNotice} from '../src/lib/requests.ts';

const statuses=(s,r)=>actionsFor(s,r).map(a=>a.status);

test('a unit that starts with a number never runs into the quantity',()=>{
  assert.equal(amountText(1.5,'кг'),'1,5 кг');
  assert.equal(amountText(4,'400 г'),'4 x 400 г');
});

test('sellers answer or propose; only the buyer accepts a proposed change',()=>{
  assert.deepEqual(statuses('pending','seller'),['accepted','changed','declined']);
  assert.deepEqual(statuses('changed','seller'),[]);
  assert.deepEqual(statuses('accepted','seller'),['completed','cancelled']);
  assert.deepEqual(statuses('expired','seller'),[]);
  assert.deepEqual(statuses('changed','buyer'),['accepted','pending','cancelled']);
  assert.deepEqual(statuses('pending','buyer'),['cancelled']);
  assert.deepEqual(statuses('completed','buyer'),[]);
  assert.equal(isOpen('expired'),false);
});

test('a basket from several farms becomes one request per farm',()=>{
  const parts=splitBasket([
    {listingId:'a',farmId:'f1',quantity:1},{listingId:'b',farmId:'f2',quantity:2},{listingId:'c',farmId:'f1',quantity:3}]);
  assert.deepEqual(parts.map(p=>[p.farmId,p.items.map(i=>i.listingId)]),[['f1',['a','c']],['f2',['b']]]);
});

test('totals use the agreed price, or the proposal when asked',()=>{
  const items=[{quantity:3,price_cents:280,proposed_quantity:null,proposed_price_cents:null},
    {quantity:2,price_cents:150,proposed_quantity:0,proposed_price_cents:null}];
  assert.equal(requestTotal(items),1140);
  assert.equal(requestTotal(items,true),840);
});

test('only offered ways of receiving produce are listed',()=>{
  assert.deepEqual(fulfilmentsFor({offers_pickup:true,offers_delivery:true,market_note:'Пазар, събота'}),['pickup','market','delivery']);
  assert.deepEqual(fulfilmentsFor({offers_pickup:false,offers_delivery:true}),['delivery']);
  assert.deepEqual(fulfilmentsFor({offers_pickup:false}),['pickup']);
});

test('quantities respect the listing minimum',()=>{
  assert.equal(quantityProblem('2',1),null);
  assert.match(quantityProblem('5',10),/Минималното количество е 10/);
  assert.match(quantityProblem('',1),/количество/);
  assert.equal(quantityProblem('1,5',1),null);
  assert.equal(requestProblem({fulfilment:'pickup',time:'',note:''}),null);
  assert.match(requestProblem({fulfilment:'pickup',time:'',note:'x'.repeat(501)}),/500/);
});

test('message times read naturally',()=>{
  const now=new Date(2026,11,28,15,0).getTime();
  assert.match(messageTime(new Date(2026,11,28,14,5).toISOString(),now),/^14:05$/);
  assert.match(messageTime(new Date(2026,11,27,9,30).toISOString(),now),/^вчера 09:30$/);
  assert.match(messageTime(new Date(2026,11,20,9,30).toISOString(),now),/^20\.12 09:30$/);
});

test('only contact sent by the farm becomes a link; ordinary text stays plain',async()=>{
  const {sharedContact}=await import('../src/lib/requests.ts');
  const a=sharedContact('Адрес за среща: ул. Лозарска 7, Арбанаси',true);
  assert.equal(a.kind,'address');
  assert.equal(a.google,'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('ул. Лозарска 7, Арбанаси'));
  assert.match(a.waze,/^https:\/\/waze\.com\/ul\?q=.+&navigate=yes$/);
  assert.deepEqual(sharedContact('Телефон: 0888 123 456',true),{kind:'phone',phone:'0888 123 456',tel:'tel:0888123456'});
  assert.equal(sharedContact('Адрес за среща: ул. Лозарска 7',false),null);
  assert.equal(sharedContact('Ела на ул. Лозарска 7',true),null);
  assert.equal(sharedContact('Телефон: обади се',true),null);
});

test('ways to receive produce read as one sentence',()=>{
  assert.equal(waysText(['pickup']),'Вземане от фермата');
  assert.equal(waysText(['pickup','market','delivery']),'Вземане от фермата, на пазара или доставка по договаряне');
});

test('a status is shown as steps or explained in words, never both and never neither',()=>{
  for(const s of ['pending','accepted','declined','changed','completed','cancelled','expired'])for(const role of ['buyer','seller'])
    assert.equal(stepsDone(s)===null,statusNotice(s,role)!==null,s+' '+role);
  assert.deepEqual(['pending','accepted','completed'].map(stepsDone),[1,2,3]);
  assert.match(statusNotice('changed','buyer'),/Приеми я или я откажи/);
  assert.equal(statusNotice('cancelled','buyer','градушка'),'Фермата отмени: градушка');
  assert.match(statusNotice('expired','seller'),/72 часа/);
});
