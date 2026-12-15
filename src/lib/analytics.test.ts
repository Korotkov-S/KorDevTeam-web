import assert from "node:assert/strict";
import test, { afterEach, beforeEach } from "node:test";
import { JSDOM } from "jsdom";

import {
  loadTopMailRu,
  loadYandexMetrika,
  setAnalyticsConsent,
  setAnalyticsSinkForTests,
  track,
  trackPublicPageView,
} from "./analytics";
import { trackYandexGoal } from "../analytics/yandexMetrika";

type AnalyticsWindow = Window & typeof globalThis & {
  ym?: ((...args: unknown[]) => void) & { a?: unknown[][] };
  _tmr?: Array<Record<string, unknown>>;
};

let dom: JSDOM;

test("initial vendor hits retain a safe external referral origin, never its private path/query", () => {
  Object.defineProperty(document, "referrer", { configurable: true, value: "https://chatgpt.com/c/private-conversation?prompt=secret#answer" });
  setAnalyticsConsent(document, true); loadYandexMetrika(document); loadTopMailRu(document);
  const target = window as AnalyticsWindow;
  assert.deepEqual(target.ym?.a?.find(call => call[1] === "hit")?.[3], { referer: "https://chatgpt.com/" });
  assert.equal(target._tmr?.[0]?.referrer, "https://chatgpt.com/");
  assert.doesNotMatch(JSON.stringify([target.ym?.a, target._tmr]), /private-conversation|prompt|secret|answer/);
});
test("initial internal referrer is pathname-only and unsafe schemes are discarded", () => {
  for (const [referrer, expected] of [["https://kordev.team/blog/a/?token=private#anchor", "/blog/a/"], ["javascript:private", ""], ["https://kordev.team/admin/?token=private", ""]]) {
    setAnalyticsConsent(document, false);
    Object.defineProperty(document, "referrer", { configurable: true, value: referrer });
    setAnalyticsConsent(document, true); loadYandexMetrika(document); loadTopMailRu(document);
    assert.equal((window as AnalyticsWindow)._tmr?.[0]?.referrer, expected);
  }
});

test("SPA page hits normalize paths, suppress first/query/hash duplicates and preserve back navigation", () => {
  setAnalyticsConsent(document, true); loadYandexMetrika(document); loadTopMailRu(document);
  const target = window as AnalyticsWindow;
  trackPublicPageView({ path: "/services/integrations/?secret=contact#hash" });
  trackPublicPageView({ path: "/blog/a/?secret=contact", referrerPath: "/services/integrations/?token=private" });
  trackPublicPageView({ path: "/blog/a/#anchor" });
  trackPublicPageView({ path: "/services/integrations/" });
  trackPublicPageView({ path: "/admin/" });
  assert.deepEqual(target.ym?.a?.filter(call => call[1] === "hit").map(call => call[2]), ["/services/integrations/", "/blog/a/", "/services/integrations/"]);
  assert.deepEqual(target._tmr?.filter(call => call.type === "pageView").map(call => call.url), ["/services/integrations/", "/blog/a/", "/services/integrations/"]);
  assert.doesNotMatch(JSON.stringify([target.ym?.a, target._tmr]), /secret|contact|token|private|#anchor/);
});
test("missing/throwing vendors never break public page hits, and revocation stops them", () => {
  setAnalyticsConsent(document, true); loadYandexMetrika(document); loadTopMailRu(document);
  (window as AnalyticsWindow).ym = () => { throw Error("vendor blocked"); };
  assert.doesNotThrow(() => trackPublicPageView({ path: "/blog/a/" }));
  assert.equal((window as AnalyticsWindow)._tmr?.at(-1)?.url, "/blog/a/");
  setAnalyticsConsent(document, false); trackPublicPageView({ path: "/cases/b/" });
  assert.equal((window as AnalyticsWindow)._tmr, undefined);
});

beforeEach(() => {
  dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
    url: "https://kordev.team/services/integrations/",
  });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
  });
  setAnalyticsConsent(document, false);
});

afterEach(() => {
  setAnalyticsSinkForTests(null);
  setAnalyticsConsent(document, false);
  dom.window.close();
});

test("consent-gated analytics adapter is available", async () => {
  const analytics = await import("./analytics").catch(() => null);

  assert.ok(analytics, "analytics adapter must exist");
  assert.equal(typeof analytics.loadYandexMetrika, "function");
  assert.equal(typeof analytics.loadTopMailRu, "function");
  assert.equal(typeof analytics.setAnalyticsConsent, "function");
  assert.equal(typeof analytics.track, "function");
});

