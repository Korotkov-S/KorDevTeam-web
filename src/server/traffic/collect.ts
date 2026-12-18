import { readSeoConfig } from "../seo-monitoring/config";
import { createGoogleSearchConsoleProvider } from "../seo-monitoring/providers/google";
import { createYandexWebmasterProvider } from "../seo-monitoring/providers/yandex";
import { createYandexMetrikaProvider } from "../seo-monitoring/providers/yandexMetrika";
import {
  googleDays,
  yandexDays,
  metrikaDays,
  compareDay,
  type Snapshot,
} from "./daily";
import { moscowDay, shiftDay } from "./time";
import { storeDays } from "./report";

// Overlap catches revisions. Only the existing daily free job invokes this, never a page load.
export async function collectTraffic(
  config: ReturnType<typeof readSeoConfig>,
  now = new Date(),
) {
  const to = shiftDay(moscowDay(+now), -1);
  const from = shiftDay(to, -9);
  const results: Snapshot[] = [];
  const failures: string[] = [];
  async function capture(source: string, load: () => Promise<Snapshot[]>) {
    try {
      const rows = await load();
      await storeDays(rows);
      results.push(...rows);
    } catch {
      failures.push(source);
    }
  }
  const { google, yandex, yandexMetrika } = config;
  if (google.enabled)
    await capture("google", async () =>
      googleDays(
        await createGoogleSearchConsoleProvider(google).hourlyWeb(
          shiftDay(from, -1),
          to,
        ),
        from,
        to,
      ),
    );
  if (yandex.enabled)
    await capture("yandex", async () =>
      yandexDays(
        await createYandexWebmasterProvider(yandex).siteHistory(from, to),
        from,
        to,
      ),
    );
  if (yandexMetrika.enabled)
    await capture("metrika", async () =>
      metrikaDays(
        await createYandexMetrikaProvider(yandexMetrika).siteVisits(from, to),
        from,
        to,
      ),
    );
  for (let day = from; day <= to; day = shiftDay(day, 1)) {
    const row = compareDay(day, results);
    for (const engine of ["google", "yandex"] as const) {
      const { gap, provisional } = row[engine];
      if (gap !== null && gap !== 0)
        console.info(
          JSON.stringify({
            event: "traffic_difference",
            day,
            engine,
            gap,
            provisional,
          }),
        );
    }
  }
  if (failures.length)
    console.warn("traffic_sources_unavailable", failures.join(","));
  return { stored: results.length, failures };
}
