import { selectDataset } from "../src/agri-data/selection.ts";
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
  assert.equal(formatNumber(south(yields).value), "2\u00a0743,5");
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
  assert.deepEqual(legendLabels([10000, 20000, 50000]).map((l) => l.replaceAll("\u00a0", " ")), ["под 10 000", "10 000 – под 20 000", "20 000 – под 50 000", "50 000 и повече"]);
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


test("fruit editions preserve published totals, geography and sources", () => {
  for (const year of [2024, 2025]) {
    const data = read("fruits-" + year);
    assert.equal(data.crops.length, 10);
    assert.equal(data.year, year);
    assert.ok(existsSync(new URL("../src/agri-data/" + data.source.file, import.meta.url)));
    for (const crop of data.crops) {
      for (const indicator of data.indicators) {
        const figures = crop[indicator.id];
        assert.deepEqual(Object.keys(figures.values).sort(), regions.map((r) => r.code).sort());
        const values = Object.values(figures.values);
        assert.ok(values.every((v) => v === null || (Number.isFinite(v) && v >= 0)));
        if (indicator.kind === "total" && !values.includes(null)) {
          assert.ok(Math.abs(values.reduce((a, b) => a + b) - figures.country) <= 2, year + crop.crop + indicator.id);
        }
      }
    }
  }
  assert.equal(read("fruits-2025").crops[0].production.country, 20482);
  assert.equal(read("fruits-2024").crops[0].production.country, 36830);
});

test("fruit confidentiality survives conversion and shares", () => {
  const data = read("fruits-2025");
  const sour = data.crops.find((c) => c.id === "sour-cherries");
  for (const indicator of data.indicators) {
    const view = toView(sour, indicator, regions);
    for (const code of ["BG32", "BG41"]) {
      const row = view.rows.find((r) => r.code === code);
      assert.equal(row.value, null);
      assert.equal(row.share, null);
      assert.equal(row.level, null);
    }
  }
  const walnuts = data.crops.find((c) => c.id === "walnuts");
  const yields = toView(walnuts, data.indicators[2], regions);
  assert.equal(yields.country, 50.5);
  assert.equal(formatValue(yields.country, "кг/дка"), "50,5\u00a0кг/дка");
});

test("decimal yields fit the labelled colour intervals", () => {
  assert.deepEqual(legendLabels([40, 60, 100]), ["под 40", "40 – под 60", "60 – под 100", "100 и повече"]);
  assert.equal(classOf(59.9, [40, 60, 100]), 1);
});

test("2019–2025 series retain the supported measures and source provenance", () => {
  for (const family of ["fruits", "vegetables"]) {
    for (let year = 2019; year <= 2025; year++) {
      const data = read(family + "-" + year);
      assert.equal(data.year, year);
      assert.equal(data.geoLevel, "NUTS 2");
      assert.ok(data.source.publishedAt && data.source.importedAt && data.source.url);
      assert.ok(existsSync(new URL("../src/agri-data/" + data.source.file, import.meta.url)));
      for (const crop of data.crops) {
        for (const indicator of data.indicators) {
          const figures = crop[indicator.id];
          assert.ok(figures, family + year + crop.id + indicator.id);
          assert.deepEqual(Object.keys(figures.values).sort(), regions.map((r) => r.code).sort());
          const { rows, country } = toView(crop, indicator, regions);
          assert.equal(rows.length, 6);
          assert.ok(country === null || Number.isFinite(country));
          assert.ok(rows.every((r) => r.value === null || (Number.isFinite(r.value) && r.value >= 0)));
          const values = Object.values(figures.values);
          if (indicator.kind === "total" && !values.includes(null) && Math.abs(values.reduce((a,b) => a+b) - figures.country) > 3) {
            assert.ok(data.qualityNotes?.length, "Unexplained source discrepancy " + family + year + crop.id);
          }
        }
      }
    }
  }
  const old = read("fruits-2019");
  assert.equal(old.crops.find((c) => c.id === "cherries").area.values.BG31, 126);
  assert.equal(old.crops.find((c) => c.id === "plums").production.values.BG33, 7388);
});

