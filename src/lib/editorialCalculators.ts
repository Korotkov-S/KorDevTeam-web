export type CalculationField = {
  key: string;
  label: string;
  initial: string;
  minimum?: number;
  maximum?: number;
  whole?: boolean;
};

export type CalculationResult = {
  label: string;
  value: string;
};

export type EditorialCalculation = {
  id: string;
  title: string;
  intro: string;
  method: string;
  fields: readonly CalculationField[];
  calculate: (fields: Record<string, number>) => CalculationResult[];
};

const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const rubles = new Intl.NumberFormat("ru-RU", {
  style: "currency", currency: "RUB", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

function formatNumber(value: number): string {
  return number.format(value);
}

function money(label: string, value: number): CalculationResult {
  return { label, value: rubles.format(value) };
}

export function readCalculationField(field: CalculationField, input: string): number | null {
  const normalized = input.trim().replace(/[ \u00a0\u202f]/g, "").replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (value < (field.minimum ?? 0) || value > (field.maximum ?? 1_000_000_000) || (field.whole && !Number.isInteger(value))) return null;
  return value;
}

export const groupTourCalculation: EditorialCalculation = {
  id: "group-tour-estimate",
  title: "Калькулятор себестоимости группового тура",
  intro: "Сравните цену на туриста при разном размере группы. Транспорт и гид оплачиваются на всю группу, а питание и проживание в учебном примере рассчитываются на каждого участника.",
  method: "Себестоимость группы складывается из общих расходов, затрат на участников и проживания. Эту сумму делим на число оплачивающих туристов и добавляем наценку для расчёта цены. Ставки в примере условные.",
  fields: [
    { key: "tourists", label: "Оплачивающие туристы", initial: "30", minimum: 1, maximum: 10000, whole: true },
    { key: "guides", label: "Сопровождающие", initial: "2", maximum: 10000, whole: true },
    { key: "nights", label: "Ночей проживания", initial: "0", maximum: 365, whole: true },
    { key: "room", label: "Проживание на человека за ночь, ₽", initial: "0" },
    { key: "fixed", label: "Транспорт, гид и другие общие расходы, ₽", initial: "80000" },
    { key: "variable", label: "Питание и билеты на участника, ₽", initial: "1500" },
    { key: "markup", label: "Наценка к себестоимости, %", initial: "20", maximum: 1000 },
  ],
  calculate({ tourists, guides, nights, room, fixed, variable, markup }) {
    const participants = tourists + guides;
    const accommodation = participants * nights * room;
    const cost = fixed + participants * variable + accommodation;
    return [
      money("Себестоимость группы", cost),
      money("Себестоимость на туриста", cost / tourists),
      money("Цена на туриста с наценкой", cost * (1 + markup / 100) / tourists),
    ];
  },
};

const supportHours: EditorialCalculation = {
  id: "support-hours-calculator",
  title: "Калькулятор остатка часов технической поддержки",
  intro: "Сведите фактические часы и оценку оставшихся задач, чтобы заранее увидеть, хватает ли пакета до конца месяца.",
  method: "Остаток равен пакету за вычетом отработанного времени. Перерасход считаем по объёму задач на весь месяц. Дополнительные часы и ставку согласуют по договору.",
  fields: [
    { key: "packageHours", label: "Часов в пакете", initial: "20" },
    { key: "used", label: "Часов уже отработано", initial: "12" },
    { key: "planned", label: "Оценка оставшихся задач, ч", initial: "10" },
    { key: "rate", label: "Ставка доп. часа для примера, ₽", initial: "2200" },
  ],
  calculate({ packageHours, used, planned, rate }) {
    const remaining = Math.max(packageHours - used, 0);
    const alreadyOver = Math.max(used - packageHours, 0);
    const forecastOver = Math.max(used + planned - packageHours, 0);
    return [
      { label: "Остаток пакета сейчас", value: `${formatNumber(remaining)} ч` },
      { label: "Перерасход сейчас", value: `${formatNumber(alreadyOver)} ч` },
      { label: "Перерасход по прогнозу", value: `${formatNumber(forecastOver)} ч` },
      money("Доплата по выбранной ставке", forecastOver * rate),
    ];
  },
};

const automationPayback: EditorialCalculation = {
  id: "robotization-payback-calculator",
  title: "Калькулятор окупаемости роботизации",
  intro: "Задайте разовые затраты и годовые показатели. Сравните окупаемость с дополнительными продажами и при текущем объёме.",
  method: "Простой срок окупаемости равен затратам на запуск, делённым на чистый годовой эффект. В этом расчёте эффект одинаков каждый год. Налоги, стоимость денег и темп выхода на плановый выпуск оценивают отдельно.",
  fields: [
    { key: "investment", label: "Внедрение с запуском, млн ₽", initial: "8.4", minimum: 0.01 },
    { key: "savings", label: "Экономия в год, млн ₽", initial: "2.4" },
    { key: "margin", label: "Маржа с дополнительного объёма в год, млн ₽", initial: "1" },
    { key: "costs", label: "Дополнительные расходы в год, млн ₽", initial: "1" },
  ],
  calculate({ investment, savings, margin, costs }) {
    const operatingEffect = Math.round(savings * 100) - Math.round(costs * 100);
    const totalEffect = operatingEffect + Math.round(margin * 100);
    const payback = (effect: number) => effect > 0 ? `${formatNumber(investment * 100 / effect)} г.` : "Простой окупаемости нет";
    return [
      { label: "Годовой эффект с дополнительными продажами", value: `${formatNumber(totalEffect / 100)} млн ₽` },
      { label: "Окупаемость с дополнительными продажами", value: payback(totalEffect) },
      { label: "Окупаемость при текущем объёме", value: payback(operatingEffect) },
    ];
  },
};

const projectMargin: EditorialCalculation = {
  id: "project-margin-calculator",
  title: "Калькулятор рентабельности проекта по плану и факту",
  intro: "Сравните первоначальную оценку с прогнозом на завершение. Прогноз включает уже понесённые затраты и расходы, которые ещё предстоят.",
  method: "Результат равен выручке за вычетом выбранных расходов. Рентабельность считаем от выручки. Для прогноза используйте один и тот же состав затрат в плане и факте.",
  fields: [
    { key: "revenue", label: "Выручка по проекту, ₽", initial: "600000", minimum: 0.01 },
    { key: "plan", label: "Прямые затраты по плану, ₽", initial: "420000" },
    { key: "spent", label: "Фактические затраты к текущей дате, ₽", initial: "300000" },
    { key: "remaining", label: "Прямые затраты до завершения, ₽", initial: "180000" },
    { key: "overheads", label: "Доля общих расходов, ₽", initial: "60000" },
  ],
  calculate({ revenue, plan, spent, remaining, overheads }) {
    const plannedResult = revenue - plan;
    const forecast = revenue - spent - remaining;
    const percent = (value: number) => `${formatNumber(value / revenue * 100)}%`;
    return [
      { label: "Плановая рентабельность после прямых затрат", value: percent(plannedResult) },
      { label: "Прогноз рентабельности после прямых затрат", value: percent(forecast) },
      money("Прогноз результата с общими расходами", forecast - overheads),
      { label: "Прогноз рентабельности с общими расходами", value: percent(forecast - overheads) },
    ];
  },
};

const warehouseShipping: EditorialCalculation = {
  id: "warehouse-shipping-calculator",
  title: "Калькулятор стоимости одной отгрузки",
  intro: "Сравните две площадки при одинаковом числе отгрузок. Учтите аренду, смены, рейсы и расходы, которые появляются при переезде.",
  method: "Стоимость отгрузки равна месячным расходам, делённым на число отгрузок. Перед выбором площадки сравните также долю заказов, отгруженных вовремя.",
  fields: [
    { key: "shipments", label: "Отгрузок в месяц", initial: "5000", minimum: 1, whole: true },
    { key: "first", label: "Ближний склад, расходы в месяц, ₽", initial: "300000" },
    { key: "second", label: "Удалённый склад, расходы в месяц, ₽", initial: "270000" },
    { key: "extra", label: "Доп. расходы удалённого склада в месяц, ₽", initial: "35000" },
  ],
  calculate({ shipments, first, second, extra }) {
    const firstUnit = first / shipments;
    const secondUnit = (second + extra) / shipments;
    return [
      money("Отгрузка с ближнего склада", firstUnit),
      money("Отгрузка с удалённого склада", secondUnit),
      money("Разница на одну отгрузку", Math.abs(firstUnit - secondUnit)),
    ];
  },
};

export const articleCalculations = new Map<string, EditorialCalculation>([
  ["technical-support-debt-time-tracking", supportHours],
  ["production-robotization-payback", automationPayback],
  ["project-profitability-plan-fact", projectMargin],
  ["warehouse-automation-first-steps", warehouseShipping],
]);
