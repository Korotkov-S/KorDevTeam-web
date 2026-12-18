import { z } from "zod";
import { moscowDay, shiftDay } from "./time";

const amount = z.number().int().nonnegative().safe();
const timestamp = z.string().datetime({ offset: true });
const point = z.object({ date: timestamp, value: amount });
const hour = z.object({
  keys: z.tuple([timestamp]),
  clicks: amount,
  impressions: amount,
});
export type Snapshot = {
  day: string;
  source: string;
  counts: Record<string, number>;
  provisional: boolean;
};

export function googleDays(raw: unknown, from: string, to: string): Snapshot[] {
  const { rows, metadata } = z
    .object({
      rows: z.array(hour).max(500),
      metadata: z
        .object({ firstIncompleteHour: timestamp.optional() })
        .optional(),
    })
    .parse(raw);
  const partial = metadata?.firstIncompleteHour;
  const result = new Map<string, Snapshot>();
  const hours = new Set<number>();
  for (const r of rows) {
    const time = Date.parse(r.keys[0]);
    if (hours.has(time)) throw Error("duplicate_hour");
    hours.add(time);
    const day = moscowDay(time);
    if (day < from || day > to) continue;
    const row = result.get(day) ?? {
      day,
      source: "google",
      counts: { clicks: 0, impressions: 0 },
      provisional: partial ? day >= moscowDay(Date.parse(partial)) : day === to,
    };
    row.counts.clicks += r.clicks;
    row.counts.impressions += r.impressions;
    result.set(day, row);
  }
  return [...result.values()];
}

export function yandexDays(raw: unknown, from: string, to: string): Snapshot[] {
  const { indicators } = z
    .object({
      indicators: z.object({
        TOTAL_SHOWS: z.array(point),
        TOTAL_CLICKS: z.array(point),
      }),
    })
    .parse(raw);
  const shows = new Map(
    indicators.TOTAL_SHOWS.map((r) => [moscowDay(Date.parse(r.date)), r.value]),
  );
  const clicks = new Map(
    indicators.TOTAL_CLICKS.map((r) => [
      moscowDay(Date.parse(r.date)),
      r.value,
    ]),
  );
  if (
    shows.size !== indicators.TOTAL_SHOWS.length ||
    clicks.size !== indicators.TOTAL_CLICKS.length
  )
    throw Error("duplicate_day");
  return [...shows].flatMap(([day, impressions]) =>
    day >= from && day <= to && clicks.has(day)
      ? [
          {
            day,
            source: "yandex",
            counts: { impressions, clicks: clicks.get(day)! },
            provisional: day > shiftDay(to, -4),
          },
        ]
      : [],
  );
}

type Metric = {
  observationDate: string;
  metrics: number[];
  dimensionLabel: string;
};
export function metrikaDays(
  raw: { totals: Metric[]; engines: Metric[] },
  from: string,
  to: string,
): Snapshot[] {
  const days = new Map<string, Snapshot>();
  // A complete, unsampled report omits dates with no visits.
  for (let day = from; day <= to; day = shiftDay(day, 1)) {
    days.set(day, {
      day,
      source: "metrika",
      counts: { visits: 0, google: 0, yandex: 0, other: 0 },
      provisional: false,
    });
  }
  for (const r of raw.totals)
    days.get(r.observationDate)!.counts.visits = amount.parse(r.metrics[0]);
  for (const r of raw.engines) {
    const key = /^google\b/i.test(r.dimensionLabel)
      ? "google"
      : /^(яндекс|yandex)/i.test(r.dimensionLabel)
        ? "yandex"
        : "other";
    days.get(r.observationDate)!.counts[key] += amount.parse(r.metrics[0]);
  }
  for (const { counts: c } of days.values()) {
    if (c.google + c.yandex + c.other > c.visits)
      throw Error("inconsistent_visits");
  }
  return [...days.values()];
}

export function compareDay(day: string, rows: Snapshot[]) {
  const pick = (source: string) =>
    rows.find((r) => r.source === source && r.day === day);
  const server = pick("server"),
    metrika = pick("metrika"),
    google = pick("google"),
    yandex = pick("yandex");
  function pair(source: "google" | "yandex") {
    const engine = pick(source);
    const visits = metrika?.counts[source] ?? null;
    const clicks = engine?.counts.clicks ?? null;
    return {
      visits,
      clicks,
      provisional: engine?.provisional ?? false,
      gap: clicks === null || visits === null ? null : clicks - visits,
    };
  }
  const s = server?.counts;
  return {
    day,
    google: pair("google"),
    yandex: pair("yandex"),
    incomplete: !google || !yandex || !metrika,
    visits: metrika?.counts.visits ?? null,
    html: s ? (s.web ?? 0) + (s.google ?? 0) + (s.yandex ?? 0) : null,
    server: s ?? null,
  };
}
