<script setup lang="ts">
import { computed } from "vue";
import { t } from "@/domain/i18n";
import { PET_NEEDS, type PetNeed } from "@/domain/petCare";
import { telegram } from "@/services/telegram";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { usePetStore } from "@/stores/pet";
import { useSessionStore } from "@/stores/session";
import LastCare from "./components/LastCare.vue";
import NeedRow from "./components/NeedRow.vue";
import { usePetSync } from "./usePetSync";

const pet = usePetStore();
const session = useSessionStore();
usePetSync();

const hint = computed(() =>
  t(session.solo ? "games.pet.hintSolo" : "games.pet.hintPair", { pet: session.petName }),
);

async function care(need: PetNeed) {
  if (await pet.care(need)) telegram.haptic("success");
}
</script>

<template>
  <div>
    <Card class="flex flex-col gap-4">
      <template v-if="pet.levels">
        <NeedRow
          v-for="need in PET_NEEDS"
          :key="need"
          :need="need"
          :level="pet.levels[need]"
          @care="care(need)"
        />
        <LastCare v-if="pet.last" :last="pet.last" />
      </template>
      <template v-else-if="pet.failed">
        <p class="text-muted-foreground text-center text-sm font-semibold">
          {{ t("games.pet.error") }}
        </p>
        <Button variant="outline" @click="pet.load()">{{ t("games.pet.retry") }}</Button>
      </template>
      <template v-else>
        <Skeleton v-for="need in PET_NEEDS" :key="need" class="h-[38px] rounded-2xl" />
      </template>
    </Card>
    <p class="text-muted-foreground mt-3 px-2 text-center text-xs font-semibold">{{ hint }}</p>
  </div>
</template>
