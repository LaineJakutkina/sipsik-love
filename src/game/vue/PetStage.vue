<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from "vue";
import { today } from "@/domain/dates";
import type { PetCare, PetFood, PetLevels, PetMode } from "@/domain/petCare";
import type { Furniture } from "@/domain/petGrowth";
import { isNewYearSeason } from "@/domain/season";
import type { CharacterLook } from "../character/compose";
import { GameStage } from "../engine/GameStage";
import { PetScene } from "../scenes/PetScene";

/**
 * Live WebGL stage with the tamagotchi. Counts as the screen's one stage (one WebGL
 * context). All care gestures happen inside: the owner sets the mode and listens.
 */
const props = defineProps<{
  look: CharacterLook;
  needs: PetLevels | null;
  room: readonly Furniture[];
  mode: PetMode;
  /** Treat for `feed`, toy for `play` */
  item: string | null;
  say?: string | null;
}>();
const emit = defineEmits<{
  done: [care: PetCare];
  refuse: [food: PetFood];
  progress: [k: number];
  hit: [kind: "light" | "medium" | "success"];
}>();

const host = useTemplateRef<HTMLElement>("host");
const look = computed<CharacterLook>(() => ({
  ...props.look,
  festive: props.look.festive ?? isNewYearSeason(today()),
}));
const scene = shallowRef<PetScene | null>(null);
const stage = new GameStage();

onMounted(async () => {
  if (!host.value || !(await stage.mount(host.value))) return;
  const pet = await stage.scenes.show(
    new PetScene(look.value, {
      done: (care) => emit("done", care),
      refuse: (food) => emit("refuse", food),
      progress: (k) => emit("progress", k),
      hit: (kind) => emit("hit", kind),
    }),
  );
  pet.setLook(look.value);
  pet.setNeeds(props.needs);
  pet.setRoom(props.room);
  pet.setMode(props.mode, props.item);
  pet.say(props.say ?? null);
  scene.value = pet;
});
onBeforeUnmount(() => stage.destroy());

watch(look, (value) => scene.value?.setLook(value), { deep: true });
watch(
  () => props.needs,
  (needs) => scene.value?.setNeeds(needs),
);
watch(
  () => props.room,
  (room) => scene.value?.setRoom(room),
);
watch(
  () => [props.mode, props.item] as const,
  ([mode, item]) => scene.value?.setMode(mode, item),
);
watch(
  () => props.say,
  (say) => scene.value?.say(say ?? null),
);

defineExpose({ celebrate: (label: string) => scene.value?.celebrate(label) });
</script>

<template>
  <div ref="host" class="cat-stage" :class="{ 'touch-none': mode !== 'idle' }" />
</template>
