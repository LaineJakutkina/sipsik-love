<script setup lang="ts">
import { t } from "@/domain/i18n";
import { MODE_FOR, PET_NEEDS, wantsCare, type PetLevels, type PetNeed } from "@/domain/petCare";
import { Button } from "@/shared/ui/button";
import { useGamesUiStore } from "../gamesUi";

defineProps<{ levels: PetLevels }>();
const ui = useGamesUiStore();

const ICON: Record<PetNeed, string> = { food: "🐟", fun: "🧶", energy: "🌙", clean: "🫧" };
</script>

<template>
  <div class="grid grid-cols-4 gap-2">
    <Button
      v-for="need in PET_NEEDS"
      :key="need"
      :variant="ui.mode === MODE_FOR[need] ? 'default' : 'outline'"
      size="none"
      class="min-w-0 flex-col gap-1 rounded-2xl px-0.5 py-2 text-[10px] leading-tight tracking-tight"
      :disabled="!wantsCare(levels[need]) && ui.mode !== MODE_FOR[need]"
      :aria-pressed="ui.mode === MODE_FOR[need]"
      @click="ui.start(need)"
    >
      <span class="text-xl leading-none">{{ ICON[need] }}</span>
      {{ wantsCare(levels[need]) ? t(`games.pet.actions.${need}`) : t(`games.pet.full.${need}`) }}
    </Button>
  </div>
</template>
