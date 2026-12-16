<script setup lang="ts">
import GenderCard from "../components/GenderCard.vue";
import InviteCard from "@/features/settings/InviteCard.vue";
import RecapCard from "@/features/recap/RecapCard.vue";
import MissedCard from "../components/MissedCard.vue";
import QuickActions from "../components/QuickActions.vue";
import ReceivedNotes from "../components/ReceivedNotes.vue";
import SelfCareCard from "../components/SelfCareCard.vue";
import TipsCard from "../components/TipsCard.vue";
import TodayTiles from "../components/TodayTiles.vue";
</script>

<template>
  <!-- Things that need attention stay as cards on top; the everyday rest is a grid of tiles -->
  <MissedCard />
  <RecapCard />
  <InviteCard />
  <GenderCard />
  <TipsCard />
  <SelfCareCard />
  <ReceivedNotes />
  <TodayTiles />
  <QuickActions />
</template>