test("vendor loaders initialize each counter and external script exactly once", () => {
  setAnalyticsConsent(document, true);
  loadYandexMetrika(document);
  loadYandexMetrika(document);
  loadTopMailRu(document);
  loadTopMailRu(document);

  const analyticsWindow = window as AnalyticsWindow;
  assert.equal(document.querySelectorAll('script[src*="mc.yandex.ru"]').length, 1);
  assert.equal(document.querySelectorAll('script[src*="top-fwz1.mail.ru"]').length, 1);
  assert.equal(typeof analyticsWindow.ym, "function");
  assert.equal(analyticsWindow._tmr?.length, 1);
  assert.deepEqual(
    { id: analyticsWindow._tmr?.[0]?.id, type: analyticsWindow._tmr?.[0]?.type },
    { id: "3793508", type: "pageView" },
  );
});

test("direct vendor loader calls cannot bypass consent", () => {
  loadYandexMetrika(document);
  loadTopMailRu(document);

  assert.equal(document.querySelector('script[src*="mc.yandex.ru"]'), null);
  assert.equal(document.querySelector('script[src*="top-fwz1.mail.ru"]'), null);
  assert.equal((window as AnalyticsWindow).ym, undefined);
  assert.equal((window as AnalyticsWindow)._tmr, undefined);
});

test("consent belongs to one document and does not authorize another", () => {
  const otherDom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
    url: "https://kordev.team/",
  });
  setAnalyticsConsent(document, true);

  loadYandexMetrika(otherDom.window.document);
  loadTopMailRu(otherDom.window.document);

  assert.equal(otherDom.window.document.querySelector('script[src*="mc.yandex.ru"]'), null);
  assert.equal(otherDom.window.document.querySelector('script[src*="top-fwz1.mail.ru"]'), null);
  assert.equal((otherDom.window as unknown as AnalyticsWindow).ym, undefined);
  assert.equal((otherDom.window as unknown as AnalyticsWindow)._tmr, undefined);
  otherDom.window.close();
});

test("goals are suppressed without consent and allow only non-personal payload fields", () => {
  const calls: unknown[][] = [];
  (window as AnalyticsWindow).ym = (...args: unknown[]) => calls.push(args);

  track("service_cta_click", { path: "/services/integrations/" });
  assert.equal(calls.length, 0);

  setAnalyticsConsent(document, true);
  track("service_cta_click", {
    path: "/services/integrations/",
    serviceSlug: "integrations",
    ...({ name: "Анна", phone: "+79990000000", attachmentUrl: "secret" } as Record<string, string>),
  });

  assert.deepEqual(calls, [[
    105288175,
    "reachGoal",
    "service_cta_click",
    { path: "/services/integrations/", serviceSlug: "integrations" },
  ]]);
});

test("revoking consent removes loaders and prevents later goals", () => {
  setAnalyticsConsent(document, true);
  loadYandexMetrika(document);
  loadTopMailRu(document);
  const calls: unknown[][] = [];
  (window as AnalyticsWindow).ym = (...args: unknown[]) => calls.push(args);

  track("project_open", { projectSlug: "crm" });
  setAnalyticsConsent(document, false);
  track("project_open", { projectSlug: "crm" });

  assert.deepEqual(calls, [
    [105288175, "reachGoal", "project_open", { projectSlug: "crm" }],
    [105288175, "destruct"],
  ]);
  assert.equal(document.querySelector('script[src*="mc.yandex.ru"]'), null);
  assert.equal(document.querySelector('script[src*="top-fwz1.mail.ru"]'), null);
  assert.equal((window as AnalyticsWindow).ym, undefined);
  assert.equal((window as AnalyticsWindow)._tmr, undefined);
});

test("a late vendor load after rejection is torn down and cannot restore globals", () => {
  setAnalyticsConsent(document, true);
  loadYandexMetrika(document);
  loadTopMailRu(document);
  const yandexScript = document.querySelector<HTMLScriptElement>('script[src*="mc.yandex.ru"]');
  const topMailScript = document.querySelector<HTMLScriptElement>('script[src*="top-fwz1.mail.ru"]');
  assert.ok(yandexScript && topMailScript);

  setAnalyticsConsent(document, false);
  const lateCalls: unknown[][] = [];
  (window as AnalyticsWindow).ym = (...args: unknown[]) => lateCalls.push(args);
  (window as AnalyticsWindow)._tmr = [{ id: "late" }];
  yandexScript.dispatchEvent(new dom.window.Event("load"));
  topMailScript.dispatchEvent(new dom.window.Event("load"));

  assert.deepEqual(lateCalls, [[105288175, "destruct"]]);
  assert.equal((window as AnalyticsWindow).ym, undefined);
  assert.equal((window as AnalyticsWindow)._tmr, undefined);
});

