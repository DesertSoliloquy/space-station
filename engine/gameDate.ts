// Shared game-date arithmetic. Dates are ISO date strings (YYYY-MM-DD).

export function addWeeks(isoDate: string, weeks: number): string {
  const d = new Date(isoDate);
  d.setUTCDate(d.getUTCDate() + weeks * 7);
  return d.toISOString().slice(0, 10);
}

export function addYears(isoDate: string, years: number): string {
  const d = new Date(isoDate);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d.toISOString().slice(0, 10);
}
