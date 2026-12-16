import { useDocumentVisibility, useIntervalFn } from "@vueuse/core";
import { onMounted, watch } from "vue";
import { usePetStore } from "@/stores/pet";

/** The partner's care shows up within a minute */
const SYNC_MS = 60_000;

/** Keep the tamagotchi fresh while the Games tab is open */
export function usePetSync() {
  const pet = usePetStore();
  const visibility = useDocumentVisibility();

  onMounted(() => void pet.load());
  useIntervalFn(() => {
    if (visibility.value === "visible") void pet.load();
  }, SYNC_MS);
  watch(visibility, (v) => {
    if (v === "visible") void pet.load();
  });
}
