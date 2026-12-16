<script setup lang="ts">
/**
 * Empty list or section: an optional picture (usually the cat's face via `#art`) above a
 * short friendly line — an invitation to start, not an apology.
 */
</script>

<template>
  <div class="flex flex-col items-center gap-2 px-2 py-[18px] text-center">
    <slot name="art" />
    <p class="text-muted-foreground text-sm font-semibold">
      <slot />
    </p>
  </div>
</template>
