<script setup lang="ts">
import { computed } from "vue";
import { formatAgo } from "@/domain/dates";
import { t } from "@/domain/i18n";
import type { PetLastCare } from "@/domain/petCare";
import { usePetStore } from "@/stores/pet";
import { useSessionStore } from "@/stores/session";

const props = defineProps<{ last: PetLastCare }>();
const session = useSessionStore();
const pet = usePetStore();

const who = computed(() => (props.last.who === "me" ? t("games.pet.you") : session.partnerName));
</script>

<template>
  <p class="text-muted-foreground text-xs font-semibold">
    {{
      t("games.pet.last", {
        what: t(`games.pet.done.${last.need}`),
        who,
        ago: formatAgo(last.at, pet.now),
      })
    }}
  </p>
</template>
