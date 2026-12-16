<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/domain/i18n";
import { barTone, wantsCare, type PetNeed } from "@/domain/petCare";
import { Button } from "@/shared/ui/button";
import { Progress } from "@/shared/ui/progress";

const props = defineProps<{ need: PetNeed; level: number }>();
const emit = defineEmits<{ care: [] }>();

const tone = computed(() => barTone(props.level));
const open = computed(() => wantsCare(props.level));
</script>

<template>
  <div class="flex items-center gap-3">
    <div class="min-w-0 flex-1">
      <div class="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-bold">
        <span>{{ t(`games.pet.needs.${need}`) }}</span>
        <span
          class="tabular text-muted-foreground data-[tone=low]:text-destructive text-xs"
          :data-tone="tone"
        >
          {{ Math.round(level) }}%
        </span>
      </div>
      <Progress :model-value="level" />
    </div>
    <Button
      :variant="tone === 'low' ? 'default' : 'outline'"
      size="sm"
      class="w-32 py-2"
      :disabled="!open"
      @click="emit('care')"
    >
      {{ open ? t(`games.pet.actions.${need}`) : t(`games.pet.full.${need}`) }}
    </Button>
  </div>
</template>
