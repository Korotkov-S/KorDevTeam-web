import assert from "node:assert/strict";
import { test } from "node:test";
import { estimateStoneProduct } from "./stoneEstimate";

const sample = { length: "240", width: "60", edge: "2.4", cutouts: "1" };

test("calculates the example from centimetres and item counts without mixing units", () => {
  assert.deepEqual(estimateStoneProduct(sample), {
    area: 1.44, edge: 2.4, cutouts: 1, materialCost: 11520, edgeCost: 2280, cutoutCost: 2000, total: 15800,
  });
  assert.equal(estimateStoneProduct({ ...sample, length: "300", edge: "2,4", cutouts: "0" })?.total, 16680);
});

test("invalid or cleared inputs produce no estimate", () => {
  assert.equal(estimateStoneProduct({ ...sample, length: "" }), null);
  assert.equal(estimateStoneProduct({ ...sample, width: "501" }), null);
  assert.equal(estimateStoneProduct({ ...sample, edge: "-1" }), null);
  assert.equal(estimateStoneProduct({ ...sample, edge: "0.05" }), null);
  assert.equal(estimateStoneProduct({ ...sample, cutouts: "1.5" }), null);
});
