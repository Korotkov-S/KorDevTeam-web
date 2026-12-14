import { useState } from "react";
import { articleCalculations } from "../lib/editorialCalculators";
import { EditorialCalculator } from "./EditorialCalculator";
import { OrderExchangeCheck } from "./OrderExchangeCheck";

const auditChecks = [
  { area: "Критический сценарий", evidence: "В тестовой среде заявка дошла от формы до CRM и ответственного. Известно, что увидит пользователь при ошибке." },
  { area: "Доступы и интеграции", evidence: "У ключевых систем есть владельцы. Команда знает, где сменить ключ и как отозвать лишний доступ." },
  { area: "Резервные копии", evidence: "Есть свежая копия, а тестовое восстановление подтвердило, что нужные данные открываются." },
  { area: "Релиз и откат", evidence: "Известно, что изменилось, как проверить выпуск и как восстановить предыдущую версию." },
  { area: "Мониторинг", evidence: "У ошибки есть уведомление и ответственный. По журналу можно проследить один пример от начала до результата." },
  { area: "Поиск и аналитика", evidence: "Обновлённые публичные страницы открываются, адреса и правила индексации верны, контрольное действие видно в аналитике." },
  { area: "Функция с ИИ", evidence: "Если она есть, на контрольных примерах проверены точность, обработка отказов и передача спорных случаев человеку." },
];

function TechnicalAuditChecklist() {
  const [checked, setChecked] = useState<ReadonlySet<string>>(() => new Set());

  function update(area: string, verified: boolean) {
    setChecked(previous => {
      const updated = new Set(previous);
      if (verified) updated.add(area);
      else updated.delete(area);
      return updated;
    });
  }

  return (
    <section id="technical-audit-checklist" aria-labelledby="technical-audit-checklist-title"
      className="mb-12 min-w-0 scroll-mt-28 rounded-[2rem] border border-border bg-background p-5 text-[var(--public-ink)] sm:p-8">
      <h2 id="technical-audit-checklist-title" className="text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
        Чек-лист после изменений на сайте и в автоматизации
      </h2>
      <p className="mt-3 leading-relaxed text-[var(--public-subtle)]">
        Отмечайте только пункты, для которых уже есть подтверждение. Неприменимые к вашей системе проверки можно пропустить.
      </p>
      <ul className="mt-5 divide-y divide-border border-y border-border">
        {auditChecks.map(({ area, evidence }) => (
          <li key={area}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 py-3">
              <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--public-blue)]"
                checked={checked.has(area)} onChange={event => update(area, event.currentTarget.checked)} />
              <span>
                <span className="block font-semibold">{area}</span>
                <span className="mt-1 block text-sm leading-relaxed text-[var(--public-subtle)]">{evidence}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm font-semibold" aria-live="polite">
        Отмечено {checked.size} из {auditChecks.length}
      </p>
    </section>
  );
}

export function ArticleTools({ slug }: { slug?: string }) {
  if (slug === "1c-website-order-exchange-errors") return <OrderExchangeCheck />;
  if (slug === "ai-ops-business-automation-audit") return <TechnicalAuditChecklist />;
  const model = slug ? articleCalculations.get(slug) : undefined;
  return model ? <EditorialCalculator key={model.id} model={model} /> : null;
}
