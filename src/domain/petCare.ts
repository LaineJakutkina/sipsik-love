import type { MoodId } from "./moods";
import type { PetGrowth } from "./petGrowth";
import type { Who } from "./types";

/**
 * Tamagotchi: the couple's shared pet on the Games tab. Four needs from 0 to 100 go down
 * with time; caring for one raises it. The server (Supabase function `pet`) keeps the same
 * numbers — change them together.
 */
export const PET_NEEDS = ["food", "fun", "energy", "clean"] as const;
export type PetNeed = (typeof PET_NEEDS)[number];
export type PetLevels = Record<PetNeed, number>;

/** Points lost per hour */
export const PET_DECAY: PetLevels = { food: 5, fun: 4, energy: 3, clean: 2.5 };
/** Points washing or putting to bed adds */
export const PET_GAIN = 35;
/** At or above this the need is satisfied and its action rests */
export const PET_FULL = 95;
/** Below this the pet is unhappy and calls the couple in Telegram */
export const PET_LOW = 25;
const PET_OK = 55;
const HOUR_MS = 3_600_000;

export const isPetNeed = (v: string): v is PetNeed => PET_NEEDS.some((n) => n === v);

export interface PetLastCare {
  who: Who;
  need: PetNeed;
  at: string;
}

/** What the server returns: levels as of `at` and the latest care */
export interface PetSnapshot {
  needs: PetLevels;
  at: string;
  last: PetLastCare | null;
  growth: PetGrowth;
}

const clamp = (v: number) => Math.max(0, Math.min(100, v));

/** Levels at the moment `now` (ms), counted down from the snapshot */
export function levelsAt(snapshot: PetSnapshot, now: number): PetLevels {
  const hours = Math.max(0, (now - Date.parse(snapshot.at)) / HOUR_MS);
  const out: PetLevels = { ...snapshot.needs };
  for (const need of PET_NEEDS) out[need] = clamp(snapshot.needs[need] - PET_DECAY[need] * hours);
  return out;
}

/** The snapshot right after one care action, as the server will compute it */
export function afterCare(snapshot: PetSnapshot, care: PetCare, now: number): PetSnapshot {
  const needs = levelsAt(snapshot, now);
  needs[care.need] = clamp(needs[care.need] + careGain(care));
  const at = new Date(now).toISOString();
  return { ...snapshot, needs, at, last: { who: "me", need: care.need, at } };
}

/** A need below «full» can still be cared for */
export const wantsCare = (level: number) => level < PET_FULL;
export const canCare = (levels: PetLevels, need: PetNeed) => wantsCare(levels[need]);

/** The need the pet wants most */
export const lowestNeed = (levels: PetLevels): PetNeed =>
  PET_NEEDS.reduce((a, b) => (levels[b] < levels[a] ? b : a));

export type PetFeeling = "great" | "ok" | "meh" | "sad";

export function feelingOf(levels: PetLevels): PetFeeling {
  const low = levels[lowestNeed(levels)];
  if (low < PET_LOW) return "sad";
  if (low < PET_OK) return "meh";
  const avg = PET_NEEDS.reduce((s, n) => s + levels[n], 0) / PET_NEEDS.length;
  return avg >= 80 ? "great" : "ok";
}

/** The cat's face for a feeling */
export function petFace(feeling: PetFeeling): MoodId {
  switch (feeling) {
    case "great":
      return "happy";
    case "ok":
      return "neutral";
    case "meh":
      return "tired";
    case "sad":
      return "tears";
  }
}

export type PetBarTone = "good" | "mid" | "low";

export const barTone = (level: number): PetBarTone =>
  level < PET_LOW ? "low" : level < PET_OK ? "mid" : "good";

/* ---------- care details ---------- */

/** Treats: how much each fills the tummy. The cat refuses citrus (0). */
export const PET_FOODS = ["fish", "milk", "cookie", "tangerine", "shrimp", "cheese"] as const;
export type PetFood = (typeof PET_FOODS)[number];
export const FOOD_GAIN: Record<PetFood, number> = {
  fish: 35,
  milk: 25,
  cookie: 20,
  tangerine: 0,
  shrimp: 45,
  cheese: 30,
};
export const FOOD_EMOJI: Record<PetFood, string> = {
  fish: "🐟",
  milk: "🥛",
  cookie: "🍪",
  tangerine: "🍊",
  shrimp: "🍤",
  cheese: "🧀",
};
export const isPetFood = (v: string): v is PetFood => PET_FOODS.some((f) => f === v);
export const refuses = (food: PetFood) => FOOD_GAIN[food] === 0;

/** Toys for the play mini-game */
export const PET_TOYS = ["yarn", "mouse", "feather", "laser", "butterfly"] as const;
export type PetToy = (typeof PET_TOYS)[number];
export const TOY_EMOJI: Record<PetToy, string> = {
  yarn: "🧶",
  mouse: "🐭",
  feather: "🪶",
  laser: "🔴",
  butterfly: "🦋",
};

export const isPetToy = (v: string): v is PetToy => PET_TOYS.some((t) => t === v);

/** A play round gives between these, by its score 0–1 */
export const PLAY_MIN_GAIN = 15;
export const PLAY_MAX_GAIN = 40;

/** One care action with what it needs: the treat, the play score */
export type PetCare =
  | { need: "food"; food: PetFood }
  | { need: "fun"; score: number; catches: number }
  | { need: "energy" }
  | { need: "clean" };

export function careGain(care: PetCare): number {
  switch (care.need) {
    case "food":
      return FOOD_GAIN[care.food];
    case "fun":
      return Math.round(PLAY_MIN_GAIN + (PLAY_MAX_GAIN - PLAY_MIN_GAIN) * Math.max(0, Math.min(1, care.score)));
    case "energy":
    case "clean":
      return PET_GAIN;
  }
}

/* ---------- what the stage shows ---------- */

/** Ways to care on the stage; `idle` lets the cat live its life */
export const PET_MODES = ["idle", "feed", "play", "sleep", "wash"] as const;
export type PetMode = (typeof PET_MODES)[number];

/** The stage mode for caring about a need */
export const MODE_FOR: Record<PetNeed, Exclude<PetMode, "idle">> = {
  food: "feed",
  fun: "play",
  energy: "sleep",
  clean: "wash",
};

const NAP_FROM = 23;
const NAP_TO = 7;
/** At night the cat naps on its own */
export const isNapTime = (d: Date) => d.getHours() >= NAP_FROM || d.getHours() < NAP_TO;

/** How many dirt spots show on the fur for a cleanliness level */
export const dirtSpots = (clean: number) => (clean >= 70 ? 0 : clean >= 45 ? 2 : clean >= PET_LOW ? 4 : 6);
