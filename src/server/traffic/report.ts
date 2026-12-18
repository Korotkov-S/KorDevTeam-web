import { between, sql } from "drizzle-orm";
import { getDb } from "../db/client";
import { trafficDaily } from "../db/schema";
import { compareDay, type Snapshot } from "./daily";
import { moscowDay, shiftDay } from "./time";

export async function storeDays(rows: Snapshot[]) {
  if (!rows.length) throw Error("traffic_empty");
  await getDb()
    .insert(trafficDaily)
    .values(rows)
    .onConflictDoUpdate({
      target: [trafficDaily.day, trafficDaily.source],
      set: {
        counts: sql`excluded.counts`,
        checkedAt: sql`now()`,
        provisional: sql`excluded.provisional`,
      },
    });
}

export async function readCrosscheck(now = new Date()) {
  const today = moscowDay(+now);
  const yesterday = shiftDay(today, -1);
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(yesterday, -i));
  const records = await getDb()
    .select()
    .from(trafficDaily)
    .where(between(trafficDaily.day, days[6], today));
  const latest = (source: string) => {
    const times = records
      .filter((r) => r.day !== today)
      .filter((r) => r.source === source)
      .map((r) => +r.checkedAt);
    return times.length ? new Date(Math.max(...times)).toISOString() : null;
  };
  return {
    vkLanding: [today, ...days].map((day) => {
      const c = records.find(
        (r) => r.day === day && r.source === "server",
      )?.counts;
      if (!c || !Object.keys(c).some((key) => key.startsWith("e015_")))
        return { day, counts: null };
      return {
        day,
        counts: {
          html: c.e015_html ?? 0,
          redirect: c.e015_redirect ?? 0,
          cached: c.e015_cached ?? 0,
          client: c.e015_clientError ?? 0,
          server: c.e015_serverError ?? 0,
          aborted: c.e015_aborted ?? 0,
          other: c.e015_other ?? 0,
          team: c.e015_team ?? 0,
          automated: c.e015_automated ?? 0,
          unknown: c.e015_unknown ?? 0,
        },
      };
    }),
    rows: days.map((day) => compareDay(day, records)),
    updated: {
      google: latest("google"),
      yandex: latest("yandex"),
      metrika: latest("metrika"),
    },
  };
}
