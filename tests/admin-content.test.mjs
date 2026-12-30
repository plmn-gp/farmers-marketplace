import test from "node:test";
import assert from "node:assert/strict";
import {
  validateContent,
  publishedContent,
} from "../src/agri-data/site-content.ts";
test("published content round-trips and allowed theme changes preserve stable routes", () => {
  assert.deepEqual(validateContent(publishedContent), publishedContent);
  const draft = structuredClone(publishedContent);
  draft.headline = "Ново заглавие";
  draft.themes.reverse();
  draft.themes[0].visible = false;
  assert.deepEqual(validateContent(draft), draft);
  assert.equal(publishedContent.headline, "Къде отглеждаме");
});
test("content validation rejects unknown/duplicate routes, no visible themes and unsupported crops", () => {
  for (const change of [
    (d) => (d.themes[0].slug = "invented-route"),
    (d) => (d.themes[1].slug = d.themes[0].slug),
    (d) => d.themes.forEach((t) => (t.visible = false)),
    (d) => (d.featuredCrop = "unsupported-crop"),
    (d) => (d.headline = " "),
    (d) => (d.seoDescription = "x".repeat(401)),
    (d) => d.themes.pop(),
  ]) {
    const draft = structuredClone(publishedContent);
    change(draft);
    assert.throws(() => validateContent(draft));
  }
});