test("province survey has 28 territories and keeps planted areas separate", () => {
  const data = read("orchard-provinces-2023");
  const geo = JSON.parse(readFileSync(new URL("../mobile/src/data/bulgaria-provinces.json", import.meta.url), "utf8"));
  assert.equal(data.year, 2023);
  assert.equal(data.status, "preliminary");
  assert.deepEqual(data.indicators.map((i) => i.id), ["planted-area"]);
  for (const crop of data.crops) {
    assert.equal(crop.production, undefined);
    assert.deepEqual(Object.keys(crop["planted-area"].values).sort(), geo.features.map((f) => f.properties.code).sort());
  }
  const apples = data.crops.find((c) => c.id === "apples");
  assert.equal(apples["planted-area"].values["BG-04"], 107);
  const localRegions = geo.features.map((f) => ({ code: f.properties.code, name: f.properties.name }));
  const view = toView(apples, data.indicators[0], localRegions);
  assert.equal(view.rows.find((r) => r.code === "BG-04").value, 1070);
  assert.equal(view.country, 38830);
  const pears = data.crops.find((c) => c.id === "pears");
  const smolyan = geo.features.find((f) => f.properties.name === "Смолян").properties.code;
  assert.equal(pears["planted-area"].values[smolyan], null);
  const almonds = data.crops.find((c) => c.id === "almonds");
  assert.equal(almonds["planted-area"].values[smolyan], 0);
});

test("year and geography selection never substitutes province figures into regional data", () => {
  const a = read("fruits-2025"), b = read("fruits-2019"), c = read("orchard-provinces-2023");
  const all = [a,b,c];
  assert.equal(selectDataset(all, "NUTS 2", "2019"), b);
  assert.equal(selectDataset(all, "ADM1", "2025"), c);
  assert.equal(selectDataset(all, "NUTS 2", "1900"), a);
  assert.equal(selectDataset(all, "invalid", "2023"), a);
  assert.equal(selectDataset(all, null, null), a);
});

test("province colour classes stay valid with many observations", () => {
  const values = Array.from({length:28}, (_,i) => i*i*10);
  const breaks = naturalBreaks(values);
  assert.equal(breaks.length, 3);
  assert.deepEqual(breaks, [...breaks].sort((a,b) => a-b));
  assert.equal(new Set(values.map((v) => classOf(v, breaks))).size, 4);
  assert.deepEqual(naturalBreaks([]), []);
});

test("new themes expose only available observations with regional provenance", () => {
  for (const [family, years] of [
    ["field-crops", [2019,2020,2021,2022,2023,2024,2025]],
    ["vine", [2019,2020,2021,2022,2023,2024,2025]],
    ["livestock", [2019,2020,2021,2022,2023,2024,2025]],
    ["beekeeping", [2019,2020,2021,2022,2023,2024,2025]],
    ["farm-structure", [2020,2023]],
  ]) {
    for (const year of years) {
      const data = read(family + "-" + year);
      assert.equal(data.year, year);
      assert.equal(data.geoLevel, "NUTS 2");
      assert.ok(existsSync(new URL("../src/agri-data/" + data.source.file, import.meta.url)));
      assert.ok(data.source.url && data.source.publishedAt && data.source.importedAt);
      assert.ok(data.crops.length);
      for (const crop of data.crops) {
        for (const indicator of data.indicators) {
          const values = crop[indicator.id];
          assert.ok(values, family + year + crop.id + indicator.id);
          assert.deepEqual(Object.keys(values.values).sort(), regions.map((r) => r.code).sort());
          const view = toView(crop, indicator, regions);
          assert.equal(view.rows.length, 6);
          assert.ok(view.rows.every((r) => r.value === null || (Number.isFinite(r.value) && r.value >= 0)));
          if (indicator.kind === "average") assert.ok(view.rows.every((r) => r.share === null));
        }
      }
    }
  }
});

test("original bulletins resolve the workbook's displaced totals", () => {
  const wheat2025 = read("field-crops-2025").crops.find((c) => c.id === "wheat");
  assert.equal(wheat2025.production.country, 7353016);
  assert.equal(wheat2025.area.country, 1273260);
  assert.equal(read("field-crops-2019").crops.find((c) => c.id === "barley").area.country, 112029);
  const wine = read("vine-2025").crops.find((c) => c.id === "wine-grapes");
  assert.equal(wine.area.country, 24128);
  assert.equal(wine.production.country, 105361);
  assert.equal(wine.production.values.BG34, 44102);
  assert.equal(read("vine-2025").crops.find((c) => c.id === "table-grapes").production.country, 10434);
});

test("animal counts convert thousands only in the editions that use them", () => {
  for (const [year, expected, factor] of [[2024,538793,1000],[2025,542191,1]]) {
    const data = read("livestock-" + year);
    assert.equal(data.indicators[0].factor, factor);
    const cattle = data.crops.find((c) => c.id === "cattle");
    assert.ok(Math.abs(toView(cattle, data.indicators[0], regions).country - expected) < 0.000001);
  }
  assert.equal(read("beekeeping-2025").crops[0].colonies.country, 808851);
  assert.equal(read("beekeeping-2025").crops[0].holdings.country, 8416);
  assert.equal(read("beekeeping-2025").crops[0].production.country, 9649);
});

