import type { RequestHandler } from "express";
import { isTeamCookie } from "../../lib/teamTraffic";
import { isTeamAd } from "../../lib/e015";

export type Outcome =
  | "html"
  | "redirect"
  | "cached"
  | "clientError"
  | "serverError"
  | "aborted"
  | "other";
type Audience = "browser" | "team" | "automated" | "unknown";

function outcome(status: number, contentType: string): Outcome {
  if (status === 200 && /^text\/html(?:\s*;|$)/i.test(contentType))
    return "html";
  if (status === 304) return "cached";
  if (status >= 300 && status < 400) return "redirect";
  if (status >= 500) return "serverError";
  if (status >= 400) return "clientError";
  return "other";
}

// Classify immediately. Never pass through a URL, IP, user agent or ad click identifier.
export function e015Counter(
  increment: (audience: Audience, result: Outcome) => void,
): RequestHandler {
  return (req, res, next) => {
    if (
      req.method !== "GET" ||
      !/^(?:www\.)?kordev\.team(?::443)?$/i.test(req.get("host") || "") ||
      req.path !== "/" ||
      !isTeamAd(req.path, req.originalUrl.slice(1)) ||
      !/\btext\/html\b/i.test(req.get("accept") || "") ||
      /prefetch|prerender/i.test(
        [req.get("purpose"), req.get("sec-purpose"), req.get("x-purpose")].join(
          " ",
        ),
      )
    ) {
      return next();
    }
    const ua = req.get("user-agent") || "";
    const dest = req.get("sec-fetch-dest");
    if (dest && dest !== "document") return next();
    const audience: Audience = isTeamCookie(req.get("cookie") || "")
      ? "team"
      : /bot|crawler|spider|slurp|preview|fetcher|lighthouse|curl\/|wget\/|python-|headless|puppeteer|playwright|uptime|monitor|httpclient|kordev|inspectiontool|validator|pagespeed/i.test(
            ua,
          )
        ? "automated"
        : /Mozilla\//i.test(ua)
          ? "browser"
          : "unknown";
    // close also fires after finish. Remove the other handler to count exactly once.
    function finish() {
      res.off("close", closed);
      increment(
        audience,
        outcome(res.statusCode, String(res.getHeader("content-type") || "")),
      );
    }
    function closed() {
      res.off("finish", finish);
      increment(audience, "aborted");
    }
    res.once("finish", finish);
    res.once("close", closed);
    next();
  };
}
