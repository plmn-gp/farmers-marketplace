import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exampleFarmers, exampleListings } from '../src/data/example-listings.ts';
import {
  browse, filterParams, filtersFrom, hiddenText, listingsOf, money, noFilters, price, quantity, saleText, startFilters,
} from '../src/lib/catalogue.ts';

const country = { kind: 'country' };
const farm = (id, extra = {}) => ({ id, name: 'Ферма ' + id, location: 'Арбанаси', regionCode: 'BG-04', coordinates: [25.6, 43.1],
  products: [], categories: [], description: '', ...extra });
const listing = (id, seller, name, extra = {}) => ({ id, seller, name, category: 'Плодове и зеленчуци', wholesale: false, unit: 'кг', minimum: 1,
  cents: 200, updated: 1, available: true, photo: '', sample: false, ...extra });
const catalogue = (...listings) => ({ farmers: [...new Set(listings.map((p) => p.seller))], listings, regionNames: { 'BG-04': 'Велико Търново', 'BG-16': 'Пловдив' } });
const ids = (list) => list.map((p) => p.id);
const found = (c, patch, scope = country, sort = 'default') => browse(c, { ...noFilters, ...patch }, scope, sort);

test('the listing alone decides how it is sold, whatever its farm chose', () => {
  for (const sales of ['retail', 'wholesale', 'both']) {
    const f = farm('a', { sales });
    const c = catalogue(listing('small', f, 'Домати'), listing('bulk', f, 'Домати', { wholesale: true }));
    assert.deepEqual(ids(found(c, { mode: 'retail' }).items), ['small'], sales);
    assert.deepEqual(ids(found(c, { mode: 'wholesale' }).items), ['bulk'], sales);
    assert.deepEqual(ids(found(c, { mode: 'all' }).items), ['small', 'bulk'], 'both listings of one product are shown');
    assert.deepEqual(ids(listingsOf(c, 'a').shown), ['small', 'bulk']);
  }
});

test('search, category, stock and delivery combine, and never match through a sibling listing', () => {
  const near = farm('a', { offers_delivery: true }), far = farm('b', { regionCode: 'BG-16', location: 'Асеновград' });
  const c = catalogue(
    listing('tomato', near, 'Домати'), listing('honey', near, 'Мед', { category: 'Мед', available: false }), listing('other', far, 'Домати'));
  assert.deepEqual(ids(found(c, { query: 'ДОМАТИ търново' }).listings), ['tomato'], 'province names count, in any letter case');
  assert.deepEqual(ids(found(c, { query: 'мед', category: 'Плодове и зеленчуци' }).listings), []);
  assert.deepEqual(ids(found(c, { available: true }).listings), ['tomato', 'other']);
  assert.deepEqual(ids(found(c, { delivery: true }).listings), ['tomato', 'honey'], 'the farm says whether it delivers');
  assert.deepEqual(ids(found(c, { query: 'непознатпродукт' }).listings), []);
});

test('a place narrows sellers and items, while province counts keep covering the country', () => {
  const c = catalogue(listing('1', farm('a'), 'Домати'), listing('2', farm('b', { regionCode: 'BG-16' }), 'Домати'));
  const r = found(c, {}, { kind: 'region', code: 'BG-04' });
  assert.deepEqual([ids(r.sellers), ids(r.items)], [['a'], ['1']]);
  assert.deepEqual(r.counts, { 'BG-04': 1, 'BG-16': 1 });
});

test('the sort falls back when it means nothing, and prices sort within a unit', () => {
  const f = farm('a');
  const c = catalogue(listing('old', f, 'Мед', { updated: 1, cents: 900 }), listing('new', f, 'Домати', { updated: 5, cents: 300 }),
    listing('jar', f, 'Домати', { updated: 3, cents: 100, unit: 'буркан' }));
  assert.equal(found(c, {}).sort, 'newest');
  assert.equal(found(c, { query: 'мед' }).sort, 'default');
  assert.equal(found(c, {}, country, 'nearest').sort, 'newest');
  assert.equal(found(c, {}, { kind: 'near', center: [25.6, 43.1], name: '', radius: 5 }, 'nearest').sort, 'nearest');
  assert.deepEqual(ids(found(c, {}).items), ['new', 'jar', 'old']);
  assert.deepEqual(ids(found(c, {}, country, 'price').items), ['jar', 'new', 'old']);
});

test('a producer shows what the filters allow and says how many listings they hide', () => {
  const f = farm('a');
  const c = catalogue(listing('1', f, 'Домати'), listing('2', f, 'Домати', { wholesale: true }), listing('3', f, 'Мед', { category: 'Мед' }),
    listing('elsewhere', farm('b'), 'Мед', { category: 'Мед' }));
  const seen = listingsOf(c, 'a', { ...startFilters, category: 'Мед' });
  assert.deepEqual([ids(seen.shown), seen.hidden], [['3'], 2]);
  assert.equal(listingsOf(c, 'a').hidden, 0);
  assert.equal(hiddenText(2, true), 'Още 2 обяви са скрити от филтрите');
  assert.equal(hiddenText(1, true), 'Още 1 обява е скрита от филтрите');
  assert.equal(hiddenText(3, false), '3 обяви са скрити от филтрите');
});

test('filters survive the trip through a link, and a plain link has none', () => {
  const all = { query: 'домати', category: 'Мед', mode: 'wholesale', available: true, delivery: true };
  assert.deepEqual(filtersFrom(filterParams(all)), all);
  assert.deepEqual(filtersFrom(filterParams(startFilters)), startFilters);
  assert.deepEqual(filterParams(noFilters), {});
  assert.deepEqual(filtersFrom({}), noFilters);
  assert.deepEqual(filtersFrom({ category: 'нещо', mode: 'нещо' }), noFilters, 'a broken link never empties the screen');
});

test('amounts, prices and the way of selling read naturally', () => {
  assert.equal(price({ cents: 250, unit: 'кг' }), '2,50 €/кг');
  assert.equal(money(35 * 3), '1,05 €');
  assert.equal(quantity({ unit: 'л' }, 5), '5 л');
  assert.equal(quantity({ unit: '400 г' }, 4), '4 x 400 г');
  assert.equal(saleText({ wholesale: true, unit: 'кг', minimum: 10 }), 'На едро от 10 кг');
  assert.equal(saleText({ wholesale: false, unit: 'кг', minimum: 1 }), 'На дребно');
});

test('each example listing has a stable key, valid category, price and credited JPEG', () => {
  const credits = JSON.parse(readFileSync('assets/products/credits.json', 'utf8'));
  const examples = exampleListings(exampleFarmers);
  assert.equal(new Set(ids(examples)).size, examples.length);
  for (const p of examples) {
    assert.ok(p.seller.categories.includes(p.category));
    assert.ok(Number.isInteger(p.cents) && p.cents > 0);
    assert.ok(credits[p.photo]?.author && credits[p.photo]?.source);
    assert.equal(readFileSync('assets/products/' + p.photo + '.jpg').readUInt16BE(), 0xffd8);
  }
});
