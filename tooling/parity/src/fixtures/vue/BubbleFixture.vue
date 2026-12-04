<script setup lang="ts">
import { Bubble } from "@ui-organized/vue";
// `reactions` stands for slot content; see cases/Bubble.tsx.
defineProps<{ reactions?: boolean }>();
</script>

<template>
  <Bubble v-bind="$attrs as any"
    >On its way.<template v-if="reactions" #reactions
      ><span role="img" aria-label="2 thumbs up">👍 2</span></template
    ></Bubble
  >
</template>
