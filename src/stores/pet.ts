import { useIntervalFn } from "@vueuse/core";
import { defineStore } from "pinia";
import { computed, ref, shallowRef } from "vue";
import {
  afterCare,
  canCare,
  feelingOf,
  levelsAt,
  lowestNeed,
  type PetCare,
  type PetNeed,
  type PetSnapshot,
} from "@/domain/petCare";
import { levelOf, type Achievement, type Furniture, type PetGrowth } from "@/domain/petGrowth";
import { errorMessage } from "@/services/api/client";
import { petCall } from "@/services/api/pet";
import { notify } from "@/services/notify";

export interface PetNews {
  id: number;
  from: number;
  to: number;
  achievements: Achievement[];
  furniture: Furniture[];
}

/** Levels are recounted locally this often between server syncs */
const CLOCK_MS = 20_000;

/** The couple's tamagotchi: shared needs synced with the `pet` function */
export const usePetStore = defineStore("pet", () => {
  const snapshot = shallowRef<PetSnapshot | null>(null);
  const failed = ref(false);
  /** Clock for the countdown of the bars, ms */
  const now = ref(Date.now());
  useIntervalFn(() => (now.value = Date.now()), CLOCK_MS);
  /** The latest care done on this device, for the cat's thank-you */
  const cheer = shallowRef<{ need: PetNeed; id: number } | null>(null);
  /** What the latest care brought: a new level, achievements, furniture */
  const news = shallowRef<PetNews | null>(null);
  let pending = 0;

  const levels = computed(() =>
    snapshot.value ? levelsAt(snapshot.value, now.value) : null,
  );
  const feeling = computed(() => (levels.value ? feelingOf(levels.value) : null));
  const wants = computed(() => (levels.value ? lowestNeed(levels.value) : null));
  const last = computed(() => snapshot.value?.last ?? null);
  const growth = computed(() => snapshot.value?.growth ?? null);
  const level = computed(() => (growth.value ? levelOf(growth.value.xp) : 1));

  function announce(before: PetGrowth, after: PetGrowth) {
    const from = levelOf(before.xp);
    const to = levelOf(after.xp);
    const achievements = after.achievements.filter((a) => !before.achievements.includes(a));
    const furniture = after.room.filter((f) => !before.room.includes(f));
    if (to === from && !achievements.length && !furniture.length) return;
    news.value = { id: (news.value?.id ?? 0) + 1, from, to, achievements, furniture };
  }

  async function load() {
    try {
      const next = await petCall({ action: "get" });
      // a care request in flight wins over an older read
      if (!pending) snapshot.value = next;
      failed.value = false;
    } catch {
      failed.value = !snapshot.value;
    }
  }

  /** Optimistic care: the bar fills at once, the server answer replaces it */
  async function care(detail: PetCare): Promise<boolean> {
    const before = snapshot.value;
    const { need } = detail;
    if (!before || !levels.value || !canCare(levels.value, need)) return false;
    snapshot.value = afterCare(before, detail, Date.now());
    cheer.value = { need, id: (cheer.value?.id ?? 0) + 1 };
    pending++;
    try {
      const next = await petCall({ action: "care", ...detail });
      snapshot.value = next;
      announce(before.growth, next.growth);
      return true;
    } catch (e) {
      snapshot.value = before;
      notify(errorMessage(e), "error");
      return false;
    } finally {
      pending--;
    }
  }

  /** Put furniture into the room or take it out; the room updates at once */
  async function setRoom(item: Furniture, on: boolean) {
    const before = snapshot.value;
    if (!before) return;
    const room = before.growth.room.filter((f) => f !== item);
    if (on) room.push(item);
    snapshot.value = { ...before, growth: { ...before.growth, room } };
    try {
      snapshot.value = await petCall({ action: "room", item, on });
    } catch (e) {
      snapshot.value = before;
      notify(errorMessage(e), "error");
    }
  }

  return {
    snapshot,
    failed,
    cheer,
    news,
    now,
    levels,
    feeling,
    wants,
    last,
    growth,
    level,
    load,
    care,
    setRoom,
  };
});
