import { e015, e015Search, isTeamAd } from "./e015";
import { captureLeadAttribution, type LeadAttribution } from "./leadAttribution";

export type AnalyticsEvent =
  | "max_click"
  | "contact_view"
  | "form_submit_attempt"
  | "form_open"
  | "form_start"
  | "form_submit_success"
  | "form_submit_error"
  | "service_cta_click"
  | "telegram_click"
  | "email_click"
  | "phone_click"
  | "project_open"
  | "journal_issue_open";

export type AnalyticsPayload = Partial<Record<
  "path" | "serviceSlug" | "projectSlug" | "errorCode",
  string
>>;

type YandexMetrika = ((...args: unknown[]) => void) & {
  a?: unknown[][];
  l?: number;
};

type AnalyticsWindow = Window & typeof globalThis & {
  ym?: YandexMetrika;
  _tmr?: Array<Record<string, unknown>>;
};

const YANDEX_COUNTER_ID = 105288175;
const TOP_MAIL_COUNTER_ID = "3793508";
const YANDEX_SCRIPT_SELECTOR = 'script[data-kordev-analytics="yandex"]';
const TOP_MAIL_SCRIPT_SELECTOR = 'script[data-kordev-analytics="top-mail"]';
const ALLOWED_PAYLOAD_KEYS = ["path", "serviceSlug", "projectSlug", "errorCode"] as const;

type DocumentConsentState = { accepted: boolean; generation: number; lastPath?: string; teamAd?: boolean; replay?: boolean; leadSource?: LeadAttribution };

const consentByDocument = new WeakMap<Document, DocumentConsentState>();
let testSink: ((event: AnalyticsEvent, payload: AnalyticsPayload) => void) | null = null;

function analyticsWindow(document: Document): AnalyticsWindow | null {
  return document.defaultView as AnalyticsWindow | null;
}

function removeVendorState(document: Document): void {
  const target = analyticsWindow(document);
  if (target?.ym) {
    try {
      target.ym(YANDEX_COUNTER_ID, "destruct");
    } catch {
      // Teardown must continue even if a partially loaded vendor throws.
    }
  }
  document.querySelectorAll(`${YANDEX_SCRIPT_SELECTOR}, ${TOP_MAIL_SCRIPT_SELECTOR}`)
    .forEach((script) => script.remove());
  if (target) {
    delete target.ym;
    delete target._tmr;
  }
}

function consentState(document: Document): DocumentConsentState {
  return consentByDocument.get(document) ?? { accepted: false, generation: 0 };
}

function guardLateLoad(document: Document, script: HTMLScriptElement, generation: number): void {
  script.addEventListener("load", () => {
    const current = consentState(document);
    if (!current.accepted) {
      removeVendorState(document);
    } else if (current.generation !== generation) {
      script.remove();
    }
  }, { once: true });
}

function sanitizedPayload(payload?: AnalyticsPayload): AnalyticsPayload {
  if (!payload || typeof payload !== "object") return {};
  const sanitized: AnalyticsPayload = {};
  const source = payload as Record<string, unknown>;
  for (const key of ALLOWED_PAYLOAD_KEYS) {
    if (typeof source[key] === "string") sanitized[key] = source[key] as string;
  }
  return sanitized;
}

function canReplay(doc: Document, state: DocumentConsentState): boolean {
  return state.accepted && state.teamAd === true && doc.location.pathname === "/" && doc.location.search === e015Search;
}

function initializeCounter(ym: YandexMetrika, webvisor: boolean): void {
  ym(YANDEX_COUNTER_ID, "init", {
    defer: true, ssr: true, webvisor, clickmap: true, accurateTrackBounce: true, trackLinks: true,
  });
}

export function loadYandexMetrika(document: Document): void {
  const consent = consentState(document);
  if (!consent.accepted) return;
  const target = analyticsWindow(document);
  if (!target || document.querySelector(YANDEX_SCRIPT_SELECTOR)) return;

  if (!target.ym) {
    const ym: YandexMetrika = (...args: unknown[]) => {
      (ym.a ||= []).push(args);
    };
    ym.l = Date.now();
    target.ym = ym;
  }

  const script = document.createElement("script");
  script.async = true;
  script.dataset.kordevAnalytics = "yandex";
  script.src = `https://mc.yandex.ru/metrika/tag.js?id=${YANDEX_COUNTER_ID}`;
  guardLateLoad(document, script, consent.generation);
  document.head.appendChild(script);

  try {
    consent.replay = canReplay(document, consent);
    initializeCounter(target.ym, consent.replay);
    const path = consent.teamAd ? "/" + e015Search : publicPath(document.location.pathname);
    if (path) target.ym(YANDEX_COUNTER_ID, "hit", path, { referer: safeDocumentReferrer(document) });
  } catch { /* blocked vendor cannot break the public page */ }
}

