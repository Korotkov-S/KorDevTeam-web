import { externalLeadReferrer, leadCampaignKeys, safeLeadCampaignValue } from "../../lib/leadAttribution";
import { MAX_DESCRIPTION_LENGTH, type LeadContext } from "./contracts";

export function isReleaseTestLead(pagePath: string, name: string, phone: string): boolean {
  return pagePath === "/__release-smoke__/" && name === "РЕЛИЗНЫЙ ТЕСТ — НЕ ОБРАБАТЫВАТЬ"
    && phone.replace(/[^0-9]/g, "") === "70000000000";
}

export function crmDescription(input: {
  description: string | null;
  leadId: string;
  pagePath: string;
  referrer: string | null;
  utm: LeadContext["utm"];
  test: boolean;
  teamAd?: boolean;
}): string {
  const page = input.pagePath.split(/[?#]/, 1)[0].replace(/[\r\n]/g, "").slice(0, 250);
  const referrer = externalLeadReferrer(input.referrer ?? "");
  const tags = leadCampaignKeys.flatMap((key) => {
    const value = safeLeadCampaignValue(input.utm[key]);
    return value ? [`utm_${key}=${value}`] : [];
  });
  const source = tags.length ? tags.join(", ") : referrer ? new URL(referrer).hostname : "не определён";
  const details = [
    input.test ? "Тестовая заявка kordev.team. Не обрабатывать." : "Заявка с сайта kordev.team.",
    `ID заявки: ${input.leadId}`,
    `Страница формы: ${page}`,
    `Источник: ${source}`,
  ];
  if (tags.length && referrer) details.push(`Домен перехода: ${new URL(referrer).hostname}`);
  const description = input.description ?? "";
  const message = [
    input.teamAd ? "[VK · E015-B · IT-команда · one_team]" : null,
    description || null,
    details.join("\n"),
  ].filter(Boolean);
  const enriched = message.join("\n\n");
  // The intake description has a fixed limit. Keep the entire customer's message.
  // The site stores the delivery receipt and attribution even when this note cannot fit.
  return Array.from(enriched).length <= MAX_DESCRIPTION_LENGTH ? enriched : description;
}
