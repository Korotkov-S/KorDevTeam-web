import { EventEmitter } from "node:events";
import { e015Search } from "../../lib/e015";
import type {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from "express";
import assert from "node:assert/strict";
import test from "node:test";
import { resetTestDatabase } from "../db/testDatabase";
import { trafficDaily } from "../db/schema";
import { getDb } from "../db/client";
import { TEAM_FLAG } from "../../lib/teamTraffic";
import {
  classifyDocument,
  countDocument,
  flushDocuments,
  trackVkLanding,
} from "./server";
import { compareDay, googleDays, metrikaDays, yandexDays } from "./daily";
import { readCrosscheck, storeDays } from "./report";
import { moscowDay } from "./time";

const from = "2026-12-11",
  to = "2026-12-17";
const doc = (headers: Record<string, string> = {}, path = "/") =>
  new Request("https://kordev.team" + path, {
    headers: {
      accept: "text/html",
      "user-agent": "Mozilla/5.0",
      "sec-fetch-dest": "document",
      ...headers,
    },
  });

test("traffic buckets are disjoint, independent of VPN and do not retain URLs", () => {
  assert.equal(classifyDocument(doc({ "x-country": "US" }), 200), "web");
  assert.equal(
    classifyDocument(doc({ cookie: "another=1; " + TEAM_FLAG + "=1" }), 200),
    "team",
  );
  assert.equal(
    classifyDocument(doc({ cookie: TEAM_FLAG + "=10" }), 200),
    "web",
  );
  assert.equal(
    classifyDocument(doc({ "user-agent": "Mozilla/5.0 Googlebot" }), 200),
    "bot",
  );
  assert.equal(
    classifyDocument(doc({ referer: "https://google.com.evil.test" }), 200),
    "web",
  );
  assert.equal(
    classifyDocument(doc({ referer: "https://www.google.com/?q=secret" }), 200),
    "google",
  );
  assert.equal(
    classifyDocument(doc({ referer: "https://yandex.ru/search/" }), 200),
    "yandex",
  );
  assert.equal(
    classifyDocument(doc({ "sec-fetch-dest": "empty" }), 200),
    "other",
  );
  assert.equal(classifyDocument(doc({ "sec-purpose": "prefetch" }), 200), null);
  assert.equal(classifyDocument(doc({}, "/admin/seo/"), 200), null);
  assert.equal(classifyDocument(doc(), 404), null);
});

test("hourly Google rows roll over at Moscow midnight and keep uncertain dates", () => {
  const input = {
    rows: [
      { keys: ["2026-12-10T12:00:00-08:00"], clicks: 4, impressions: 9 },
      { keys: ["2026-12-10T13:00:00-08:00"], clicks: 1, impressions: 4 },
      { keys: ["2026-12-16T21:00:00-08:00"], clicks: 1, impressions: 6 },
      { keys: ["2026-12-17T13:00:00-08:00"], clicks: 8, impressions: 9 },
    ],
    metadata: { firstIncompleteHour: "2026-12-17T09:00:00-08:00" },
  };
  assert.deepEqual(
    googleDays(input, from, to).map((r) => [
      r.day,
      r.counts.clicks,
      r.provisional,
    ]),
    [
      [from, 1, false],
      [to, 1, true],
    ],
  );
  assert.throws(() =>
    googleDays({ rows: [input.rows[0], input.rows[0]] }, from, to),
  );
});

test("missing Webmaster data stays unknown, Metrika zero requires complete report", () => {
  const date = to + "T00:00:00+03:00";
  const y = yandexDays(
    {
      indicators: {
        TOTAL_SHOWS: [{ date, value: 10 }],
        TOTAL_CLICKS: [{ date, value: 1 }],
      },
    },
    from,
    to,
  );
  const m = metrikaDays(
    {
      totals: [{ observationDate: to, metrics: [2], dimensionLabel: "all" }],
      engines: [
        { observationDate: to, metrics: [1], dimensionLabel: "Google" },
      ],
    },
    from,
    to,
  );
  const row = compareDay(to, [...m, ...y]);
  assert.equal(row.yandex.gap, 1);
  assert.equal(row.yandex.provisional, true);
  assert.equal(row.google.gap, null);
  assert.equal(row.google.visits, 1);
  assert.equal(row.html, null);
  assert.equal(compareDay(from, m).visits, 0);
  assert.equal(compareDay(to, y).yandex.gap, null);
});

test(
  "database merges HTML counts, replaces daily API rows and keeps missing days blank",
  {
    skip: !process.env.TEST_DATABASE_URL,
  },
  async () => {
    const url = process.env.TEST_DATABASE_URL!;
    await resetTestDatabase(url);
    process.env.DATABASE_URL = url;
    countDocument(doc({}, "/services/?private=discard"), 200);
    countDocument(doc({ cookie: TEAM_FLAG + "=1" }), 200);
    await flushDocuments();
    countDocument(doc(), 200);
    await flushDocuments();
    const [server] = await getDb().select().from(trafficDaily);
    assert.deepEqual(server.counts, { web: 2, team: 1 });
    assert.equal(server.day, moscowDay(Date.now()));
    const headers: Record<string, string> = {
      host: "kordev.team",
      accept: "text/html",
      "user-agent": "Mozilla/5.0",
    };
    const request = {
      path: "/",
      originalUrl: "/" + e015Search + "&anything=discard",
      method: "GET",
      get: (key: string) => headers[key],
    } as unknown as ExpressRequest;
    const response = Object.assign(new EventEmitter(), {
      statusCode: 200,
      getHeader: () => "text/html",
    });
    trackVkLanding(request, response as unknown as ExpressResponse, () => {});
    response.emit("finish");
    await flushDocuments();
    const current = await readCrosscheck();
    assert.equal(current.vkLanding[0].counts?.html, 1);
    assert.equal(current.vkLanding[1].counts, null);
    const [combined] = await getDb().select().from(trafficDaily);
    assert.deepEqual(combined.counts, { web: 2, team: 1, e015_html: 1 });
    const rows = metrikaDays({ totals: [], engines: [] }, from, to);
    await storeDays(rows);
    rows[6].counts.visits = 2;
    await storeDays(rows);
    const data = await readCrosscheck(new Date("2026-12-18T06:00:00Z"));
    assert.equal(data.rows.length, 7);
    assert.equal(data.rows[0].visits, 2);
    assert.equal(data.rows[0].google.clicks, null);
  },
);
