import { useTimeoutFn } from "@vueuse/core";
import { computed, ref, watch } from "vue";
import { t } from "@/domain/i18n";
import { isNapTime, type PetNeed } from "@/domain/petCare";
import { usePetStore } from "@/stores/pet";
import { useSessionStore } from "@/stores/session";
import { useGamesUiStore } from "./gamesUi";

const SAY_MS = 3_000;

type Line = { kind: "thanks"; need: PetNeed } | { kind: "refuse" };

/**
 * What the cat says on the Games tab: a thank-you after care, «no citrus!» after a
 * refused treat; quiet during hands-on care; otherwise what it wants or how it feels.
 */
export function usePetSpeech() {
  const pet = usePetStore();
  const ui = useGamesUiStore();
  const session = useSessionStore();
  const line = ref<Line | null>(null);
  const { start } = useTimeoutFn(() => (line.value = null), SAY_MS, { immediate: false });

  function show(next: Line) {
    line.value = next;
    start();
  }
  watch(
    () => pet.cheer,
    (cheer) => {
      if (cheer) show({ kind: "thanks", need: cheer.need });
    },
  );
  watch(
    () => ui.refused,
    () => show({ kind: "refuse" }),
  );

  return computed<string | null>(() => {
    const said = line.value;
    if (said) return said.kind === "refuse" ? t("games.pet.refuse") : t(`games.pet.thanks.${said.need}`);
    if (ui.mode !== "idle" || !pet.feeling || !pet.wants) return null;
    if (isNapTime(new Date(pet.now))) return t("games.pet.napping");
    if (pet.feeling === "sad" || pet.feeling === "meh") return t(`games.pet.wants.${pet.wants}`);
    if (pet.feeling === "great") return t(session.solo ? "games.pet.greatSolo" : "games.pet.greatPair");
    return null;
  });
}
