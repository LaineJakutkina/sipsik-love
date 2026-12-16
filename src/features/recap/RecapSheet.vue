<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from "vue";
import { today } from "@/domain/dates";
import { formatNumber, t, tn } from "@/domain/i18n";
import type { MoodId } from "@/domain/moods";
import { RECAP_EMOJI, recapCards, recapYear, type RecapCard, type YearRecap } from "@/domain/recap";
import { errorMessage } from "@/services/api/client";
import { recapCall } from "@/services/api/recap";
import { telegram } from "@/services/telegram";
import { config } from "@/shared/config";
import { Button } from "@/shared/ui/button";
import { SheetTitle } from "@/shared/ui/sheet";
import { Skeleton } from "@/shared/ui/skeleton";
import { useSessionStore } from "@/stores/session";

const MOOD_EMOJI: Record<MoodId, string> = {
  happy: "😊",
  neutral: "🙂",
  tired: "😴",
  angry: "😤",
  tears: "🥲",
};

const session = useSessionStore();
const year = recapYear(today());
const recap = shallowRef<YearRecap | null>(null);
const failed = ref("");
const index = ref(0);

const cards = computed(() => (recap.value ? recapCards(recap.value, session.solo) : []));
const card = computed<RecapCard | null>(() => cards.value[index.value] ?? null);
const pet = computed(() => session.petName);

async function load() {
  failed.value = "";
  try {
    recap.value = await recapCall(year);
  } catch (e) {
    failed.value = errorMessage(e);
  }
}
onMounted(load);

function go(step: number) {
  const next = index.value + step;
  if (next < 0 || next >= cards.value.length) return;
  index.value = next;
  telegram.haptic("light");
}

function statLine(c: Extract<RecapCard, { kind: "stat" }>) {
  return tn(`recap.stats.${c.stat}.value`, c.value);
}

function share() {
  const list = cards.value
    .flatMap((c) => (c.kind === "stat" ? [`${RECAP_EMOJI[c.stat]} ${statLine(c)}`] : []))
    .join(", ");
  const text = t(session.solo ? "recap.shareSolo" : "recap.sharePair", { year, list });
  const url = `https://t.me/${config.botUsername}`;
  telegram.openTelegramLink(
    `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  );
}
</script>

<template>
  <div class="flex min-h-[420px] flex-col gap-4">
    <SheetTitle>{{ t(session.solo ? "recap.card.titleSolo" : "recap.card.titlePair", { year }) }}</SheetTitle>

    <template v-if="card">
      <div class="flex gap-1" aria-hidden="true">
        <span
          v-for="(_, i) in cards"
          :key="i"
          class="bg-muted data-[on=true]:bg-secondary h-1 flex-1 rounded-full transition-colors duration-200"
          :data-on="i <= index"
        />
      </div>

      <div
        class="bg-primary text-primary-foreground relative flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl px-5 py-8 text-center"
      >
        <template v-if="card.kind === 'intro'">
          <span class="text-6xl leading-none">🎄</span>
          <b class="text-3xl font-extrabold">{{ year }}</b>
          <p class="text-sm font-semibold opacity-85">
            {{ t(session.solo ? "recap.introSolo" : "recap.introPair") }}
          </p>
        </template>
        <template v-else-if="card.kind === 'stat'">
          <span class="text-6xl leading-none">{{ RECAP_EMOJI[card.stat] }}</span>
          <b class="tabular text-3xl font-extrabold">{{ statLine(card) }}</b>
          <p class="text-sm font-semibold opacity-85">
            {{ t(`recap.stats.${card.stat}.about`, { pet, n: formatNumber(card.value) }) }}
          </p>
        </template>
        <template v-else-if="card.kind === 'mood'">
          <span class="text-6xl leading-none">{{ MOOD_EMOJI[card.mood] }}</span>
          <b class="text-2xl font-extrabold">{{ t(`domain.moods.names.${card.mood}`) }}</b>
          <p class="text-sm font-semibold opacity-85">{{ t("recap.moodAbout") }}</p>
        </template>
        <template v-else>
          <span class="text-6xl leading-none">💜</span>
          <b class="text-2xl font-extrabold">{{ t("recap.outroTitle") }}</b>
          <p class="text-sm font-semibold opacity-85">
            {{ t(session.solo ? "recap.outroSolo" : "recap.outroPair", { pet }) }}
          </p>
          <Button variant="secondary" class="mt-2" @click="share">{{ t("recap.share") }}</Button>
        </template>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <Button variant="outline" :disabled="index === 0" @click="go(-1)">{{ t("common.actions.back") }}</Button>
        <Button :disabled="index >= cards.length - 1" @click="go(1)">{{ t("recap.next") }}</Button>
      </div>
    </template>

    <template v-else-if="failed">
      <p class="text-muted-foreground text-center text-sm font-semibold">{{ failed }}</p>
      <Button variant="outline" @click="load">{{ t("recap.retry") }}</Button>
    </template>

    <template v-else>
      <Skeleton class="h-1 rounded-full" />
      <Skeleton class="min-h-[300px] flex-1 rounded-3xl" />
      <Skeleton class="h-[46px] rounded-full" />
    </template>
  </div>
</template>
