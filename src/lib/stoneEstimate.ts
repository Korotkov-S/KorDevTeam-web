export const stoneEstimatePath = "/tools/kalkulyator-izdeliy-iz-kamnya/";

export const exampleStoneRates = { materialPerSquareMetre: 8000, edgePerMetre: 950, cutoutEach: 2000 };

export const stoneEstimateFields = [
  { key: "length", label: "Длина, см", minimum: 1, maximum: 1000, step: 1, initial: "240" },
  { key: "width", label: "Ширина, см", minimum: 1, maximum: 500, step: 1, initial: "60" },
  { key: "edge", label: "Обработка кромки, м", minimum: 0, maximum: 30, step: 0.1, initial: "2.4" },
  { key: "cutouts", label: "Вырезы, шт.", minimum: 0, maximum: 20, step: 1, initial: "1" },
] as const;

export type StoneEstimateInput = Record<typeof stoneEstimateFields[number]["key"], string>;

export function estimateStoneProduct(input: StoneEstimateInput) {
  const values = stoneEstimateFields.map(field => {
    const raw = input[field.key].trim().replace(",", ".");
    if (!/^\d+(?:\.\d+)?$/.test(raw)) return NaN;
    const value = Number(raw);
    if (value < field.minimum || value > field.maximum) return NaN;
    const numberOfSteps = value / field.step;
    return Math.abs(numberOfSteps - Math.round(numberOfSteps)) < 0.000001 ? value : NaN;
  });
  if (values.some(value => !Number.isFinite(value))) return null;
  const [length, width, edge, cutouts] = values;
  const area = length * width / 10_000;
  const materialCost = Math.round(area * exampleStoneRates.materialPerSquareMetre);
  const edgeCost = Math.round(edge * exampleStoneRates.edgePerMetre);
  const cutoutCost = cutouts * exampleStoneRates.cutoutEach;
  return { area, edge, cutouts, materialCost, edgeCost, cutoutCost, total: materialCost + edgeCost + cutoutCost };
}
