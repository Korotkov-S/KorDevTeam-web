import { e015Counter } from "./e015";
import { sql } from "drizzle-orm";
import { isTeamCookie } from "../../lib/teamTraffic";
import { getDb } from "../db/client";
import { moscowDay } from "./time";

export function classifyDocument(request: Request, status: number) {
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    status !== 200 ||
    url.hostname !== "kordev.team" ||
    /^\/(?:admin|api|mcp|assets)(?:\/|$)/i.test(url.pathname) ||
    !request.headers.get("accept")?.includes("text/html") ||
    /prefetch|prerender/i.test(
      [request.headers.get("purpose"), request.headers.get("sec-purpose")].join(
        " ",
      ),
    )
  )
    return null;
  if (isTeamCookie(request.headers.get("cookie") || "")) return "team";
  const ua = request.headers.get("user-agent") || "";
  if (
    !ua ||
    /bot|crawler|spider|slurp|preview|fetcher|lighthouse|curl\/|wget\/|python-|headless|puppeteer|playwright|uptime|monitor|httpclient|kordev|inspectiontool|validator|pagespeed/i.test(
      ua,
    )
  )
    return "bot";
  if (
    request.headers.get("sec-fetch-dest") !== "document" ||
    !/Mozilla\//i.test(ua)
  )
    return "other";
  let host = "";
  try {
    host = new URL(request.headers.get("referer") || "").hostname;
  } catch {
    /* no referrer */
  }
  if (/^(?:www\.)?google\.(?:com|ru|by|kz|com\.ua|de|co\.uk)$/.test(host))
    return "google";
  if (/^(?:www\.)?(?:yandex\.(?:ru|by|kz|com)|ya\.ru)$/.test(host))
    return "yandex";
  return "web";
}

// One bounded aggregate per day. No request object survives the synchronous classifier.
const pending = new Map<string, Record<string, number>>();
let flushing = false;
let timer: ReturnType<typeof setTimeout> | undefined;
export function countDocument(request: Request, status: number) {
  const kind = classifyDocument(request, status);
  if (kind) increment(kind);
}

// Keep tagged responses separate from the general HTML counters.
export const trackVkLanding = e015Counter((audience, result) => {
  increment("e015_" + (audience === "browser" ? result : audience));
});

function increment(kind: string) {
  if (!process.env.DATABASE_URL) return;
  const day = moscowDay(Date.now());
  const row = pending.get(day) ?? {};
  row[kind] = (row[kind] ?? 0) + 1;
  pending.set(day, row);
  schedule();
}
function schedule() {
  if (!timer && !flushing) {
    timer = setTimeout(() => {
      timer = undefined;
      void flushDocuments();
    }, 10000);
    timer.unref();
  }
}
export async function flushDocuments() {
  if (flushing) return;
  flushing = true;
  for (const [day, counts] of [...pending]) {
    pending.delete(day);
    try {
      await getDb().execute(sql`INSERT INTO traffic_daily(day, source, counts)
        VALUES (${day}, 'server', ${JSON.stringify(counts)}::jsonb)
        ON CONFLICT(day,source) DO UPDATE SET checked_at=now(),counts=(
          SELECT jsonb_object_agg(k,coalesce((traffic_daily.counts->>k)::bigint,0)+coalesce((excluded.counts->>k)::bigint,0))
          FROM jsonb_object_keys(traffic_daily.counts || excluded.counts) AS keys(k)
        )`);
    } catch {
      console.warn("traffic_aggregate_write_failed");
      if (moscowDay(Date.now() - 86400000) <= day) {
        const retry = pending.get(day) ?? {};
        for (const [k, n] of Object.entries(counts))
          retry[k] = (retry[k] ?? 0) + n;
        pending.set(day, retry);
      }
    }
  }
  flushing = false;
  if (pending.size) schedule();
}
