import type { LoaderFunction, LoaderFunctionArgs } from "react-router";

import type { AdminAuthService } from "../../server/auth/service";
import type { SeoDevice, SeoSourceId } from "../../server/seo-monitoring/contracts";
import type { SeoService } from "../../server/seo-monitoring/service";
import type { RecommendationExecutionService } from "../../server/seo-monitoring/recommendationExecutionService";
import { readRecommendationPreviews } from "./seo-recommendation-preview.server";
import { requireAdminPage } from "./auth.server";
import { adminHeaders, requestCspNonce } from "./headers";

export type SeoSection = "overview" | "positions" | "traffic" | "pages" | "semantics" | "changes" | "change-detail";
type Authenticator = Pick<AdminAuthService, "authenticate">;
type SectionService = { crosscheck?: () => Promise<unknown> } & Pick<SeoService,
  "getDashboard" | "getOverview" | "getTrafficReport" | "getRankControl" | "listRankChecks" |
  "listQueries" | "listPagePerformance" | "listSemanticCore" | "listChanges" | "listRecommendations"
> &
  Partial<Pick<SeoService, "getRankProgress" | "getPageControl" | "listChangeEffects" | "listRecommendationHistory">>;
type Range = "7" | "28" | "90" | "custom";

const DAY_MS = 86_400_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

function validDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(+parsed) && parsed.toISOString().slice(0, 10) === value;
}

function date(value: Date): string { return value.toISOString().slice(0, 10); }
function shift(value: string, days: number): string {
  return date(new Date(+new Date(`${value}T00:00:00.000Z`) + days * DAY_MS));
}

export function parseSeoSectionFilters(url: URL, now: Date) {
  const range = (url.searchParams.get("range") ?? "28") as Range;
  if (!(["7", "28", "90", "custom"] as string[]).includes(range)) throw new Error("seo_date_range_invalid");
  let dateFrom: string;
  let dateTo: string;
  if (range === "custom") {
    const from = url.searchParams.get("from");
    const to = url.searchParams.get("to");
    if (!validDate(from) || !validDate(to)) throw new Error("seo_date_invalid");
    dateFrom = from;
    dateTo = to;
  } else {
    dateTo = date(now);
    dateFrom = shift(dateTo, -(Number(range) - 1));
  }
  const duration = Math.round((+new Date(`${dateTo}T00:00:00.000Z`) - +new Date(`${dateFrom}T00:00:00.000Z`)) / DAY_MS) + 1;
  if (duration < 1 || duration > 366) throw new Error("seo_date_range_invalid");
  const sourceValue = url.searchParams.get("source") ?? "yandex";
  const source: Extract<SeoSourceId, "yandex_webmaster" | "google_search_console"> = sourceValue === "yandex"
    ? "yandex_webmaster" : sourceValue === "google" ? "google_search_console" : (() => { throw new Error("seo_source_invalid"); })();
  const region = url.searchParams.get("region");
  if (region && !UUID.test(region)) throw new Error("seo_region_invalid");
  const deviceValue = url.searchParams.get("device");
  const device =
    deviceValue && (["desktop", "mobile", "tablet", "all"] as string[]).includes(deviceValue)
      ? (deviceValue as SeoDevice)
      : undefined;
  if (deviceValue && !device) throw new Error("seo_device_invalid");
  const frequencyValue = url.searchParams.get("frequency");
  const frequencyBand =
    frequencyValue && (["high", "medium", "low", "unclassified"] as string[]).includes(frequencyValue)
      ? (frequencyValue as "high" | "medium" | "low" | "unclassified")
      : undefined;
  if (frequencyValue && !frequencyBand) throw new Error("seo_frequency_band_invalid");
  const pagePath = url.searchParams.get("page")?.trim() || undefined;
  return {
    ui: {
      range,
      dateFrom,
      dateTo,
      source,
      regionId: source === "google_search_console" ? null : (region ?? null),
      device: device ?? null,
      frequencyBand: frequencyBand ?? null,
      pagePath: pagePath ?? "",
    },
    search: { dateFrom, dateTo, source, ...(source === "yandex_webmaster" && region ? { regionId: region } : {}),
      ...(device ? { device } : {}), ...(frequencyBand ? { frequencyBand } : {}), ...(pagePath ? { pagePath } : {}) },
    traffic: { dateFrom, dateTo },
    duration,
  };
}

function safeResponse(request: Request, error: unknown): Response {
  const code = error instanceof Error ? error.message : "seo_dashboard_unavailable";
  const validation = new Set(["seo_date_invalid", "seo_date_range_invalid", "seo_source_invalid", "seo_region_invalid",
    "seo_device_invalid", "seo_frequency_band_invalid", "seo_page_path_invalid", "seo_page_origin_invalid", "seo_cursor_invalid", "seo_change_invalid", "seo_recommendation_invalid",
    "seo_change_type_invalid", "seo_change_state_invalid", "seo_change_sort_invalid", "seo_change_search_invalid"]);
  return Response.json({ error: validation.has(code) ? "Проверьте параметры SEO-отчёта." : "SEO-аналитика временно недоступна." }, {
    status: validation.has(code) ? 422 : 503,
    headers: adminHeaders(requestCspNonce(request)),
  });
}

