<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/domain/i18n";
import { SheetTitle } from "@/shared/ui/sheet";
import CareCards from "./components/CareCards.vue";
import DailyQuestion from "./components/DailyQuestion.vue";
import DailyTasks from "./components/DailyTasks.vue";
import ItemsCard from "./components/ItemsCard.vue";
import MoodPicker from "./components/MoodPicker.vue";
import NoteCard from "./components/NoteCard.vue";
import SoonCard from "./components/SoonCard.vue";
import UsStats from "./components/UsStats.vue";
import type { UsTileId } from "./useTodayTiles";

/** A «Сегодня» tile opened: its full card. The card has its own heading, so the sheet title is for screen readers. */
const props = defineProps<{ tile: UsTileId }>();
const title = computed(() => t(`us.tiles.${props.tile}`));
</script>

<template>
  <div class="flex flex-col gap-3">
    <SheetTitle class="sr-only">{{ title }}</SheetTitle>
    <MoodPicker v-if="tile === 'mood'" />
    <DailyTasks v-else-if="tile === 'tasks'" />
    <DailyQuestion v-else-if="tile === 'question'" />
    <NoteCard v-else-if="tile === 'note'" />
    <CareCards v-else-if="tile === 'care'" />
    <SoonCard v-else-if="tile === 'soon'" />
    <ItemsCard v-else-if="tile === 'items'" />
    <UsStats v-else-if="tile === 'stats'" />
  </div>
</template>
