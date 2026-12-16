<script setup lang="ts">
import { computed } from "vue";
import { t, tn } from "@/domain/i18n";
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
/** Only what is open; the rest is one quiet line, so the panel stays short */
const foods = computed(() => PET_FOODS.filter((f) => FOOD_LEVEL[f] <= pet.level));
const toys = computed(() => PET_TOYS.filter((x) => TOY_LEVEL[x] <= pet.level));
const lockedFoods = computed(() => PET_FOODS.length - foods.value.length);
const lockedToys = computed(() => PET_TOYS.length - toys.value.length);
const showProgress = computed(() => ui.mode === "play" || ui.mode === "sleep" || ui.mode === "wash");
</script>

<template>
  <div class="bg-muted flex flex-col gap-3 rounded-2xl p-3">
    <p class="text-sm font-semibold">{{ hint }}</p>
    <div v-if="ui.mode === 'feed'" class="flex flex-wrap gap-2">
      <Button
        v-for="food in foods"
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
        v-for="toy in toys"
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
    <p v-if="ui.mode === 'feed' && lockedFoods" class="text-muted-foreground text-xs font-semibold">
      🔒 {{ tn("games.growth.moreFoods", lockedFoods) }}
    </p>
    <p v-if="ui.mode === 'play' && lockedToys" class="text-muted-foreground text-xs font-semibold">
      🔒 {{ tn("games.growth.moreToys", lockedToys) }}
    </p>
    <Progress v-if="showProgress" :model-value="ui.progress * 100" />
    <Button variant="ghost" size="sm" class="self-center" @click="ui.finish()">
      {{ t("games.pet.stop") }}
    </Button>
  </div>
</template>
