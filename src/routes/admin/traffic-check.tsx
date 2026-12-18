import React, { useEffect, useState } from "react";
import { teamBrowser, setTeamBrowser } from "../../lib/teamTraffic";
import type { readCrosscheck } from "../../server/traffic/report";
import { Panel } from "./seo-shared";

type Report = Awaited<ReturnType<typeof readCrosscheck>>;
type Pair = Report["rows"][number]["google"];

function TeamControl() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    setEnabled(teamBrowser());
  }, []);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-4">
      <div className="max-w-xl">
        <h3 className="font-semibold">
          {enabled ? "Браузер команды" : "Исключение своих визитов"}
        </h3>
        <p className="text-sm">
          Метка действует 90 дней при любом VPN. После обновления открытых
          вкладок визиты исключаются из Метрики и счётчиков контента, а загрузки
          попадают в «Команду».
        </p>
        {error && (
          <p role="alert">
            Не удалось сохранить настройку. Проверьте разрешение cookie для
            сайта.
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={enabled === null}
        aria-pressed={!!enabled}
        className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-secondary"
        onClick={() => {
          const ok = setTeamBrowser(!enabled);
          setError(!ok);
          if (ok) setEnabled(!enabled);
        }}
      >
        {enabled ? "Снять метку" : "Отметить как командный"}
      </button>
    </div>
  );
}

