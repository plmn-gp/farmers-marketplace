import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// basket.ts keeps its entries private and shows them through a React hook. This stand-in for the hook reads them.
registerHooks({
  resolve: (name, context, next) => (name === 'react'
    ? { url: 'data:text/javascript,export const useSyncExternalStore = (subscribe, read) => read();', shortCircuit: true }
    : next(name, context)),
});
const { basket, canRequest, useBasket: readBasket } = await import('../src/lib/basket.ts');

const listing = (id, extra) => ({ id, name: id, cents: 100, sample: false, ...extra });
const inside = () => readBasket().map((e) => [e.listing.id, e.quantity]);

test('the same product is added to its line, others get their own', () => {
  basket.add(listing('a'), 1);
  basket.add(listing('b'), 2);
  basket.add(listing('a'), 3);
  assert.deepEqual(inside(), [['a', 4], ['b', 2]]);
});

test('changing or removing one product leaves the others', () => {
  basket.setQuantity('b', 5);
  assert.deepEqual(inside(), [['a', 4], ['b', 5]]);
  basket.setQuantity('missing', 9);
  basket.remove(['a', 'missing']);
  assert.deepEqual(inside(), [['b', 5]]);
  basket.remove(['b']);
  assert.deepEqual(inside(), []);
});

test('only real listings can be requested, never the examples', () => {
  const id = 'c0000000-0000-4000-8000-000000000001';
  assert.equal(canRequest(listing(id)), true);
  assert.equal(canRequest(listing(id, { sample: true })), false);
  assert.equal(canRequest(listing('tomato')), false);
});
