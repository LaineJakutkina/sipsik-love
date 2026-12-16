import { defineStore } from "pinia";
import { ref } from "vue";
import {
  MODE_FOR,
  PET_FOODS,
  PET_TOYS,
  type PetFood,
  type PetMode,
  type PetNeed,
  type PetToy,
} from "@/domain/petCare";

/** Games tab state shared by the band (the stage) and the page (the tools) */
export const useGamesUiStore = defineStore("gamesUi", () => {
  const mode = ref<PetMode>("idle");
  const food = ref<PetFood>(PET_FOODS[0]);
  const toy = ref<PetToy>(PET_TOYS[0]);
  /** Washing, lulling or the play round, 0–1 */
  const progress = ref(0);
  /** Bumped when the cat turns a treat down, so it can say so */
  const refused = ref(0);

  function start(need: PetNeed) {
    const next = MODE_FOR[need];
    mode.value = mode.value === next ? "idle" : next;
    progress.value = 0;
  }

  function finish() {
    mode.value = "idle";
    progress.value = 0;
  }

  return { mode, food, toy, progress, refused, start, finish };
});