function Weekly({ rows }: { rows: Report["rows"] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {(["google", "yandex"] as const).map((key) => {
        const days = rows.filter((r) => r[key].gap !== null);
        const sum = (field: "clicks" | "visits") =>
          days.reduce((n, r) => n + (r[key][field] ?? 0), 0);
        return (
          <div key={key} className="rounded-xl border border-border p-3">
            <h3 className="font-semibold">
              {key === "google" ? "Google" : "Яндекс"}
            </h3>
            <div className="mt-1 text-sm">
              Клики <b>{days.length ? sum("clicks") : "—"}</b> · Визиты{" "}
              <b>{days.length ? sum("visits") : "—"}</b>
            </div>
            <p className="text-xs text-muted-foreground">
              Сопоставлено дней {days.length} из {rows.length}
              {days.some((r) => r[key].provisional)
                ? " · есть предварительные"
                : ""}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function Comparison({ pair }: { pair: Pair }) {
  return (
    <span>
      {pair.clicks ?? "—"}
      {pair.provisional ? "*" : ""} / {pair.visits ?? "—"}
      {pair.gap !== null && pair.gap !== 0 && (
        <span className="ml-2 rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-950">
          {pair.gap > 0 ? "+" : ""}
          {pair.gap}
        </span>
      )}
    </span>
  );
}

export function TrafficCheck({ report }: { report?: Report | null }) {
  const date = new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Europe/Moscow",
  });
  return (
    <Panel title="Сверка трафика за 7 полных дней">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Весь сайт · все страны · МСК. Фильтры ниже относятся к подробным
          отчётам.
        </p>
        {report ? (
          <>
            <Weekly rows={report.rows} />
            <div className="space-y-2 lg:hidden">
              {report.rows.map((r) => (
                <details
                  key={r.day}
                  className="rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <summary className="cursor-pointer font-medium">
                    {date.format(new Date(r.day))} · Визиты {r.visits ?? "—"}{" "}
                    {r.google.gap || r.yandex.gap ? "· Есть разница" : ""}
                  </summary>
                  <dl className="mt-2 grid grid-cols-[1fr_auto] gap-1">
                    <dt>Google / Метрика</dt>
                    <dd>
                      <Comparison pair={r.google} />
                    </dd>
                    <dt>Яндекс / Метрика</dt>
                    <dd>
                      <Comparison pair={r.yandex} />
                    </dd>
                    <dt>HTML браузеров</dt>
                    <dd>{r.html ?? "—"}</dd>
                    <dt>Команда</dt>
                    <dd>{r.server ? (r.server.team ?? 0) : "—"}</dd>
                    <dt>Роботы и тесты</dt>
                    <dd>{r.server ? (r.server.bot ?? 0) : "—"}</dd>
                    <dt>Прочие HTML</dt>
                    <dd>{r.server ? (r.server.other ?? 0) : "—"}</dd>
                  </dl>
                </details>
              ))}
            </div>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
                <thead>
                  <tr>
                    {[
                      "Дата",
                      "Google / Метрика",
                      "Яндекс / Метрика",
                      "Все визиты",
                      "HTML браузеров",
                      "Команда",
                      "Роботы и тесты",
                      "Прочие HTML",
                    ].map((k) => (
                      <th key={k} scope="col" className="p-2">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((r) => (
                    <tr key={r.day} className="border-t border-border">
                      <th scope="row" className="p-2 font-medium">
                        {date.format(new Date(r.day))}
                      </th>
                      <td className="p-2">
                        <Comparison pair={r.google} />
                      </td>
                      <td className="p-2">
                        <Comparison pair={r.yandex} />
                      </td>
                      <td className="p-2">{r.visits ?? "—"}</td>
                      <td className="p-2">{r.html ?? "—"}</td>
                      {["team", "bot", "other"].map((k) => (
                        <td key={k} className="p-2">
                          {r.server ? (r.server[k] ?? 0) : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>
                В каждой паре указаны клики из поиска и визиты из него по
                последнему переходу. Выделена разница между ними. Один клик не
                всегда даёт отдельный визит.
              </p>
              <p>
                Сервер считает ответы HTML при открытии страниц, без переходов
                внутри приложения. Повторные открытия учитываются. Роботы
                определяются приблизительно. Первый день после запуска неполный.
              </p>
              <p>
                Прочерк означает отсутствие данных. Звёздочкой отмечены
                предварительные цифры. Для Яндекса это последние четыре дня.
              </p>
              <p>
                Обновлено{" "}
                {Object.entries(report.updated)
                  .map(
                    ([key, value]) =>
                      (({
                        google: "Google",
                        yandex: "Яндекс",
                        metrika: "Метрика",
                      })[key] ?? key) +
                      " " +
                      (value
                        ? new Date(value).toLocaleString("ru-RU", {
                            timeZone: "Europe/Moscow",
                            dateStyle: "short",
                            timeStyle: "short",
                          })
                        : "—"),
                  )
                  .join(" · ")}
              </p>
            </div>
          </>
        ) : (
          <p>Сверка пока недоступна.</p>
        )}
        <TeamControl />
      </div>
    </Panel>
  );
}

export function VkLanding({ report }: { report?: Report | null }) {
  const rows = report?.vkLanding;
  return (
    <Panel title="VK · IT-аутсорсинг · E015">
      <p className="text-sm text-muted-foreground">
        Ответы сервера по ссылке объявления за сегодня и семь прошлых дней по
        Москве. Повторные запросы учитываются. Выдача HTML не подтверждает, что
        человек увидел страницу.
      </p>
      {!rows ? (
        <p>Сверка пока недоступна.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
            <thead>
              <tr>
                {[
                  "Дата",
                  "HTML 200",
                  "Редиректы 3xx",
                  "Кэш 304",
                  "Ошибки 4xx",
                  "Ошибки 5xx",
                  "Обрывы",
                  "Прочие",
                  "Команда",
                  "Роботы",
                  "Не определено",
                ].map((label) => (
                  <th key={label} scope="col" className="p-2">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ day, counts }, index) => (
                <tr key={day} className="border-t border-border">
                  <th scope="row" className="p-2 font-medium">
                    {index === 0
                      ? "Сегодня"
                      : day.slice(5).split("-").reverse().join(".")}
                  </th>
                  {(
                    [
                      "html",
                      "redirect",
                      "cached",
                      "client",
                      "server",
                      "aborted",
                      "other",
                      "team",
                      "automated",
                      "unknown",
                    ] as const
                  ).map((key) => (
                    <td className="p-2" key={key}>
                      {counts?.[key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        Прочерк означает отсутствие записей E015. Запросы команды, известных
        роботов и неопознанных клиентов вынесены отдельно. Предзагрузка
        исключена.
      </p>
    </Panel>
  );
}
