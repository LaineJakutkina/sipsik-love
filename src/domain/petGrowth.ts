import type { PetCare, PetFood, PetToy } from "./petCare";
import type { Id } from "./types";

/**
 * Sipsik grows from care: experience → levels → new treats, toys and furniture;
 * counters → achievements. The server (Supabase function `pet`) runs the same rules —
 * change them together.
 */

export const XP_PER_CARE = 10;
/** Up to this much more for a good play round */
export const XP_PLAY_BONUS = 10;
export const XP_PER_ACHIEVEMENT = 25;

/** Experience needed to reach a level: 0, 50, 150, 300, 500… */
export const xpForLevel = (level: number) => 25 * level * (level - 1);

export function levelOf(xp: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

export interface LevelProgress {
  level: number;
  /** Experience into this level and needed for the next one */
  have: number;
  need: number;
  k: number;
}

export function levelProgress(xp: number): LevelProgress {
  const level = levelOf(xp);
  const from = xpForLevel(level);
  const need = xpForLevel(level + 1) - from;
  const have = xp - from;
  return { level, have, need, k: have / need };
}

export const xpOf = (care: PetCare) =>
  XP_PER_CARE + (care.need === "fun" ? Math.round(XP_PLAY_BONUS * Math.max(0, Math.min(1, care.score))) : 0);

/* ---------- unlocks ---------- */

export const FOOD_LEVEL: Record<PetFood, number> = {
  fish: 1,
  milk: 1,
  tangerine: 1,
  cookie: 2,
  shrimp: 4,
  cheese: 6,
};
export const TOY_LEVEL: Record<PetToy, number> = {
  yarn: 1,
  mouse: 2,
  feather: 3,
  laser: 5,
  butterfly: 8,
};

export const FURNITURE = [
  "rug",
  "cushion",
  "scratcher",
  "picture",
  "plant",
  "garland",
  "lamp",
  "fishbowl",
] as const;
export type Furniture = (typeof FURNITURE)[number];
export const isFurniture = (v: string): v is Furniture => FURNITURE.some((f) => f === v);

export const ACHIEVEMENTS = [
  "first",
  "gourmet",
  "clean",
  "sleepy",
  "hunter",
  "pawsome",
  "team",
  "streak7",
  "streak30",
  "level5",
  "level10",
] as const;
export type Achievement = (typeof ACHIEVEMENTS)[number];

export const ACHIEVEMENT_EMOJI: Record<Achievement, string> = {
  first: "💜",
  gourmet: "🍽️",
  clean: "🫧",
  sleepy: "🌙",
  hunter: "🧶",
  pawsome: "🐾",
  team: "🤝",
  streak7: "📅",
  streak30: "🏆",
  level5: "⭐",
  level10: "🌟",
};

export type Unlock = { level: number } | { achievement: Achievement };
export const FURNITURE_UNLOCK: Record<Furniture, Unlock> = {
  rug: { level: 1 },
  cushion: { level: 3 },
  scratcher: { level: 4 },
  picture: { achievement: "streak7" },
  plant: { level: 6 },
  garland: { achievement: "hunter" },
  lamp: { level: 8 },
  fishbowl: { level: 10 },
};
export const FURNITURE_EMOJI: Record<Furniture, string> = {
  rug: "🟫",
  cushion: "🛏️",
  scratcher: "🪵",
  picture: "🖼️",
  plant: "🪴",
  garland: "✨",
  lamp: "💡",
  fishbowl: "🐠",
};

/* ---------- counters ---------- */

export interface PetStats {
  feeds: number;
  plays: number;
  sleeps: number;
  washes: number;
  catches: number;
  /** Days in a row with any care */
  streak: number;
  /** Days when both of you cared */
  team: number;
}

export const EMPTY_STATS: PetStats = {
  feeds: 0,
  plays: 0,
  sleeps: 0,
  washes: 0,
  catches: 0,
  streak: 0,
  team: 0,
};

/** What an achievement counts and how much it needs */
export const ACHIEVEMENT_GOAL: Record<Achievement, { stat: keyof PetStats | "level" | "total"; target: number }> = {
  first: { stat: "total", target: 1 },
  gourmet: { stat: "feeds", target: 10 },
  clean: { stat: "washes", target: 10 },
  sleepy: { stat: "sleeps", target: 10 },
  hunter: { stat: "plays", target: 25 },
  pawsome: { stat: "catches", target: 100 },
  team: { stat: "team", target: 1 },
  streak7: { stat: "streak", target: 7 },
  streak30: { stat: "streak", target: 30 },
  level5: { stat: "level", target: 5 },
  level10: { stat: "level", target: 10 },
};

export function achievementValue(a: Achievement, stats: PetStats, xp: number): number {
  const { stat } = ACHIEVEMENT_GOAL[a];
  if (stat === "level") return levelOf(xp);
  if (stat === "total") return stats.feeds + stats.plays + stats.sleeps + stats.washes;
  return stats[stat];
}

export const isUnlocked = (u: Unlock, level: number, got: readonly string[]) =>
  "level" in u ? level >= u.level : got.includes(u.achievement);

/** Everything that grows, as the server returns it */
export interface PetGrowth {
  xp: number;
  stats: PetStats;
  achievements: Achievement[];
  /** Furniture placed in the room */
  room: Furniture[];
}

/* ---------- the demo server runs the same rules ---------- */

/** Per-device memory the demo needs to count streaks and joint days */
export interface GrowthDays {
  lastDay: string | null;
  days: Record<Id, string>;
  teamDay: string | null;
}

/** Growth after one care by `who` on `day` (YYYY-MM-DD) */
export function grow(g: PetGrowth, care: PetCare, who: Id, partner: Id | null, day: string, mem: GrowthDays, yesterday: string): PetGrowth {
  const stats = { ...g.stats };
  switch (care.need) {
    case "food":
      stats.feeds++;
      break;
    case "fun":
      stats.plays++;
      stats.catches += Math.max(0, Math.min(30, Math.round(care.catches)));
      break;
    case "energy":
      stats.sleeps++;
      break;
    case "clean":
      stats.washes++;
      break;
  }
  if (mem.lastDay !== day) stats.streak = mem.lastDay === yesterday ? stats.streak + 1 : 1;
  mem.lastDay = day;
  mem.days[who] = day;
  if (partner && mem.days[partner] === day && mem.teamDay !== day) {
    stats.team++;
    mem.teamDay = day;
  }
  let xp = g.xp + xpOf(care);
  const achievements = [...g.achievements];
  for (const a of ACHIEVEMENTS) {
    if (achievements.includes(a)) continue;
    if (achievementValue(a, stats, xp) >= ACHIEVEMENT_GOAL[a].target) {
      achievements.push(a);
      xp += XP_PER_ACHIEVEMENT;
    }
  }
  const level = levelOf(xp);
  const before = levelOf(g.xp);
  const room = [...g.room];
  for (const f of FURNITURE) {
    const u = FURNITURE_UNLOCK[f];
    if (room.includes(f) || !isUnlocked(u, level, achievements)) continue;
    if (!isUnlocked(u, before, g.achievements)) room.push(f);
  }
  return { xp, stats, achievements, room };
}

export interface NextUnlock {
  level: number;
  foods: PetFood[];
  toys: PetToy[];
  furniture: Furniture[];
}

/** What the next level with anything new opens */
/** Furniture every new room starts with */
export const STARTER_ROOM: readonly Furniture[] = ["rug"];

/** The achievement closest to done, to cheer on */
export function closestAchievement(g: PetGrowth): Achievement | null {
  let best: Achievement | null = null;
  let bestK = -1;
  for (const a of ACHIEVEMENTS) {
    if (g.achievements.includes(a)) continue;
    const k = achievementValue(a, g.stats, g.xp) / ACHIEVEMENT_GOAL[a].target;
    if (k > bestK) {
      bestK = k;
      best = a;
    }
  }
  return best;
}

export function nextUnlock(level: number): NextUnlock | null {
  const levels = [
    ...Object.values(FOOD_LEVEL),
    ...Object.values(TOY_LEVEL),
    ...Object.values(FURNITURE_UNLOCK).flatMap((u) => ("level" in u ? [u.level] : [])),
  ].filter((l) => l > level);
  if (!levels.length) return null;
  const at = Math.min(...levels);
  const keys = <K extends string>(rec: Record<K, number>) =>
    (Object.keys(rec) as K[]).filter((k) => rec[k] === at);
  return {
    level: at,
    foods: keys(FOOD_LEVEL),
    toys: keys(TOY_LEVEL),
    furniture: FURNITURE.filter((f) => {
      const u = FURNITURE_UNLOCK[f];
      return "level" in u && u.level === at;
    }),
  };
}

/** Everything a level-up from `from` to `to` opened */
export function unlockedBetween(from: number, to: number) {
  const opened = <K extends string>(rec: Record<K, number>) =>
    (Object.keys(rec) as K[]).filter((k) => rec[k] > from && rec[k] <= to);
  return { foods: opened(FOOD_LEVEL), toys: opened(TOY_LEVEL) };
}
