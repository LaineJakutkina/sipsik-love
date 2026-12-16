<script setup lang="ts">
import { computed, onBeforeUnmount, useTemplateRef, watch } from "vue";
import { FOOD_EMOJI, petFace, TOY_EMOJI, type PetCare, type PetNeed } from "@/domain/petCare";
import { ACHIEVEMENT_EMOJI, FURNITURE_EMOJI, unlockedBetween } from "@/domain/petGrowth";
import { formatList, t } from "@/domain/i18n";
import { notify } from "@/services/notify";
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
const room = computed(() => pet.growth?.room ?? []);
const item = computed(() => (ui.mode === "feed" ? ui.food : ui.mode === "play" ? ui.toy : null));

watch(
  () => pet.cheer,
  (cheer) => {
    if (cheer) stage.value?.celebrate(CARE_EMOJI[cheer.need]);
  },
);

/** Level-ups, achievements and new furniture: a burst on the stage and a toast */
watch(
  () => pet.news,
  (news) => {
    if (!news) return;
    const lines: string[] = [];
    if (news.to > news.from) {
      stage.value?.celebrate(`⭐ ${news.to}`);
      const opened = unlockedBetween(news.from, news.to);
      const things = [
        ...opened.foods.map((f) => `${FOOD_EMOJI[f]} ${t(`games.pet.foods.${f}`)}`),
        ...opened.toys.map((x) => `${TOY_EMOJI[x]} ${t(`games.pet.toys.${x}`)}`),
      ];
      lines.push(t("games.growth.levelUp", { pet: session.petName, n: news.to }));
      if (things.length) lines.push(t("games.growth.opened", { things: formatList(things) }));
    }
    for (const a of news.achievements) {
      lines.push(`${ACHIEVEMENT_EMOJI[a]} ${t("games.growth.gotAchievement", { name: t(`games.growth.achievements.${a}.name`) })}`);
    }
    if (news.furniture.length) {
      const names = news.furniture.map((f) => `${FURNITURE_EMOJI[f]} ${t(`games.growth.furniture.${f}`)}`);
      lines.push(t("games.growth.newFurniture", { things: formatList(names) }));
    }
    if (lines.length) notify(lines.join(" "), "success");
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
    <h1 class="sr-only">{{ t("games.title") }}</h1>
    <div class="relative">
      <PetStage
      ref="stage"
      :look="look"
      :needs="pet.levels"
      :room="room"
      :mode="ui.mode"
      :item="item"
      :say="say"
      @done="done"
      @refuse="ui.refused++"
      @progress="(k) => (ui.progress = k)"
      @hit="(kind) => telegram.haptic(kind)"
      />
      <span
        v-if="pet.growth"
        class="bg-primary text-primary-foreground pointer-events-none absolute bottom-2.5 left-2.5 rounded-full px-2.5 py-1 text-xs font-extrabold"
      >
        ⭐ {{ t("games.growth.levelShort", { n: pet.level }) }}
      </span>
    </div>
  </div>
</template>
