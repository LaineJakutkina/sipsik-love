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
import { errorMessage } from "@/services/api/client";
import { petCall } from "@/services/api/pet";
import { notify } from "@/services/notify";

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
  let pending = 0;

  const levels = computed(() =>
    snapshot.value ? levelsAt(snapshot.value, now.value) : null,
  );
  const feeling = computed(() => (levels.value ? feelingOf(levels.value) : null));
  const wants = computed(() => (levels.value ? lowestNeed(levels.value) : null));
  const last = computed(() => snapshot.value?.last ?? null);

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
      snapshot.value = await petCall({ action: "care", ...detail });
      return true;
    } catch (e) {
      snapshot.value = before;
      notify(errorMessage(e), "error");
      return false;
    } finally {
      pending--;
    }
  }

  return { snapshot, failed, cheer, now, levels, feeling, wants, last, load, care };
});
