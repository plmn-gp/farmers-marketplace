import test from 'node:test';
import assert from 'node:assert/strict';
import {actionsFor,fulfilmentsFor,requestProblem,navigationLinks,isOpen,messageTime} from '../src/lib/requests.ts';

const statuses=(s,r)=>actionsFor(s,r).map(a=>a.status);

test('sellers answer, buyers can only cancel open requests',()=>{
  assert.deepEqual(statuses('pending','seller'),['accepted','changed','declined']);
  assert.deepEqual(statuses('changed','seller'),['accepted','declined']);
  assert.deepEqual(statuses('accepted','seller'),['completed']);
  assert.deepEqual(statuses('cancelled','seller'),[]);
  assert.deepEqual(statuses('pending','buyer'),['cancelled']);
  assert.deepEqual(statuses('completed','buyer'),[]);
  assert.equal(isOpen('declined'),false);
});

test('only offered ways of receiving produce are listed',()=>{
  assert.deepEqual(fulfilmentsFor({offers_pickup:true,offers_delivery:true,market_note:'Пазар, събота'}),['pickup','market','delivery']);
  assert.deepEqual(fulfilmentsFor({offers_pickup:false,offers_delivery:true}),['delivery']);
  assert.deepEqual(fulfilmentsFor({offers_pickup:false}),['pickup']);
});

test('request form respects the listing minimum',()=>{
  const f={quantity:'2',fulfilment:'pickup',time:'',note:''};
  assert.equal(requestProblem(f,1),null);
  assert.match(requestProblem({...f,quantity:'5'},10),/Минималното количество е 10/);
  assert.match(requestProblem({...f,quantity:''},1),/количество/);
  assert.equal(requestProblem({...f,quantity:'1,5'},1),null);
});

test('navigation opens Google Maps and Waze at the farm',()=>{
  const l=navigationLinks(43.08,25.62);
  assert.match(l.google,/destination=43.08,25.62/);
  assert.match(l.waze,/ll=43.08,25.62&navigate=yes/);
});

test('message times read naturally',()=>{
  const now=new Date(2026,11,28,15,0).getTime();
  assert.match(messageTime(new Date(2026,11,28,14,5).toISOString(),now),/^14:05$/);
  assert.match(messageTime(new Date(2026,11,27,9,30).toISOString(),now),/^вчера 09:30$/);
  assert.match(messageTime(new Date(2026,11,20,9,30).toISOString(),now),/^20\.12 09:30$/);
});
