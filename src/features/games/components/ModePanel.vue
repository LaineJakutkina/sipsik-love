<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/domain/i18n";
import { FOOD_EMOJI, PET_FOODS, PET_TOYS, TOY_EMOJI } from "@/domain/petCare";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import { useGamesUiStore } from "../gamesUi";

/** What to do on the stage in the current care mode, with treat/toy pickers */
const ui = useGamesUiStore();

const hint = computed(() => {
  switch (ui.mode) {
    case "feed":
      return t("games.pet.how.feed");
    case "play":
      return t("games.pet.how.play");
    case "sleep":
      return t("games.pet.how.sleep");
    case "wash":
      return t("games.pet.how.wash");
    case "idle":
      return "";
  }
});
const showProgress = computed(() => ui.mode === "play" || ui.mode === "sleep" || ui.mode === "wash");
</script>

<template>
  <div class="bg-muted flex flex-col gap-3 rounded-2xl p-3">
    <p class="text-sm font-semibold">{{ hint }}</p>
    <div v-if="ui.mode === 'feed'" class="flex flex-wrap gap-2">
      <Button
        v-for="food in PET_FOODS"
        :key="food"
        :variant="ui.food === food ? 'secondary' : 'outline'"
        size="sm"
        class="gap-1 px-3 py-1.5"
        :aria-pressed="ui.food === food"
        @click="ui.food = food"
      >
        <span class="text-base leading-none">{{ FOOD_EMOJI[food] }}</span>
        {{ t(`games.pet.foods.${food}`) }}
      </Button>
    </div>
    <div v-if="ui.mode === 'play'" class="flex flex-wrap gap-2">
      <Button
        v-for="toy in PET_TOYS"
        :key="toy"
        :variant="ui.toy === toy ? 'secondary' : 'outline'"
        size="sm"
        class="gap-1 px-3 py-1.5"
        :aria-pressed="ui.toy === toy"
        @click="ui.toy = toy"
      >
        <span class="text-base leading-none">{{ TOY_EMOJI[toy] }}</span>
        {{ t(`games.pet.toys.${toy}`) }}
      </Button>
    </div>
    <Progress v-if="showProgress" :model-value="ui.progress * 100" />
    <Button variant="ghost" size="sm" class="self-center" @click="ui.finish()">
      {{ t("games.pet.stop") }}
    </Button>
  </div>
</template>
