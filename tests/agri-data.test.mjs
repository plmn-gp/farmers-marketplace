import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { classOf, formatShare, formatValue, legendLabels, NO_DATA, toRows } from "../src/agri-data/statistics.ts";

const read = (name) => JSON.parse(readFileSync(new URL(`../src/agri-data/data/${name}.json`, import.meta.url), "utf8"));
const regions = read("regions");
const boundaries = read("nuts2-boundaries");
const vegetables = read("vegetables-production-2025");
const tomatoes = vegetables.crops.find((c) => c.id === "tomatoes");

test("regional figures add up to the totals printed in the bulletin", () => {
  assert.equal(tomatoes.publishedTotal, 105235);
  for (const { crop, values, publishedTotal } of vegetables.crops) {
    assert.equal(Object.values(values).reduce((a, b) => a + b), publishedTotal, crop);
  }
  assert.ok(existsSync(new URL(`../src/agri-data/${vegetables.source.file}`, import.meta.url)));
});

test("every crop uses all four colour classes", () => {
  for (const { crop, values, breaks } of vegetables.crops) {
    assert.equal(new Set(Object.values(values).map((v) => classOf(v, breaks))).size, 4, crop);
  }
});

test("matches the example in the assignment", () => {
  const [first] = toRows(tomatoes, regions);
  assert.equal(first.name, "Южен централен");
  assert.equal(formatValue(first.value, "т"), "57\u00a0158\u00a0т");
  assert.equal(formatShare(first.share), "54,3%");
});

test("missing values are labelled, never shown as zero, and sorted last", () => {
  const rows = toRows({ ...tomatoes, values: { ...tomatoes.values, BG42: null } }, regions);
  const last = rows.at(-1);
  assert.deepEqual([last.code, last.value, last.share, last.level], ["BG42", null, null, null]);
  assert.equal(formatValue(last.value, "т"), NO_DATA);
  assert.equal(formatValue(0, "т"), "0\u00a0т");
});

test("classes start at their lower bound and match the legend", () => {
  assert.deepEqual([0, 4999, 5000, 15000, 30000].map((v) => classOf(v, tomatoes.breaks)), [0, 0, 1, 2, 3]);
  assert.equal(legendLabels(tomatoes.breaks, "т").length, 4);
});

test("every region has data and one closed outline, and provinces appear once", () => {
  assert.deepEqual(boundaries.features.map((f) => f.properties.code).sort(), Object.keys(tomatoes.values).sort());
  for (const f of boundaries.features) {
    assert.equal(f.geometry.coordinates.length, 1, f.properties.name);
    const [ring] = f.geometry.coordinates[0];
    assert.deepEqual(ring[0], ring.at(-1));
  }
  const provinces = regions.flatMap((r) => r.provinces);
  assert.equal(provinces.length, 28);
  assert.equal(new Set(provinces).size, 28);
});
