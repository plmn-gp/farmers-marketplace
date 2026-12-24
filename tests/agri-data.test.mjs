import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { classOf, formatNumber, formatShare, formatValue, legendLabels, naturalBreaks, NO_DATA, toView } from "../src/agri-data/statistics.ts";

const read = (name) => JSON.parse(readFileSync(new URL(`../src/agri-data/data/${name}.json`, import.meta.url), "utf8"));
const regions = read("regions");
const boundaries = read("nuts2-boundaries");
const vegetables = read("vegetables-2025");
const tomatoes = vegetables.crops.find((c) => c.id === "tomatoes");
const [production, area, yields] = vegetables.indicators;
const sum = (figures) => Object.values(figures.values).reduce((a, b) => a + b);

test("regional figures add up to the totals printed in the bulletin", () => {
  assert.equal(tomatoes.production.country, 105235);
  for (const c of vegetables.crops) {
    assert.equal(sum(c.production), c.production.country, c.crop);
    // Areas are published in whole hectares, so a total can differ by one from rounding.
    assert.ok(Math.abs(sum(c.area) - c.area.country) <= 1, c.crop);
  }
  assert.ok(existsSync(new URL(`../src/agri-data/${vegetables.source.file}`, import.meta.url)));
});

test("matches the example in the assignment", () => {
  const { rows, country } = toView(tomatoes, production, regions);
  assert.equal(rows[0].name, "Южен централен");
  assert.equal(formatValue(rows[0].value, "т"), "57\u00a0158\u00a0т");
  assert.equal(formatShare(rows[0].share), "54,3%");
  assert.equal(country, 105235);
});

test("hectares become decares, and averages have no share of the country", () => {
  const south = (indicator) => toView(tomatoes, indicator, regions).rows.find((r) => r.code === "BG42");
  assert.equal(formatNumber(south(area).value), "14\u00a0690");
  assert.equal(formatNumber(south(yields).value), "2\u00a0744");
  assert.equal(south(yields).share, null);
});

test("missing values are labelled, never shown as zero, and sorted last", () => {
  const gap = { ...tomatoes, production: { ...tomatoes.production, values: { ...tomatoes.production.values, BG42: null } } };
  const last = toView(gap, production, regions).rows.at(-1);
  assert.deepEqual([last.code, last.value, last.share, last.level], ["BG42", null, null, null]);
  assert.equal(formatValue(last.value, "т"), NO_DATA);
  assert.equal(formatValue(0, "т"), "0\u00a0т");
});

test("colour classes are rounded, ascending and all used", () => {
  assert.deepEqual(naturalBreaks([3714, 4601, 3517, 12786, 23459, 57158]), [10000, 20000, 50000]);
  assert.deepEqual([9999, 10000, 20000, 50000].map((v) => classOf(v, [10000, 20000, 50000])), [0, 1, 2, 3]);
  assert.deepEqual(legendLabels([10000, 20000, 50000]).map((l) => l.replaceAll("\u00a0", " ")), ["под 10 000", "10 000 – 19 999", "20 000 – 49 999", "50 000 и повече"]);
  assert.deepEqual(naturalBreaks([7, 7]), []);
  for (const crop of vegetables.crops) {
    for (const indicator of vegetables.indicators) {
      const { rows, breaks } = toView(crop, indicator, regions);
      const name = `${crop.crop}, ${indicator.name}`;
      assert.deepEqual(breaks, [...breaks].sort((a, b) => a - b), name);
      assert.equal(new Set(rows.map((r) => r.level)).size, breaks.length + 1, name);
      assert.equal(new Set(legendLabels(breaks)).size, breaks.length + 1, name);
    }
  }
});

test("every region has data and one closed outline, and provinces appear once", () => {
  assert.deepEqual(boundaries.features.map((f) => f.properties.code).sort(), Object.keys(tomatoes.production.values).sort());
  for (const f of boundaries.features) {
    assert.equal(f.geometry.coordinates.length, 1, f.properties.name);
    const [ring] = f.geometry.coordinates[0];
    assert.deepEqual(ring[0], ring.at(-1));
  }
  const provinces = regions.flatMap((r) => r.provinces);
  assert.equal(provinces.length, 28);
  assert.equal(new Set(provinces).size, 28);
});