test("farm structure preserves survey estimates and published average denominators", () => {
  const data = read("farm-structure-2023");
  const crop = data.crops[0];
  assert.ok(Math.abs(crop.holdings.country - 69741.61) < 0.000001);
  assert.equal(formatNumber(crop.holdings.country, 2), "69\u00a0741,61");
  const average = data.indicators.find((i) => i.id === "average-uaa");
  const view = toView(crop, average, regions);
  assert.equal(view.country, 629);
  assert.ok(view.rows.every((r) => r.share === null));
});

test("the larger statistical regions remain default even if province data comes first", () => {
  const provincial = read("orchard-provinces-2023");
  const regional = read("fruits-2025");
  assert.equal(selectDataset([provincial,regional], null, null), regional);
  assert.equal(selectDataset([provincial,regional], "ADM1", "2023"), provincial);
});

test("the original 2019 beekeeping bulletin resolves regional totals", () => {
  const data = read("beekeeping-2019");
  const crop = data.crops[0];
  assert.equal(crop.colonies.values.BG34, 168601);
  assert.equal(crop.holdings.values.BG32, 3029);
  assert.equal(crop.production.values.BG32, 2845);
  for (const key of ["colonies", "holdings", "production"]) {
    assert.equal(Object.values(crop[key].values).reduce((a,b) => a+b, 0), crop[key].country);
  }
  assert.equal(data.source.file, "sources/beekeeping-2019.pdf");
});

test("all 22 source differences have explicit dispositions and reader qualifications", () => {
  const audit = JSON.parse(readFileSync(new URL("../src/agri-data/audits/crop-reconciliation-2026-12-26.json", import.meta.url), "utf8"));
  assert.equal(audit.decisions.length, 22);
  const counts = {};
  const seen = new Set();
  for (const decision of audit.decisions) {
    const key = decision.file + decision.crop;
    assert.ok(!seen.has(key)); seen.add(key);
    counts[decision.disposition] = (counts[decision.disposition] ?? 0) + 1;
    const dataset = read(decision.file.replace(".json", ""));
    assert.equal(dataset.crops.find((c) => c.id === decision.crop).production.country, decision.atlas);
    assert.ok(existsSync(new URL("../src/agri-data/" + decision.evidenceFile, import.meta.url)));
    assert.ok(audit.notesByDataset[decision.file].every((note) => dataset.qualityNotes.includes(note)));
    if (decision.disposition === "retain_later_ministry_edition") {
      assert.ok(Math.abs(decision.preliminaryMinistry - decision.eurostat) <= audit.roundingTolerance);
    } else if (decision.disposition === "retain_vineyard_scope") {
      const vineyardTotal = dataset.crops.reduce((sum,c) => sum + c.production.country, 0);
      assert.equal(vineyardTotal + decision.pergola, decision.ministryAllGrapes);
      assert.ok(Math.abs(decision.eurostatAllGrapes - decision.ministryAllGrapes) <= audit.roundingTolerance);
    }
  }
  assert.deepEqual(counts, {retain_later_ministry_edition: 8, publisher_clarification_required: 2, retain_vineyard_scope: 12});
});

test("historical tomato changes preserve direction, missing data and zero baselines", async () => {
  const { historicalChange } = await import("../src/agri-data/statistics.ts");
  const before = read("vegetables-2024").crops.find((c) => c.id === "tomatoes").production;
  const after = read("vegetables-2025").crops.find((c) => c.id === "tomatoes").production;
  const change = historicalChange(before.country, after.country);
  assert.equal(change.absolute, -22909);
  assert.ok(Math.abs(change.percent - (-17.8775432343)) < 0.0001);
  assert.deepEqual(historicalChange(null, 5), {absolute:null,percent:null});
  assert.deepEqual(historicalChange(5, null), {absolute:null,percent:null});
  assert.deepEqual(historicalChange(0, 5), {absolute:5,percent:null});
  assert.deepEqual(historicalChange(5, 0), {absolute:-5,percent:-100});
  assert.deepEqual(historicalChange(10, 15), {absolute:5,percent:50});
  assert.deepEqual(historicalChange(10, 10), {absolute:0,percent:0});
});

test("focused map bounds contain the projected outline and preserve coordinate scale", async () => {
  const { toShapes } = await import("../src/agri-data/projection.ts");
  const map = toShapes(boundaries);
  for (const shape of map.shapes) {
    const [left,top,right,bottom] = shape.bounds;
    assert.ok(right > left && bottom > top);
    const numbers = shape.path.match(/-?[\d.]+/g).map(Number);
    for (let i=0;i<numbers.length;i+=2) {
      assert.ok(numbers[i] >= left-0.1 && numbers[i] <= right+0.1);
      assert.ok(numbers[i+1] >= top-0.1 && numbers[i+1] <= bottom+0.1);
    }
  }
});

