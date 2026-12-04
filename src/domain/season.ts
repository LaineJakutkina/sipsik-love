import type { DateStr } from "./types";

/** Новогодний сезон: с 1 декабря по 14 января включительно (до Старого Нового года) */
export function isNewYearSeason(day: DateStr): boolean {
  const monthDay = day.slice(5);
  return monthDay >= "12-01" || monthDay <= "01-14";
}
