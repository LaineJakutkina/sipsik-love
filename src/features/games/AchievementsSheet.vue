<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/domain/i18n";
import {
  ACHIEVEMENT_EMOJI,
  ACHIEVEMENT_GOAL,
  ACHIEVEMENTS,
  achievementValue,
  closestAchievement,
  type Achievement,
} from "@/domain/petGrowth";
import { ListRow } from "@/shared/components";
import { SheetTitle } from "@/shared/ui/sheet";
import { usePetStore } from "@/stores/pet";

const pet = usePetStore();
const closest = computed(() => (pet.growth ? closestAchievement(pet.growth) : null));

function progress(a: Achievement): string {
  const g = pet.growth;
  if (!g) return "";
  const target = ACHIEVEMENT_GOAL[a].target;
  return `${Math.min(target, achievementValue(a, g.stats, g.xp))}/${target}`;
}
</script>

<template>
  <div>
    <SheetTitle>{{ t("games.growth.achievementsTitle") }}</SheetTitle>
    <ul class="mt-2">
      <ListRow
        v-for="a in ACHIEVEMENTS"
        :key="a"
        :done="pet.growth?.achievements.includes(a)"
        :class="a === closest ? 'bg-accent -mx-2 rounded-2xl border-t-0 px-2' : ''"
      >
        <template #lead>
          <span
            class="data-[got=false]:opacity-35 text-2xl leading-none data-[got=false]:grayscale"
            :data-got="!!pet.growth?.achievements.includes(a)"
          >
            {{ ACHIEVEMENT_EMOJI[a] }}
          </span>
        </template>
        <b class="block text-sm font-bold">{{ t(`games.growth.achievements.${a}.name`) }}</b>
        <span v-if="a === closest" class="text-peach-ink block text-[11px] font-extrabold">
          {{ t("games.growth.almost") }}
        </span>
        <span class="text-muted-foreground text-xs font-semibold">
          {{ t(`games.growth.achievements.${a}.about`) }}
        </span>
        <template #trail>
          <span class="tabular text-xs font-bold">
            {{ pet.growth?.achievements.includes(a) ? "✓" : progress(a) }}
          </span>
        </template>
      </ListRow>
    </ul>
  </div>
</template>
