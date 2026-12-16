export const leadCampaignKeys = ["source", "medium", "campaign", "content"] as const;

export type LeadAttribution = {
  utm: Partial<Record<typeof leadCampaignKeys[number], string>>;
  referrer: string | null;
};

const homeDomains = new Set(["kordev.team", "www.kordev.team"]);
const campaignValue = /^[\p{L}\p{N}._+-]{1,100}$/u;

export function safeLeadCampaignValue(value: unknown): string | undefined {
  return typeof value === "string" && campaignValue.test(value) ? value : undefined;
}

export function externalLeadReferrer(value: string, currentOrigin?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!/^https?:$/.test(url.protocol) || url.origin === currentOrigin || homeDomains.has(url.hostname)) return null;
    return `${url.origin}/`;
  } catch {
    return null;
  }
}

export function captureLeadAttribution(doc: Document): LeadAttribution {
  const params = new URLSearchParams(doc.location.search);
  const utm: LeadAttribution["utm"] = {};
  for (const key of leadCampaignKeys) {
    const all = params.getAll(`utm_${key}`);
    const value = all.length === 1 ? safeLeadCampaignValue(all[0]) : undefined;
    if (value) utm[key] = value;
  }
  return { utm, referrer: externalLeadReferrer(doc.referrer, doc.location.origin) };
}
