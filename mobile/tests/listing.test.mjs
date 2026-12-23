import test from 'node:test';
import assert from 'node:assert/strict';
import {priceCents,listingProblem,emptyListing,photoPath,base64Bytes} from '../src/lib/listing.ts';
import {Buffer} from 'node:buffer';

test('prices are read the way people type them',()=>{
  assert.equal(priceCents('2,50'),250);
  assert.equal(priceCents('2.5'),250);
  assert.equal(priceCents('12 €'),1200);
  assert.equal(priceCents('0'),null);
  assert.equal(priceCents('две'),null);
  assert.equal(priceCents('1,234'),null);
});

test('each step checks only what was asked so far',()=>{
  const f={...emptyListing,title:'Домати'};
  assert.equal(listingProblem(f,0),null);
  assert.match(listingProblem(f,1),/цена/);
  assert.equal(listingProblem({...f,price:'2,80'},2),null);
  assert.match(listingProblem({...f,price:'2,80',minimum:'0'},1),/Минималното/);
  assert.match(listingProblem({...f,title:'Д'},0),/какво продаваш/);
});

test('photo paths start with the farm folder the storage rules check',()=>{
  assert.equal(photoPath('farm','list',0,'image/png',5),'farm/list/0-5.png');
  assert.equal(photoPath('farm','list',2,'image/jpeg',5),'farm/list/2-5.jpg');
});

test('base64 photos decode to the original bytes',()=>{
  assert.deepEqual([...base64Bytes(Buffer.from('Местен').toString('base64'))],[...Buffer.from('Местен')]);
  assert.deepEqual([...base64Bytes('data:image/png;base64,'+Buffer.from([1,2,3,250]).toString('base64'))],[1,2,3,250]);
});
