import { daysBetween } from "./dates";
import type { DateStr } from "./types";

/** Новогодний сезон: с 1 декабря по 14 января включительно (до Старого Нового года) */
export function isNewYearSeason(day: DateStr): boolean {
  const monthDay = day.slice(5);
  return monthDay >= "12-01" || monthDay <= "01-14";
}

export type NewYearCountdown =
  | { kind: "before"; days: number }
  | { kind: "eve" }
  | { kind: "after" }
  | null;

/** Where we are relative to 1 January: null outside the season */
export function newYearCountdown(day: DateStr): NewYearCountdown {
  if (!isNewYearSeason(day)) return null;
  if (day.slice(5, 7) === "01") return { kind: "after" };
  const days = daysBetween(day, `${Number(day.slice(0, 4)) + 1}-01-01`);
  return days === 1 ? { kind: "eve" } : { kind: "before", days };
}
