<script setup lang="ts">
import { computed, useTemplateRef, watch } from "vue";
import { t } from "@/domain/i18n";
import { petFace } from "@/domain/petCare";
import CatStage from "@/game/vue/CatStage.vue";
import { telegram } from "@/services/telegram";
import { usePetStore } from "@/stores/pet";
import { useSessionStore } from "@/stores/session";
import { usePetSpeech } from "./usePetSpeech";

const CARE_EMOJI = { food: "🐟", fun: "🧶", energy: "💤", clean: "🫧" } as const;

const session = useSessionStore();
const pet = usePetStore();
const say = usePetSpeech();
const stage = useTemplateRef("stage");

const couple = computed(() => session.app.couple);
const look = computed(() => ({
  mood: pet.feeling ? petFace(pet.feeling) : "neutral",
  coat: couple.value.coat,
  worn: couple.value.worn,
  clicks: couple.value.clicks,
}));

watch(
  () => pet.cheer,
  (cheer) => {
    if (cheer) stage.value?.celebrate(CARE_EMOJI[cheer.need]);
  },
);

function boop() {
  stage.value?.boop();
  telegram.haptic("light");
}
</script>

<template>
  <div>
    <h1>{{ t("games.title") }}</h1>
    <CatStage ref="stage" :look="look" :say="say" :label="t('games.pet.tap')" @pet="boop" />
  </div>
</template>
