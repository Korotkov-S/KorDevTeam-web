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
  const yesterday = shiftDay(moscowDay(+now), -1);
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(yesterday, -i));
  const records = await getDb()
    .select()
    .from(trafficDaily)
    .where(between(trafficDaily.day, days[6], yesterday));
  const latest = (source: string) => {
    const times = records
      .filter((r) => r.source === source)
      .map((r) => +r.checkedAt);
    return times.length ? new Date(Math.max(...times)).toISOString() : null;
  };
  return {
    rows: days.map((day) => compareDay(day, records)),
    updated: {
      google: latest("google"),
      yandex: latest("yandex"),
      metrika: latest("metrika"),
    },
  };
}
