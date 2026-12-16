<script setup lang="ts">
import { t } from "@/domain/i18n";
import {
  ACHIEVEMENT_EMOJI,
  FURNITURE,
  FURNITURE_EMOJI,
  FURNITURE_UNLOCK,
  isUnlocked,
  type Furniture,
} from "@/domain/petGrowth";
import { ListRow } from "@/shared/components";
import { SheetTitle } from "@/shared/ui/sheet";
import { Switch } from "@/shared/ui/switch";
import { usePetStore } from "@/stores/pet";

const pet = usePetStore();

const open = (f: Furniture) =>
  isUnlocked(FURNITURE_UNLOCK[f], pet.level, pet.growth?.achievements ?? []);
const placed = (f: Furniture) => !!pet.growth?.room.includes(f);

function requirement(f: Furniture): string {
  const u = FURNITURE_UNLOCK[f];
  if ("level" in u) return t("games.growth.unlockLevel", { n: u.level });
  return t("games.growth.unlockAchievement", {
    name: `${ACHIEVEMENT_EMOJI[u.achievement]} ${t(`games.growth.achievements.${u.achievement}.name`)}`,
  });
}
</script>

<template>
  <div>
    <SheetTitle>{{ t("games.growth.roomTitle") }}</SheetTitle>
    <p class="text-muted-foreground mt-1 text-sm font-semibold">{{ t("games.growth.roomAbout") }}</p>
    <ul class="mt-2">
      <ListRow v-for="f in FURNITURE" :key="f">
        <template #lead>
          <span class="text-2xl leading-none data-[open=false]:opacity-35" :data-open="open(f)">
            {{ FURNITURE_EMOJI[f] }}
          </span>
        </template>
        <b class="block text-sm font-bold">{{ t(`games.growth.furniture.${f}`) }}</b>
        <span v-if="!open(f)" class="text-muted-foreground text-xs font-semibold">
          🔒 {{ requirement(f) }}
        </span>
        <template #trail>
          <Switch
            v-if="open(f)"
            :model-value="placed(f)"
            :aria-label="t(`games.growth.furniture.${f}`)"
            @update:model-value="(on: boolean) => pet.setRoom(f, on)"
          />
        </template>
      </ListRow>
    </ul>
  </div>
</template>
