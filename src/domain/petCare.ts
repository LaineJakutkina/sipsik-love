import type { MoodId } from "./moods";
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
/** Points one care action adds */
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
export function afterCare(snapshot: PetSnapshot, need: PetNeed, now: number): PetSnapshot {
  const needs = levelsAt(snapshot, now);
  needs[need] = clamp(needs[need] + PET_GAIN);
  const at = new Date(now).toISOString();
  return { needs, at, last: { who: "me", need, at } };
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