export function loadTopMailRu(document: Document): void {
  const consent = consentState(document);
  if (!consent.accepted) return;
  const target = analyticsWindow(document);
  if (!target || document.querySelector(TOP_MAIL_SCRIPT_SELECTOR)) return;

  target._tmr ||= [];
  try { target._tmr.push({
    id: TOP_MAIL_COUNTER_ID,
    type: "pageView",
    start: Date.now(),
    url: consent.teamAd ? "/" + e015Search : publicPath(document.location.pathname) ?? "/",
    referrer: safeDocumentReferrer(document),
  }); } catch { /* keep the site usable when a vendor throws */ }

  const script = document.createElement("script");
  script.async = true;
  script.id = "tmr-code";
  script.dataset.kordevAnalytics = "top-mail";
  script.src = "https://top-fwz1.mail.ru/js/code.js";
  guardLateLoad(document, script, consent.generation);
  document.head.appendChild(script);
}

export function setAnalyticsConsent(document: Document, accepted: boolean): void {
  const previous = consentState(document);
  consentByDocument.set(document, {
    accepted,
    teamAd: accepted && (isTeamAd(document.location.pathname, document.location.search)
      || Boolean(previous.accepted && previous.teamAd)),
    replay: accepted && previous.replay,
    leadSource: accepted ? previous.leadSource ?? captureLeadAttribution(document) : undefined,
    generation: previous.generation + (previous.accepted === accepted ? 0 : 1),
    lastPath: accepted ? (previous.accepted ? previous.lastPath : publicPath(document.location.pathname) ?? undefined) : undefined,
  });
  if (!accepted) removeVendorState(document);
}

export function teamAdSource(doc: Document) {
  const state = consentState(doc);
  return state.accepted && state.teamAd ? e015 : null;
}

export function leadSource(doc: Document): LeadAttribution | null {
  const state = consentState(doc);
  if (!state.accepted) return null;
  return state.teamAd ? { utm: e015, referrer: state.leadSource?.referrer ?? null } : state.leadSource ?? null;
}

export function setAnalyticsSinkForTests(
  sink: ((event: AnalyticsEvent, payload: AnalyticsPayload) => void) | null,
): void {
  testSink = sink;
}

export function track(event: AnalyticsEvent, payload?: AnalyticsPayload): void {
  const safePayload = sanitizedPayload(payload);
  testSink?.(event, safePayload);
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (!consentState(document).accepted) return;
  const target = window as AnalyticsWindow;
  const ad = teamAdSource(document);
  const params = ad ? { ...safePayload, ...ad } : safePayload;
  try { target.ym?.(YANDEX_COUNTER_ID, "reachGoal", event, params); } catch { /* independent vendors */ }
  if (ad) {
    try { target._tmr?.push({ id: TOP_MAIL_COUNTER_ID, type: "reachGoal", goal: event, url: publicPath(document.location.pathname) ?? "/", params }); } catch { /* optional */ }
  }
}

function publicPath(input: string): string | null {
  try {
    if (!input.startsWith("/") || input.startsWith("//")) return null;
    const path = new URL(input, "https://kordev.team").pathname;
    if (/^\/(?:admin|preview)(?:\/|$)/.test(path)) return null;
    return path;
  } catch { return null; }
}

function safeDocumentReferrer(document: Document): string {
  try {
    const source = new URL(document.referrer);
    if (source.protocol !== "https:" && source.protocol !== "http:") return "";
    // External source domains retain attribution without leaking private paths.
    return source.origin === document.location.origin ? publicPath(source.pathname) ?? "" : `${source.origin}/`;
  } catch { return ""; }
}

export function trackPublicPageView(input: { path: string; referrerPath?: string; restored?: boolean }): void {
  if (typeof document === "undefined") return;
  const state = consentState(document); const path = publicPath(input.path);
  if (!state.accepted) return;
  if (state.replay && (path !== "/" || !canReplay(document, state))) {
    try {
      const ym = analyticsWindow(document)?.ym;
      if (ym) {
        ym(YANDEX_COUNTER_ID, "destruct");
        state.replay = false;
        initializeCounter(ym, false);
      }
    } catch { /* analytics must not interrupt navigation */ }
  }
  if (!path || (!input.restored && state.lastPath === path)) return;
  const referrer = input.referrerPath ? publicPath(input.referrerPath) ?? "" : state.lastPath ?? "";
  state.lastPath = path;
  const target = analyticsWindow(document);
  try { target?.ym?.(YANDEX_COUNTER_ID, "hit", path, { referer: referrer }); } catch { /* independent vendors */ }
  try { target?._tmr?.push({ id: TOP_MAIL_COUNTER_ID, type: "pageView", url: path, referrer }); } catch { /* independent vendors */ }
}

export function trackContentOpen(input: { contentType: "article" | "case"; slug: string; path: string }): void {
  if (typeof document === "undefined" || !consentState(document).accepted) return;
  const { contentType, slug, path } = input;
  if (!["article", "case"].includes(contentType) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || path !== `/${contentType === "article" ? "blog" : "cases"}/${slug}/`) return;
  const goal = `${contentType}_open_unique`; const params = { contentType, slug, path };
  const target = analyticsWindow(document);
  try { target?.ym?.(YANDEX_COUNTER_ID, "reachGoal", goal, params); } catch { /* never roll back the server count */ }
  try { target?._tmr?.push({ id: TOP_MAIL_COUNTER_ID, type: "reachGoal", goal, url: path, referrer: safeDocumentReferrer(document), params }); } catch { /* independent vendors */ }
}