export function createSeoSectionLoader(
  section: SeoSection,
  auth: Authenticator,
  service: SectionService,
  clock = () => new Date(),
  execution?: Pick<RecommendationExecutionService, "get">,
): LoaderFunction {
  return async ({ request, params }: LoaderFunctionArgs) => {
    await requireAdminPage(request, auth);
    try {
      const parsed = parseSeoSectionFilters(new URL(request.url), clock());
      const cursor = new URL(request.url).searchParams.get("cursor");
      let payload: Record<string, unknown>;
      if (section === "overview") {
        const previousTo = shift(parsed.ui.dateFrom, -1);
        const previousFrom = shift(previousTo, -(parsed.duration - 1));
        const [dashboard, previousOverview, traffic, rankControl, recommendations] = await Promise.all([
          service.getDashboard(parsed.search),
          service.getOverview({ ...parsed.search, dateFrom: previousFrom, dateTo: previousTo }),
          service.getTrafficReport(parsed.traffic),
          service.getRankControl({ dateTo: parsed.ui.dateTo }),
          service.listRecommendations({ status: "new", limit: 10, cursor: null }),
        ]);
        payload = { filters: parsed.ui, dashboard, previousOverview, traffic, rankControl, recommendations };
      } else if (section === "positions") {
        const average = async (source: "yandex_webmaster" | "google_search_console") => {
          try {
            const dashboard = await service.getDashboard({ dateFrom: parsed.ui.dateFrom, dateTo: parsed.ui.dateTo, source, device: "desktop" });
            const region = dashboard.availableRegions.find(r => r.source === source && r.code === "ru");
            if (!region) return { items: [], latestDataDate: null, errorCode: "seo_average_region_unavailable" };
            const items: Awaited<ReturnType<SectionService["listQueries"]>>["items"] = [];
            let next: string | null = null;
            const seen = new Set<string>();
            do {
              const page = await service.listQueries({ filters: { dateFrom: parsed.ui.dateFrom, dateTo: parsed.ui.dateTo,
                source, regionId: region.id, device: "desktop" }, limit: 100, cursor: next });
              items.push(...page.items); next = page.nextCursor;
              if (next && seen.has(next)) throw Error("seo_cursor_invalid");
              if (next) seen.add(next);
            } while (next);
            const state = dashboard.sources.find(s => s.id === source);
            const errorCode = !state?.enabled ? "seo_average_not_configured" : state.lastErrorCode ? "seo_average_collection_failed"
              : !state.lastSuccessAt ? "seo_average_not_collected" : null;
            return { items, latestDataDate: state?.latestDataDate ?? null, errorCode };
          } catch { return { items: [], latestDataDate: null, errorCode: "seo_average_unavailable" }; }
        };
        const [rankControl, rankChecks, rankProgress, yandex, google] = await Promise.all([
          service.getRankControl({ dateTo: parsed.ui.dateTo }),
          service.listRankChecks({ filters: { ...parsed.search, source: "yandex_webmaster" }, limit: 100, cursor }),
          service.getRankProgress?.({ dateTo: parsed.ui.dateTo }) ?? null,
          average("yandex_webmaster"), average("google_search_console"),
        ]);
        payload = { filters: parsed.ui, rankControl, rankChecks, rankProgress, averages: { yandex, google } };
      } else if (section === "traffic") {
        const [dashboard, traffic, queries] = await Promise.all([
          service.getDashboard(parsed.search),
          service.getTrafficReport(parsed.traffic),
          service.listQueries({ filters: parsed.search, limit: 50, cursor }),
        ]);
        const crosscheck = await service.crosscheck?.().catch(() => null);
        payload = { filters: parsed.ui, dashboard, traffic, queries, crosscheck };
      } else if (section === "pages") {
        if (service.getPageControl) {
          const [control, rankControl, first] = await Promise.all([
            service.getPageControl({ limit: 50, cursor, ...(parsed.ui.pagePath ? { pagePath: parsed.ui.pagePath } : {}) }),
            service.getRankControl({ dateTo: parsed.ui.dateTo }),
            service.listPagePerformance({ filters: parsed.search, limit: 100, cursor: null }),
          ]);
          const items = [...first.items]; let next = first.nextCursor;
          while (next) {
            const page = await service.listPagePerformance({ filters: parsed.search, limit: 100, cursor: next });
            items.push(...page.items); next = page.nextCursor;
          }
          payload = { filters: parsed.ui, control, rankControl, pages: { items, nextCursor: null } };
        } else payload = { filters: parsed.ui, pages: await service.listPagePerformance({ filters: parsed.search, limit: 50, cursor }) };
      } else if (section === "semantics") {
        const [active, archived, candidates] = await Promise.all([
          service.listSemanticCore({ status: "active", limit: 100, cursor: null }),
          service.listSemanticCore({ status: "archived", limit: 100, cursor: null }),
          service.listSemanticCore({ status: "candidate", limit: 100, cursor: null }),
        ]);
        payload = { filters: parsed.ui, semanticCore: { items: [...active.items, ...archived.items], nextCursor: active.nextCursor ?? archived.nextCursor }, candidates };
      } else if (section === "change-detail") {
        const changeId = params.id;
        if (!changeId || !UUID.test(changeId)) throw Error("seo_change_invalid");
        const changes = await service.listChanges({ changeId, limit: 1, cursor: null });
        const change = changes.items[0];
        if (!change) throw Response.json({ error: "Изменение не найдено." }, { status: 404, headers: adminHeaders(requestCspNonce(request)) });
        const url = new URL(request.url);
        const detailSource = url.searchParams.get("detailSource");
        if (detailSource) {
          if (!["yandex", "google"].includes(detailSource)) throw Error("seo_source_invalid");
          parsed.ui.source = detailSource === "google" ? "google_search_console" : "yandex_webmaster";
        }
        const [effects, history, control, ranks] = await Promise.all([
          service.listChangeEffects?.({ changeId, source: parsed.ui.source, limit: 100, cursor: null }) ?? { items: [], nextCursor: null },
          service.listChangeEffects?.({ changeId, source: parsed.ui.source, history: true, limit: 50, cursor: url.searchParams.get("effectsCursor") }) ?? { items: [], nextCursor: null },
          service.getPageControl?.({ pagePath: change.pagePath, limit: 1, cursor: null }) ?? null,
          service.getRankControl({ dateTo: parsed.ui.dateTo }),
        ]);
        url.searchParams.delete("effectsCursor"); url.searchParams.delete("detailId"); url.searchParams.delete("detailSource");
        payload = { filters: parsed.ui, change, effects, history, control, ranks,
          backTo: `/admin/seo/changes/${url.search}#change-${change.id}`, search: new URL(request.url).search };
      } else {
        const effectsUrl = new URL(request.url);
        const changeId = effectsUrl.searchParams.get("effectChangeId");
        const recommendationId = effectsUrl.searchParams.get("recommendationId");
        const journal = { queryText: effectsUrl.searchParams.get("q") ?? "", changeType: effectsUrl.searchParams.get("type") || undefined,
          effectStatus: effectsUrl.searchParams.get("state") || undefined, sort: effectsUrl.searchParams.get("sort") || "newest" };
        const [changes, recommendations, legacyEffects, recommendationHistory] = await Promise.all([
          service.listChanges({ ...(parsed.ui.pagePath ? { pagePath: parsed.ui.pagePath } : {}),
            ...journal as Parameters<SeoService["listChanges"]>[0], source: parsed.ui.source,
            ...(effectsUrl.searchParams.get("from") || effectsUrl.searchParams.get("to") ? { dateFrom: parsed.ui.dateFrom, dateTo: parsed.ui.dateTo, timeZone: "Europe/Moscow" as const } : {}), limit: 25, cursor }),
          service.listRecommendations({ ...(parsed.ui.pagePath ? { pagePath: parsed.ui.pagePath } : {}), limit: 50, cursor: effectsUrl.searchParams.get("recommendationsCursor") }),
          changeId ? service.listChangeEffects?.({ ...(parsed.ui.pagePath ? { pagePath: parsed.ui.pagePath } : {}), limit: 50,
            cursor: effectsUrl.searchParams.get("effectsCursor"), changeId, history: true }) ?? { items: [], nextCursor: null } : { items: [], nextCursor: null },
          recommendationId && service.listRecommendationHistory ? service.listRecommendationHistory({ recommendationId, ...(parsed.ui.pagePath ? { pagePath: parsed.ui.pagePath } : {}), limit: 50, cursor: effectsUrl.searchParams.get("recommendationHistoryCursor") }) : { items: [], nextCursor: null },
        ]);
        const effects = await service.listChangeEffects?.({ changeIds: changes.items.map(c => c.id), source: parsed.ui.source, limit: 100, cursor: null }) ?? { items: [], nextCursor: null };
        payload = { filters: parsed.ui, journal, search: effectsUrl.search, changes, recommendations, recommendationWork: await readRecommendationPreviews(execution, recommendations.items), effects, legacyEffects, effectsSearch: effectsUrl.search, recommendationId, recommendationHistory, recommendationsSearch: effectsUrl.search };
      }
      return Response.json(payload, { headers: adminHeaders(requestCspNonce(request)) });
    } catch (error) {
      if (section === "change-detail") throw error instanceof Response ? error : safeResponse(request, error);
      return safeResponse(request, error);
    }
  };
}
