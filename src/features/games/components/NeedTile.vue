<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/domain/i18n";
import { barTone, type PetNeed } from "@/domain/petCare";
import { Progress } from "@/shared/ui/progress";

const props = defineProps<{ need: PetNeed; level: number }>();
const tone = computed(() => barTone(props.level));
</script>

<template>
  <div class="min-w-0">
    <div class="mb-1 flex items-baseline justify-between gap-2 text-xs font-bold">
      <span class="truncate">{{ t(`games.pet.needs.${need}`) }}</span>
      <span class="tabular text-muted-foreground data-[tone=low]:text-destructive" :data-tone="tone">
        {{ Math.round(level) }}%
      </span>
    </div>
    <Progress :model-value="level" />
  </div>
</template>
