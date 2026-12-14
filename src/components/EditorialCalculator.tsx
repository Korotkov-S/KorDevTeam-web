import { useState } from "react";
import { readCalculationField, type EditorialCalculation } from "../lib/editorialCalculators";

export function EditorialCalculator({ model }: { model: EditorialCalculation }) {
  const defaults = Object.fromEntries(model.fields.map(field => [field.key, field.initial]));
  const [input, setInput] = useState(defaults);
  const fields = model.fields.map(field => ({ ...field, value: readCalculationField(field, input[field.key] ?? "") }));
  const results = fields.every(field => field.value !== null)
    ? model.calculate(Object.fromEntries(fields.map(field => [field.key, Number(field.value)])))
    : null;

  return (
    <section id={model.id} aria-labelledby={`${model.id}-title`}
      className="mb-12 min-w-0 scroll-mt-28 rounded-[2rem] border border-border bg-background p-5 text-[var(--public-ink)] sm:p-8">
      <h2 id={`${model.id}-title`} className="text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">{model.title}</h2>
      <p className="mt-3 leading-relaxed text-[var(--public-subtle)]">{model.intro}</p>
      <fieldset className="mt-6 min-w-0">
        <legend className="mb-3 font-semibold">Данные для расчёта</legend>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          {fields.map(field => {
            const invalid = field.value === null;
            const errorId = `${model.id}-${field.key}-error`;
            return (
              <label key={field.key} className="flex min-w-0 flex-col gap-2 text-sm font-medium">
                <span>{field.label}</span>
                <input type="text" inputMode={field.whole ? "numeric" : "decimal"}
                  className="mt-auto min-h-11 min-w-0 rounded-xl border border-border bg-[var(--public-bg)] px-3 text-base focus-visible:outline-2 focus-visible:outline-[var(--public-blue)]"
                  maxLength={20} value={input[field.key] ?? ""} aria-invalid={invalid || undefined}
                  aria-describedby={invalid ? errorId : undefined}
                  onChange={event => setInput({ ...input, [field.key]: event.currentTarget.value })} />
                {invalid && <span id={errorId} className="text-sm text-[var(--public-subtle)]">
                  {field.whole ? "Введите целое число" : "Введите число"} от {(field.minimum ?? 0).toLocaleString("ru-RU")} до {(field.maximum ?? 1_000_000_000).toLocaleString("ru-RU")}.
                </span>}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-6 rounded-2xl bg-muted p-4 sm:p-5" aria-live="polite">
        {results ? (
          <dl className="divide-y divide-border">
            {results.map(row => (
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0" key={row.label}>
                <dt className="text-sm sm:text-base">{row.label}</dt>
                <dd className="font-semibold tabular-nums">{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : <p>Проверьте выделенные поля, чтобы увидеть расчёт.</p>}
      </div>
      <p className="mt-4 text-sm leading-relaxed text-[var(--public-subtle)]">{model.method}</p>
      <button type="button" onClick={() => setInput(defaults)}
        className="mt-2 inline-flex min-h-11 items-center rounded-md font-semibold text-[var(--public-blue)] underline underline-offset-4">
        Вернуть значения примера
      </button>
    </section>
  );
}
