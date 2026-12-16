<script setup lang="ts">
import { computed } from "vue";
import { today } from "@/domain/dates";
import { t } from "@/domain/i18n";
import { isRecapSeason, recapYear } from "@/domain/recap";
import { Button } from "@/shared/ui/button";
import { Card, CardTitle } from "@/shared/ui/card";
import { useSessionStore } from "@/stores/session";
import { useSheetsStore } from "@/stores/sheets";

/** From mid-December to mid-January: an invitation to look back at the year */
const session = useSessionStore();
const sheets = useSheetsStore();
const day = today();
const show = computed(() => session.hasCouple && isRecapSeason(day));
const year = recapYear(day);
</script>

<template>
  <Card v-if="show" tone="dark" class="relative flex-row items-center justify-between gap-3 overflow-hidden">
    <div class="min-w-0 flex-1">
      <CardTitle>{{ t(session.solo ? "recap.card.titleSolo" : "recap.card.titlePair", { year }) }}</CardTitle>
      <p class="mt-1 text-[13px] opacity-85">{{ t("recap.card.text") }}</p>
    </div>
    <Button variant="secondary" @click="sheets.open('recap')">{{ t("recap.card.open") }}</Button>
  </Card>
</template>
