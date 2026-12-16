<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/domain/i18n";
import { PET_NEEDS } from "@/domain/petCare";
import { Expand } from "@/shared/components";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { usePetStore } from "@/stores/pet";
import { useSessionStore } from "@/stores/session";
import CareTools from "./components/CareTools.vue";
import GrowthCard from "./components/GrowthCard.vue";
import LastCare from "./components/LastCare.vue";
import ModePanel from "./components/ModePanel.vue";
import NeedTile from "./components/NeedTile.vue";
import { useGamesUiStore } from "./gamesUi";
import { usePetSync } from "./usePetSync";

const pet = usePetStore();
const ui = useGamesUiStore();
const session = useSessionStore();
usePetSync();

const hint = computed(() =>
  t(session.solo ? "games.pet.hintSolo" : "games.pet.hintPair", { pet: session.petName }),
);
</script>

<template>
  <div>
    <Card class="flex flex-col gap-4">
      <template v-if="pet.levels">
        <div class="grid grid-cols-2 gap-x-4 gap-y-3">
          <NeedTile v-for="need in PET_NEEDS" :key="need" :need="need" :level="pet.levels[need]" />
        </div>
        <CareTools :levels="pet.levels" />
        <Expand>
          <ModePanel v-if="ui.mode !== 'idle'" />
        </Expand>
        <LastCare v-if="pet.last" :last="pet.last" />
      </template>
      <template v-else-if="pet.failed">
        <p class="text-muted-foreground text-center text-sm font-semibold">
          {{ t("games.pet.error") }}
        </p>
        <Button variant="outline" @click="pet.load()">{{ t("games.pet.retry") }}</Button>
      </template>
      <template v-else>
        <div class="grid grid-cols-2 gap-x-4 gap-y-3">
          <Skeleton v-for="need in PET_NEEDS" :key="need" class="h-[30px] rounded-xl" />
        </div>
        <Skeleton class="h-[62px] rounded-2xl" />
      </template>
    </Card>
    <Card v-if="pet.growth" class="mt-3">
      <GrowthCard :growth="pet.growth" />
    </Card>
    <p class="text-muted-foreground mt-3 px-2 text-center text-xs font-semibold">{{ hint }}</p>
  </div>
</template>
