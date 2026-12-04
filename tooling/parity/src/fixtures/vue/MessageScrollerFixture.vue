<script setup lang="ts">
import { MessageScroller } from "@ui-organized/vue";
// `tall` stands for a log that overflows; see cases/MessageScroller.tsx.
const props = defineProps<{ tall?: boolean }>();
const lines = Array.from({ length: props.tall ? 12 : 2 }, (_, i) => i + 1);
</script>

<template>
  <MessageScroller v-bind="$attrs as any" :class="tall ? 'parity-tall' : undefined"
    ><p v-for="n in lines" :key="n">Message {{ n }}</p></MessageScroller
  >
</template>
