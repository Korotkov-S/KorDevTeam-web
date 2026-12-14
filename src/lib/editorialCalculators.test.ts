import assert from "node:assert/strict";
import test from "node:test";
import { articleCalculations, groupTourCalculation, readCalculationField } from "./editorialCalculators";

const values = (slug: string, input: Record<string, number>) =>
  articleCalculations.get(slug)!.calculate(input).map(row => row.value.replace(/[\u00a0\u202f]/g, " "));

test("group-tour calculation matches both published group sizes and accounts for hotel nights", () => {
  const input = { tourists: 30, guides: 2, nights: 0, room: 0, fixed: 80000, variable: 1500, markup: 20 };
  const price = (fields: typeof input) => groupTourCalculation.calculate(fields)[2].value.replace(/[\u00a0\u202f]/g, " ");
  assert.equal(price(input), "5 120 ₽");
  assert.equal(price({ ...input, tourists: 25 }), "5 784 ₽");
  assert.equal(price({ ...input, nights: 2, room: 1500 }), "8 960 ₽");
});

test("calculator input accepts decimal commas and rejects invalid counts or zero denominators", () => {
  const tourists = groupTourCalculation.fields[0];
  assert.equal(readCalculationField(tourists, "0"), null);
  assert.equal(readCalculationField(tourists, "2,5"), null);
  assert.equal(readCalculationField(tourists, "10001"), null);
  assert.equal(readCalculationField(tourists, "1e3"), null);
  assert.equal(readCalculationField(tourists, " 1 000 "), 1000);
  assert.equal(readCalculationField(groupTourCalculation.fields[3], "1 500,25"), 1500.25);
  assert.equal(readCalculationField(groupTourCalculation.fields[3], ""), null);
});

test("support, profitability and warehouse results match the examples", () => {
  assert.deepEqual(values("technical-support-debt-time-tracking", { packageHours: 20, used: 12, planned: 10, rate: 2200 }),
    ["8 ч", "0 ч", "2 ч", "4 400 ₽"]);
  assert.deepEqual(values("technical-support-debt-time-tracking", { packageHours: 20, used: 22, planned: 0, rate: 2200 }),
    ["0 ч", "2 ч", "2 ч", "4 400 ₽"]);
  assert.deepEqual(values("project-profitability-plan-fact", { revenue: 600000, plan: 420000, spent: 300000, remaining: 180000, overheads: 60000 }),
    ["30%", "20%", "60 000 ₽", "10%"]);
  assert.deepEqual(values("warehouse-automation-first-steps", { shipments: 5000, first: 300000, second: 270000, extra: 35000 }),
    ["60 ₽", "61 ₽", "1 ₽"]);
});

test("robotization calculates both payback scenarios and treats decimal zero as no payback", () => {
  assert.deepEqual(values("production-robotization-payback", { investment: 8.4, savings: 2.4, margin: 1, costs: 1 }),
    ["2,4 млн ₽", "3,5 г.", "6 г."]);
  assert.deepEqual(values("production-robotization-payback", { investment: 1, savings: 0.1, margin: 0.2, costs: 0.3 }),
    ["0 млн ₽", "Простой окупаемости нет", "Простой окупаемости нет"]);
});
