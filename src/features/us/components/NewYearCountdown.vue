<script setup lang="ts">
import { computed } from "vue";
import { t, tn } from "@/domain/i18n";
import { today } from "@/domain/dates";
import { newYearCountdown } from "@/domain/season";

const text = computed(() => {
  const countdown = newYearCountdown(today());
  switch (countdown?.kind) {
    case "before":
      return tn("us.band.newYear.before", countdown.days);
    case "eve":
      return t("us.band.newYear.eve");
    case "after":
      return t("us.band.newYear.after");
    case undefined:
      return null;
  }
});
</script>

<template>
  <p v-if="text" class="self-center text-center text-[13px] font-bold opacity-95">{{ text }}</p>
</template>