test("late scripts from an old generation cannot tear down the current accepted generation", () => {
  const analyticsWindow = window as AnalyticsWindow;
  setAnalyticsConsent(document, true);
  loadYandexMetrika(document);
  loadTopMailRu(document);
  const oldYandex = document.querySelector<HTMLScriptElement>('script[src*="mc.yandex.ru"]');
  const oldTopMail = document.querySelector<HTMLScriptElement>('script[src*="top-fwz1.mail.ru"]');
  assert.ok(oldYandex && oldTopMail);

  setAnalyticsConsent(document, false);
  setAnalyticsConsent(document, true);
  loadYandexMetrika(document);
  loadTopMailRu(document);
  const currentYandex = document.querySelector<HTMLScriptElement>('script[src*="mc.yandex.ru"]');
  const currentTopMail = document.querySelector<HTMLScriptElement>('script[src*="top-fwz1.mail.ru"]');
  const currentYm = analyticsWindow.ym;
  const currentTmr = analyticsWindow._tmr;
  assert.ok(currentYandex && currentTopMail && currentYm && currentTmr);
  currentYandex.dispatchEvent(new dom.window.Event("load"));
  currentTopMail.dispatchEvent(new dom.window.Event("load"));

  oldYandex.dispatchEvent(new dom.window.Event("load"));
  assert.equal(document.querySelector('script[src*="mc.yandex.ru"]'), currentYandex);
  assert.equal(document.querySelector('script[src*="top-fwz1.mail.ru"]'), currentTopMail);
  assert.equal(analyticsWindow.ym, currentYm);
  assert.equal(analyticsWindow._tmr, currentTmr);

  oldTopMail.dispatchEvent(new dom.window.Event("load"));
  assert.equal(document.querySelector('script[src*="mc.yandex.ru"]'), currentYandex);
  assert.equal(document.querySelector('script[src*="top-fwz1.mail.ru"]'), currentTopMail);
  assert.equal(analyticsWindow.ym, currentYm);
  assert.equal(analyticsWindow._tmr, currentTmr);

  track("project_open", { projectSlug: "crm" });
  assert.deepEqual(currentYm.a?.at(-1), [
    105288175,
    "reachGoal",
    "project_open",
    { projectSlug: "crm" },
  ]);
  assert.deepEqual(
    currentTmr.map(({ id, type }) => ({ id, type })),
    [{ id: "3793508", type: "pageView" }],
  );
});

test("legacy journal goals cannot initialize a vendor before consent", () => {
  const events: string[] = [];
  setAnalyticsSinkForTests((event) => events.push(event));
  trackYandexGoal("journal_issue_open", { issue: 1, placement: "direct" });

  assert.deepEqual(events, []);
  assert.equal(document.querySelector('script[src*="mc.yandex.ru"]'), null);
  assert.equal((window as AnalyticsWindow).ym, undefined);
});

test("a test sink observes instrumentation without creating a vendor queue", () => {
  const events: string[] = [];
  setAnalyticsSinkForTests((event) => events.push(event));

  track("form_open", { path: "/" });

  assert.deepEqual(events, ["form_open"]);
  assert.equal((window as AnalyticsWindow).ym, undefined);
});

test("E015 goals and Webvisor are consent gated and exclude arbitrary query data", () => {
  const path = "/?utm_source=vk&utm_medium=cpc&utm_campaign=e015&utm_content=one_team";
  const target = window as AnalyticsWindow;
  dom.reconfigure({ url: "https://kordev.team" + path });
  loadYandexMetrika(document);
  assert.equal(typeof target.ym, "undefined");
  setAnalyticsConsent(document, true);
  loadYandexMetrika(document);
  loadTopMailRu(document);
  assert.equal((target.ym?.a?.[0]?.[2] as { webvisor: boolean }).webvisor, true);
  assert.equal(target._tmr?.[0]?.url, path);
  dom.reconfigure({ url: "https://kordev.team/#contact" });
  trackPublicPageView({ path: "/" });
  assert.equal(target.ym?.a?.at(-2)?.[1], "destruct");
  assert.equal((target.ym?.a?.at(-1)?.[2] as { webvisor: boolean }).webvisor, false);
  track("form_submit_success", { path: "/" });
  assert.equal(target._tmr?.at(-1)?.goal, "form_submit_success");
  assert.equal((target._tmr?.at(-1)?.params as {campaign:string}).campaign,"e015");
  setAnalyticsConsent(document, false);
  dom.reconfigure({ url: "https://kordev.team" + path + "&note=private" });
  setAnalyticsConsent(document, true);
  loadYandexMetrika(document);
  assert.equal((target.ym?.a?.[0]?.[2] as {webvisor:boolean}).webvisor, false);
  assert.doesNotMatch(JSON.stringify(target.ym?.a), /private/);
});
