import { Download } from "lucide-react";
import { Link } from "react-router-dom";

const scenarios = [
  {
    symptom: "Заказ не появился в 1С",
    steps: [
      "Найдите заказ на сайте. Запишите его идентификатор, время создания и статус, при котором он должен уйти в 1С.",
      "По журналу обмена выясните, подготовил ли сайт заказ к отправке и приняла ли 1С этот пакет. Зафиксируйте последнее успешное действие и текст ошибки, если она есть.",
      "Проверьте в 1С связь с исходным идентификатором. Если результат отправки неизвестен, сначала выясните, создался ли документ, и только потом решайте, нужен ли повтор.",
    ],
  },
  {
    symptom: "Сумма заказа на сайте и в 1С отличается",
    steps: [
      "Сравните сохранённый заказ, отправленные данные и документ 1С за один и тот же момент. Проверьте позиции, количество, единицы измерения и цену каждой строки.",
      "Сверьте скидки, налоги, округление и дополнительные услуги. Отметьте первую строку, в которой значения разошлись.",
      "Проверьте, как пересчитывается эта строка, и повторите сверку на похожем заказе с другим количеством товара.",
    ],
  },
  {
    symptom: "Доставка посчиталась дважды",
    steps: [
      "Проверьте, входит ли доставка в сумму заказа на сайте и передаётся ли она отдельной строкой. Сверьте подъём как отдельную услугу.",
      "Сравните сумму доставки в отправленных данных и в документе 1С. Уточните, переносит ли 1С готовую сумму или рассчитывает доставку самостоятельно.",
      "Проверьте исходный сценарий и изменение способа доставки на тестовом заказе. В итоговой сумме доставка должна учитываться один раз.",
    ],
  },
  {
    symptom: "После повтора в 1С появился дубль заказа",
    steps: [
      "Сопоставьте оба документа с идентификатором заказа на сайте. В журнале сравните время, ключи отправки и ответы 1С.",
      "Выясните, создался ли первый документ до потери ответа и по какому признаку повторная обработка должна найти уже созданный документ.",
      "В тестовой среде повторите передачу одного заказа после сбоя. Тот же заказ должен обрабатываться без создания второго документа.",
    ],
  },
];

export function OrderExchangeCheck() {
  return (
    <section
      id="order-exchange-check"
      aria-labelledby="order-exchange-check-title"
      className="mb-12 scroll-mt-28 rounded-[2rem] border border-border bg-background p-5 text-[var(--public-ink)] sm:p-8"
    >
      <h2 id="order-exchange-check-title" className="text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
        Диагностика обмена заказами с 1С
      </h2>
      <p className="mt-3 text-base leading-relaxed text-[var(--public-subtle)]">
        Если заказ с сайта не появился в 1С или его данные разошлись, сравните сохранённый заказ, отправленный пакет и документ в 1С. В журнале обмена найдите первый шаг, на котором возникла ошибка.
      </p>
      <p className="mt-2 text-sm text-[var(--public-subtle)]">Выберите симптом, чтобы открыть порядок проверки.</p>

      <div className="mt-5 divide-y divide-border border-y border-border">
        {scenarios.map(({ symptom, steps }) => (
          <details key={symptom} name="order-exchange-symptom" className="group">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-md py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--public-blue)] [&::-webkit-details-marker]:hidden">
              {symptom}
              <span aria-hidden="true" className="shrink-0 text-xl font-normal text-[var(--public-blue)] group-open:hidden">+</span>
              <span aria-hidden="true" className="hidden shrink-0 text-xl font-normal text-[var(--public-blue)] group-open:inline">−</span>
            </summary>
            <ol className="list-decimal space-y-2 pb-5 pl-6 text-base leading-relaxed marker:font-semibold">
              {steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </details>
        ))}
      </div>

      <div className="mt-6 rounded-2xl bg-muted p-4 sm:p-5">
        <h3 className="font-semibold">Как проверяли в «Стройреме»</h3>
        <p className="mt-2 text-sm leading-relaxed sm:text-base">
          В магазине требовалось сверить вес заказа и доставку на сайте и в 1С. Мы разделили расчёт доставки и подъёма, исправили выгрузку заказов и проверили изменения в тестовой среде перед выпуском.
        </p>
        <Link to="/cases/stroyrem/" className="mt-2 inline-flex min-h-11 items-center font-semibold text-[var(--public-blue)] underline underline-offset-4">
          Читать кейс «Стройрем»
        </Link>
      </div>

      <a href="/downloads/1c-order-exchange-checklist.csv" download className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md font-semibold text-[var(--public-blue)] underline underline-offset-4">
        <Download aria-hidden="true" className="size-4 shrink-0" />
        Скачать шаблон сверки (CSV)
      </a>
    </section>
  );
}
