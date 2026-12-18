// Same non-unique value in every opted-in browser. Never used as access control.
export const TEAM_FLAG = "__Host-kordev_team";
export function isTeamCookie(header: string) {
  return header.split(";").some((pair) => pair.trim() === TEAM_FLAG + "=1");
}
export function teamBrowser() {
  try {
    return isTeamCookie(document.cookie);
  } catch {
    return false;
  }
}
export function setTeamBrowser(enabled: boolean) {
  document.cookie =
    TEAM_FLAG +
    "=" +
    (enabled ? "1" : "") +
    "; Path=/; Secure; SameSite=Lax; Max-Age=" +
    (enabled ? 7776000 : 0);
  return teamBrowser() === enabled;
}
