// Never forward arbitrary query parameters, user identifiers or search terms.
export const e015 = { source: "vk", medium: "cpc", campaign: "e015", content: "one_team" } as const;
export const e015Search = "?utm_source=vk&utm_medium=cpc&utm_campaign=e015&utm_content=one_team";

export function isTeamAd(path: string, search: string): boolean {
  if (path !== "/") return false;
  const params = new URLSearchParams(search);
  return Object.entries(e015).every(([key, expected]) => {
    const values = params.getAll("utm_" + key);
    return values.length === 1 && values[0] === expected;
  });
}
