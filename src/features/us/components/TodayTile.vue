<script setup lang="ts">
import type { UsTile } from "../useTodayTiles";

/** One tile of the «Сегодня» grid: emoji, name and what is new; peach when it waits for you */
defineProps<{ tile: UsTile }>();
const emit = defineEmits<{ open: [] }>();
</script>

<template>
  <button
    type="button"
    class="press bg-card border-primary/10 shadow-navy/10 data-[hot=true]:bg-accent data-[hot=true]:border-secondary flex min-h-[86px] min-w-0 flex-col items-start gap-1 rounded-[20px] border p-3 text-left shadow-md"
    :data-hot="tile.hot"
    @click="emit('open')"
  >
    <span class="text-2xl leading-none" aria-hidden="true">{{ tile.emoji }}</span>
    <b class="text-sm leading-tight font-extrabold">{{ tile.title }}</b>
    <span class="text-muted-foreground line-clamp-2 text-xs leading-snug font-semibold">
      {{ tile.status }}
    </span>
  </button>
</template>
