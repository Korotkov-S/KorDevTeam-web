import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Section, SectionHeading } from "../components/public/Section";
import { estimateStoneProduct, exampleStoneRates, stoneEstimateFields, type StoneEstimateInput } from "../lib/stoneEstimate";

const defaults: StoneEstimateInput = { length: "240", width: "60", edge: "2.4", cutouts: "1" };
const currency = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const squareMetres = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 4 });

export function StoneEstimatePage() {
  const [input, setInput] = useState(defaults);
  const estimate = estimateStoneProduct(input);
  const rows = estimate ? [
    { name: "Материал", amount: estimate.materialCost, basis: `${squareMetres.format(estimate.area)} м² × ${currency.format(exampleStoneRates.materialPerSquareMetre)} ₽` },
    { name: "Кромка", amount: estimate.edgeCost, basis: `${squareMetres.format(estimate.edge)} м × ${currency.format(exampleStoneRates.edgePerMetre)} ₽` },
    { name: "Вырезы", amount: estimate.cutoutCost, basis: `${estimate.cutouts} шт. × ${currency.format(exampleStoneRates.cutoutEach)} ₽` },
  ] : [];

  return (
    <Section>
      <nav aria-label="Хлебные крошки" className="mb-8 flex flex-wrap gap-2 text-sm text-[var(--public-subtle)]">
        <Link className="underline underline-offset-4" to="/">Главная</Link>
        <span aria-hidden="true">/</span>
        <Link className="underline underline-offset-4" to="/services/calculator-development/">Разработка калькуляторов</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Пример сметы</span>
      </nav>
      <SectionHeading level={1} title="Калькулятор изделий из камня"
        description="Рассчитайте учебную смету прямоугольной столешницы. Меняйте размеры, длину кромки и количество вырезов." />
      <div className="mt-9 grid items-start gap-5 lg:grid-cols-2">
        <fieldset className="min-w-0 rounded-3xl border border-border bg-[var(--public-surface)] p-6 sm:p-8">
          <legend className="px-2 text-xl font-semibold">Параметры изделия</legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {stoneEstimateFields.map(field => (
              <label key={field.key} className="grid gap-2 text-sm font-medium">
                {field.label}
                <input
                  type="number"
                  inputMode={field.step === 1 ? "numeric" : "decimal"}
                  min={field.minimum}
                  max={field.maximum}
                  step={field.step}
                  value={input[field.key]}
                  onChange={event => setInput({ ...input, [field.key]: event.currentTarget.value })}
                  className="min-h-11 min-w-0 rounded-xl border border-border bg-[var(--public-bg)] px-3 text-base text-[var(--public-ink)] focus-visible:outline-2 focus-visible:outline-[var(--public-blue)]"
                />
              </label>
            ))}
          </div>
          <button type="button" onClick={() => setInput(defaults)}
            className="mt-5 min-h-11 font-semibold text-[var(--public-blue)] underline underline-offset-4">
            Вернуть пример
          </button>
        </fieldset>
        <div className="min-w-0 rounded-3xl border border-border bg-[var(--public-surface)] p-6 sm:p-8">
          <h2 className="text-xl font-semibold">Демонстрационная смета</h2>
          {estimate && (
            <dl className="mt-5 divide-y divide-border">
              {rows.map(row => (
                <div key={row.name} className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 py-3">
                  <dt>
                    <span className="block font-medium">{row.name}</span>
                    <span className="text-sm text-[var(--public-subtle)]">{row.basis}</span>
                  </dt>
                  <dd className="font-semibold tabular-nums">{currency.format(row.amount)} ₽</dd>
                </div>
              ))}
            </dl>
          )}
          <output className="mt-5 block border-t border-border pt-4 text-lg" aria-live="polite">
            {estimate ? <>Итого <strong className="ml-2 tabular-nums">{currency.format(estimate.total)} ₽</strong></> : "Проверьте значения в полях расчёта."}
          </output>
        </div>
      </div>
      <div className="mt-8 max-w-3xl space-y-5 text-[var(--public-subtle)]">
        <p>В примере используются учебные ставки. В рабочей смете производитель задаёт свой прайс, проверяет раскрой по слэбу и добавляет нужные операции, доставку или монтаж.</p>
        <p className="flex flex-wrap gap-x-6 gap-y-3">
          <Link className="font-semibold text-[var(--public-blue)] underline underline-offset-4" to="/cases/stone-product-calculator/">
            Посмотреть кейс с чертежом и PDF‑КП
          </Link>
          <Link className="font-semibold text-[var(--public-blue)] underline underline-offset-4" to="/services/calculator-development/#contact">
            Обсудить калькулятор для своего бизнеса
          </Link>
        </p>
      </div>
    </Section>
  );
}