test("multi-metric comparisons convert units, preserve missing data and exclude incompatible series", async () => {
  const { compareIndicators } = await import("../src/agri-data/statistics.ts");
  const a=read("vegetables-2024"), b=read("vegetables-2025");
  const metrics=compareIndicators(a,b,"tomatoes","BG42","BG42");
  assert.equal(metrics.length,3);
  const area=metrics.find((m)=>m.indicator.id==="area");
  assert.equal(area.valueB,14690);
  const yieldMetric=metrics.find((m)=>m.indicator.id==="yield");
  assert.equal(yieldMetric.valueB,2743.5);
  assert.equal(yieldMetric.shareB,null);
  const regions=compareIndicators(b,b,"tomatoes","BG42","BG41");
  const production=regions.find((m)=>m.indicator.id==="production");
  assert.equal(production.absolute,23459-57158);
  assert.equal(production.shareB,23459/105235);
  const missing=structuredClone(a); missing.crops.find((c)=>c.id==="tomatoes").area.values.BG42=null;
  assert.equal(compareIndicators(missing,b,"tomatoes","BG42","BG42").find((m)=>m.indicator.id==="area").absolute,null);
  const zero=structuredClone(a);zero.crops.find((c)=>c.id==="tomatoes").production.values.BG42=0;
  assert.equal(compareIndicators(zero,b,"tomatoes","BG42","BG42")[0].percent,null);
  assert.deepEqual(compareIndicators({...a,geoLevel:"ADM1"},b,"tomatoes","BG42","BG42"),[]);
  assert.deepEqual(compareIndicators({...a,boundaryVersion:"different"},b,"tomatoes","BG42","BG42"),[]);
});

test("regional ranks share ties and never rank missing observations", async () => {
  const { regionalRank } = await import("../src/agri-data/statistics.ts");
  const values={a:10,b:10,c:5,d:0,e:null};
  assert.deepEqual(regionalRank(values,"a"),{rank:1,count:4});
  assert.deepEqual(regionalRank(values,"c"),{rank:3,count:4});
  assert.deepEqual(regionalRank(values,"d"),{rank:4,count:4});
  assert.deepEqual(regionalRank(values,"e"),{rank:null,count:4});
});

test("every theme has compatible annual comparisons while definition breaks remain blocked", async () => {
  const { comparableIndicator, compareIndicators } = await import("../src/agri-data/statistics.ts");
  for (const [family,a,b] of [["vegetables",2024,2025],["fruits",2024,2025],["field-crops",2024,2025],["vine",2024,2025],["livestock",2024,2025],["beekeeping",2024,2025],["farm-structure",2020,2023]]) {
    const first=read(family+"-"+a), second=read(family+"-"+b);
    assert.ok(comparableIndicator(first,second,second.crops[0].id,second.indicators[0].id),family);
    assert.ok(compareIndicators(first,second,second.crops[0].id,"BG42","BG42").length,family);
  }
  const cattle=compareIndicators(read("livestock-2024"),read("livestock-2025"),"cattle","BG42","BG42")[0];
  assert.equal(cattle.valueB,176045);
  assert.equal(cattle.valueA,read("livestock-2024").crops[0].animals.values.BG42*1000);
  assert.equal(comparableIndicator(read("field-crops-2024"),read("field-crops-2025"),"silage-maize","production"),false);
  assert.equal(comparableIndicator(read("vegetables-2024"),read("vegetables-2025"),"melons","production"),false);
  assert.equal(comparableIndicator(read("fruits-2023"),read("orchard-provinces-2023"),"apples","area"),false);
});

test("rank labels use natural Bulgarian wording for regions and provinces", async () => {
  const { formatRegionalRank } = await import("../src/agri-data/statistics.ts");
  assert.equal(formatRegionalRank(2,"Производство"),"Производство · 2-ро място");
  assert.equal(formatRegionalRank(1,"Площ"),"Площ · 1-во място");
  assert.equal(formatRegionalRank(6,"Среден добив"),"Среден добив · 6-то място");
  assert.equal(formatRegionalRank(20,"Площ"),"Площ · 20-то място");
  assert.equal(formatRegionalRank(28,"Площ"),"Площ · 28-мо място");
  assert.equal(formatRegionalRank(12,"Площ"),"Площ · 12-то място");
  assert.equal(formatRegionalRank(21,"Площ"),"Площ · 21-во място");
  assert.equal(formatRegionalRank(null,"Площ"),"");
});
