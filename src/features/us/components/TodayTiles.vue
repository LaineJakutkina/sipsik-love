<script setup lang="ts">
import { useSheetsStore } from "@/stores/sheets";
import { useUsUiStore } from "../usUi";
import { useTodayTiles, type UsTileId } from "../useTodayTiles";
import TodayTile from "./TodayTile.vue";

/** «Сегодня» as a grid of tiles; each one opens its card */
const tiles = useTodayTiles();
const sheets = useSheetsStore();
const ui = useUsUiStore();

function open(id: UsTileId) {
  if (id === "thanks") ui.show("thanks");
  else sheets.open("usTile", { tile: id });
}
</script>

<template>
  <div class="grid grid-cols-2 gap-3">
    <TodayTile v-for="tile in tiles" :key="tile.id" :tile="tile" @open="open(tile.id)" />
  </div>
</template>
