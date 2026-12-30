import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { can, isRole } from "../src/admin/permissions.ts";
import { deploymentResult, exportDataset } from "../src/admin/release.ts";

test("editor and viewer cannot publish or grant access; publisher cannot manage staff", () => {
  for (const role of ["viewer", "editor"]) {
    assert.equal(can(role, "publish"), false);
    assert.equal(can(role, "manage"), false);
  }
  assert.equal(can("viewer", "draft"), false);
  assert.equal(can("editor", "draft"), true);
  assert.equal(can("publisher", "publish"), true);
  assert.equal(can("publisher", "manage"), false);
  assert.equal(can("owner", "manage"), true);
  for (const invalid of ["admin", "", null, {}, "OWNER"])
    assert.equal(isRole(invalid), false);
});
test("failed or mismatched deployment preserves the live release; only exact deployed identity promotes it", () => {
  const release = {
    id: "release-2",
    state: "deploying",
    revision: "revision-2",
  };
  for (const actual of [null, "release-1", "unrelated"]) {
    const result = deploymentResult("release-1", release, actual);
    assert.equal(result.live, "release-1");
    assert.equal(result.candidate.state, "failed");
  }
  assert.equal(
    deploymentResult("release-1", release, "release-2").live,
    "release-2",
  );
  assert.throws(() =>
    deploymentResult("release-1", { ...release, state: "queued" }, "release-2"),
  );
});
test("vegetables draft export preserves source precision, totals, missing values and schema", () => {
  const dataset = JSON.parse(
    readFileSync(
      new URL("../src/agri-data/data/vegetables-2025.json", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(JSON.parse(exportDataset(dataset)), dataset);
  const missing = structuredClone(dataset);
  missing.crops[0].production.values.BG31 = null;
  missing.crops[0].production.values.BG32 = 0;
  const result = JSON.parse(exportDataset(missing));
  assert.equal(result.crops[0].production.values.BG31, null);
  assert.equal(result.crops[0].production.values.BG32, 0);
  assert.deepEqual(result.source, dataset.source);
  assert.equal(result.crops[0].production.country, 105235);
});
