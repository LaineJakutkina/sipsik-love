import { isMood, type MoodId } from "./moods";
import type { DateStr } from "./types";

/** The couple's year in numbers, as the `recap` function returns it */
export interface YearRecap {
  year: number;
  taps: number;
  /** Days anyone opened the app */
  days: number;
  /** Days both of you did */
  together: number;
  tasks: number;
  answers: number;
  thanks: number;
  memories: number;
  notes: number;
  wishes: number;
  chores: number;
  /** Tamagotchi care actions */
  care: number;
  mood: string | null;
  since: DateStr | null;
}

/** «Our year» shows from mid-December to mid-January */
const FROM = "12-15";
const TO = "01-14";
export const isRecapSeason = (day: DateStr) => {
  const md = day.slice(5);
  return md >= FROM || md <= TO;
};
/** In January it is still last year's recap */
export const recapYear = (day: DateStr) => Number(day.slice(0, 4)) - (day.slice(5) <= TO ? 1 : 0);

export const RECAP_STATS = [
  "taps",
  "days",
  "together",
  "tasks",
  "answers",
  "thanks",
  "memories",
  "notes",
  "wishes",
  "chores",
  "care",
] as const;
export type RecapStat = (typeof RECAP_STATS)[number];

export const RECAP_EMOJI: Record<RecapStat, string> = {
  taps: "🐾",
  days: "📅",
  together: "💞",
  tasks: "✅",
  answers: "💬",
  thanks: "💛",
  memories: "📸",
  notes: "💌",
  wishes: "🎁",
  chores: "🧹",
  care: "🍼",
};

/** Things only a pair or friends do together */
const SHARED: readonly RecapStat[] = ["together", "notes"];

export type RecapCard =
  | { kind: "intro" }
  | { kind: "stat"; stat: RecapStat; value: number }
  | { kind: "mood"; mood: MoodId }
  | { kind: "outro" };

/** Story cards: intro, every non-zero number, the year's mood, a thank-you */
export function recapCards(r: YearRecap, solo: boolean): RecapCard[] {
  const stats: RecapCard[] = RECAP_STATS.filter((s) => r[s] > 0 && !(solo && SHARED.includes(s))).map(
    (stat) => ({ kind: "stat", stat, value: r[stat] }),
  );
  const mood = r.mood && isMood(r.mood) ? r.mood : null;
  return [
    { kind: "intro" },
    ...stats,
    ...(mood ? [{ kind: "mood" as const, mood }] : []),
    { kind: "outro" },
  ];
}
