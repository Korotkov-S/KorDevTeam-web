import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import type { Request, Response } from "express";
import { e015Search } from "../../lib/e015";
import { TEAM_FLAG } from "../../lib/teamTraffic";
import { e015Counter } from "./e015";

function simulate(
  send: ReturnType<typeof e015Counter>,
  status = 200,
  headers: Record<string, string> = {},
  path = "/" + e015Search,
  abort = false,
  method = "GET",
) {
  const h: Record<string, string> = {
    host: "kordev.team",
    accept: "text/html",
    "user-agent": "Mozilla/5.0 VK",
    ...headers,
  };
  const req = {
    method,
    originalUrl: path,
    path: path.split("?")[0],
    get: (key: string) => h[key],
  } as unknown as Request;
  const res = Object.assign(new EventEmitter(), {
    statusCode: status,
    getHeader: () => "text/html; charset=utf-8",
  });
  let passed = 0;
  send(req, res as unknown as Response, () => {
    passed++;
  });
  assert.equal(passed, 1);
  res.emit(abort ? "close" : "finish");
  res.emit(abort ? "finish" : "close");
}
test("E015 counts each completion once, including an aborted stream, without storing query details", () => {
  const rows: string[][] = [];
  const send = e015Counter((...args) => rows.push(args));
  for (const status of [200, 308, 304, 404, 503, 204])
    simulate(send, status, {}, "/" + e015Search + "&clickid=private");
  simulate(send, 200, {}, undefined, true);
  assert.deepEqual(
    rows,
    [
      "html",
      "redirect",
      "cached",
      "clientError",
      "serverError",
      "other",
      "aborted",
    ].map((k) => ["browser", k]),
  );
});
test("other sources, ambiguous tags, resources and preloads never count", () => {
  const send = e015Counter(() => assert.fail("unexpected count"));
  for (const path of [
    "/",
    "/blog/" + e015Search,
    "/" + e015Search + "&utm_campaign=e015",
    "/" + e015Search.replace("one_team", "x"),
  ])
    simulate(send, 200, {}, path);
  for (const [key, value] of [
    ["host", "unrelated.test"],
    ["sec-purpose", "prefetch"],
    ["purpose", "prerender"],
    ["sec-fetch-dest", "image"],
    ["accept", "application/json"],
  ])
    simulate(send, 200, { [key]: value });
  simulate(send, 200, {}, undefined, false, "HEAD");
  simulate(send, 200, {}, undefined, false, "POST");
});
test("exclude automated and team checks from browser results", () => {
  const rows: string[] = [];
  const send = e015Counter((kind) => rows.push(kind));
  simulate(send, 200, { cookie: TEAM_FLAG + "=1" });
  simulate(send, 200, { "user-agent": "Mozilla/5.0 VKShareBot" });
  simulate(send, 200, { "user-agent": "" });
  assert.deepEqual(rows, ["team", "automated", "unknown"]);
});
