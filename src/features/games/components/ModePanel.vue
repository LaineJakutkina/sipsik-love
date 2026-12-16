<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/domain/i18n";
import { FOOD_EMOJI, PET_FOODS, PET_TOYS, TOY_EMOJI } from "@/domain/petCare";
import { FOOD_LEVEL, TOY_LEVEL } from "@/domain/petGrowth";
import { usePetStore } from "@/stores/pet";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import { useGamesUiStore } from "../gamesUi";

/** What to do on the stage in the current care mode, with treat/toy pickers */
const ui = useGamesUiStore();
const pet = usePetStore();

const hint = computed(() => (ui.mode === "idle" ? "" : t(`games.pet.how.${ui.mode}`)));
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
        :disabled="FOOD_LEVEL[food] > pet.level"
        @click="ui.food = food"
      >
        <span class="text-base leading-none">{{ FOOD_EMOJI[food] }}</span>
        {{ t(`games.pet.foods.${food}`) }}
        <template v-if="FOOD_LEVEL[food] > pet.level">
          · 🔒 {{ t("games.growth.levelShort", { n: FOOD_LEVEL[food] }) }}
        </template>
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
        :disabled="TOY_LEVEL[toy] > pet.level"
        @click="ui.toy = toy"
      >
        <span class="text-base leading-none">{{ TOY_EMOJI[toy] }}</span>
        {{ t(`games.pet.toys.${toy}`) }}
        <template v-if="TOY_LEVEL[toy] > pet.level">
          · 🔒 {{ t("games.growth.levelShort", { n: TOY_LEVEL[toy] }) }}
        </template>
      </Button>
    </div>
    <Progress v-if="showProgress" :model-value="ui.progress * 100" />
    <Button variant="ghost" size="sm" class="self-center" @click="ui.finish()">
      {{ t("games.pet.stop") }}
    </Button>
  </div>
</template>
