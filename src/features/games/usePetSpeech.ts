import { useTimeoutFn } from "@vueuse/core";
import { computed, ref, watch } from "vue";
import { t } from "@/domain/i18n";
import type { PetNeed } from "@/domain/petCare";
import { usePetStore } from "@/stores/pet";
import { useSessionStore } from "@/stores/session";

const THANKS_MS = 3_000;

/** What the cat says on the Games tab: a thank-you after care, else what it wants */
export function usePetSpeech() {
  const pet = usePetStore();
  const session = useSessionStore();
  const thanked = ref<PetNeed | null>(null);
  const { start } = useTimeoutFn(() => (thanked.value = null), THANKS_MS, { immediate: false });

  watch(
    () => pet.cheer,
    (cheer) => {
      if (!cheer) return;
      thanked.value = cheer.need;
      start();
    },
  );

  return computed<string | null>(() => {
    if (thanked.value) return t(`games.pet.thanks.${thanked.value}`);
    if (!pet.feeling || !pet.wants) return null;
    if (pet.feeling === "sad" || pet.feeling === "meh") return t(`games.pet.wants.${pet.wants}`);
    if (pet.feeling === "great") return t(session.solo ? "games.pet.greatSolo" : "games.pet.greatPair");
    return null;
  });
}
