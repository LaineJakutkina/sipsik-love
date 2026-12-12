<script setup lang="ts">
import { computed } from "vue";
import { today } from "@/domain/dates";
import { newYearCountdown } from "@/domain/season";
import { DAY_FORMS, plural } from "@/shared/lib/plural";

const text = computed(() => {
  const countdown = newYearCountdown(today());
  switch (countdown?.kind) {
    case "before":
      return `🎄 До Нового года ${countdown.days} ${plural(countdown.days, DAY_FORMS)}`;
    case "eve":
      return "🎄 Завтра Новый год!";
    case "after":
      return "🎉 С Новым годом!";
    case undefined:
      return null;
  }
});
</script>

<template>
  <p v-if="text" class="self-center text-center text-[13px] font-bold opacity-95">{{ text }}</p>
</template>
