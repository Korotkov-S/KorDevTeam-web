const DAY = 86400000;
export function moscowDay(time: number) {
  return new Date(time + 3 * 3600000).toISOString().slice(0, 10);
}
export function shiftDay(day: string, offset: number) {
  return new Date(Date.parse(day + "T00:00:00Z") + offset * DAY)
    .toISOString()
    .slice(0, 10);
}
