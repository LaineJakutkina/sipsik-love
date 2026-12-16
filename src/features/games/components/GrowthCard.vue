<script setup lang="ts">
import { computed } from "vue";
import { formatList, t } from "@/domain/i18n";
import { FOOD_EMOJI, TOY_EMOJI } from "@/domain/petCare";
import { ACHIEVEMENTS, FURNITURE_EMOJI, levelProgress, nextUnlock, type PetGrowth } from "@/domain/petGrowth";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";
import { useRouter } from "vue-router";
import { useSheetsStore } from "@/stores/sheets";

/** Level, experience to the next one, what it opens; doors to achievements and the room */
const props = defineProps<{ growth: PetGrowth }>();
const sheets = useSheetsStore();
const router = useRouter();

const progress = computed(() => levelProgress(props.growth.xp));
const next = computed(() => {
  const n = nextUnlock(progress.value.level);
  if (!n) return null;
  const things = [
    ...n.foods.map((f) => `${FOOD_EMOJI[f]} ${t(`games.pet.foods.${f}`)}`),
    ...n.toys.map((x) => `${TOY_EMOJI[x]} ${t(`games.pet.toys.${x}`)}`),
    ...n.furniture.map((f) => `${FURNITURE_EMOJI[f]} ${t(`games.growth.furniture.${f}`)}`),
  ];
  return t("games.growth.next", { level: n.level, things: formatList(things) });
});
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-baseline justify-between gap-2">
      <b class="text-base font-extrabold">{{ t("games.growth.level", { n: progress.level }) }}</b>
      <span class="tabular text-muted-foreground text-xs font-bold">
        {{ t("games.growth.xp", { have: progress.have, need: progress.need }) }}
      </span>
    </div>
    <Progress :model-value="progress.k * 100" />
    <p v-if="next" class="text-muted-foreground text-xs font-semibold">{{ next }}</p>
    <div class="grid grid-cols-2 gap-2">
      <Button variant="outline" size="sm" class="py-2" @click="sheets.open('petAchievements')">
        🏆 {{ t("games.growth.achievementsButton", { n: growth.achievements.length, total: ACHIEVEMENTS.length }) }}
      </Button>
      <Button variant="outline" size="sm" class="py-2" @click="sheets.open('petRoom')">
        🛋️ {{ t("games.growth.roomButton") }}
      </Button>
    </div>
    <Button variant="secondary" size="sm" class="py-2" @click="router.push({ name: 'shop' })">
      🛍️ {{ t("games.growth.shopButton") }}
    </Button>
  </div>
</template>
