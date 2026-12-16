<script setup lang="ts">
import { computed, onBeforeUnmount, useTemplateRef, watch } from "vue";
import { t } from "@/domain/i18n";
import { petFace, type PetCare, type PetNeed } from "@/domain/petCare";
import PetStage from "@/game/vue/PetStage.vue";
import { telegram } from "@/services/telegram";
import { usePetStore } from "@/stores/pet";
import { useSessionStore } from "@/stores/session";
import { useGamesUiStore } from "./gamesUi";
import { usePetSpeech } from "./usePetSpeech";

const CARE_EMOJI: Record<PetNeed, string> = { food: "🐟", fun: "🧶", energy: "💤", clean: "🫧" };

const session = useSessionStore();
const pet = usePetStore();
const ui = useGamesUiStore();
const say = usePetSpeech();
const stage = useTemplateRef("stage");

const couple = computed(() => session.app.couple);
const look = computed(() => ({
  mood: pet.feeling ? petFace(pet.feeling) : "neutral",
  coat: couple.value.coat,
  worn: couple.value.worn,
  clicks: couple.value.clicks,
}));
const item = computed(() => (ui.mode === "feed" ? ui.food : ui.mode === "play" ? ui.toy : null));

watch(
  () => pet.cheer,
  (cheer) => {
    if (cheer) stage.value?.celebrate(CARE_EMOJI[cheer.need]);
  },
);

async function done(care: PetCare) {
  ui.finish();
  await pet.care(care);
}

/** Leaving the tab ends any care in progress */
onBeforeUnmount(() => ui.finish());
</script>

<template>
  <div>
    <h1>{{ t("games.title") }}</h1>
    <PetStage
      ref="stage"
      :look="look"
      :needs="pet.levels"
      :mode="ui.mode"
      :item="item"
      :say="say"
      @done="done"
      @refuse="ui.refused++"
      @progress="(k) => (ui.progress = k)"
      @hit="(kind) => telegram.haptic(kind)"
    />
  </div>
</template>
