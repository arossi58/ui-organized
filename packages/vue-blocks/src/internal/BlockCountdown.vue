<!--
  A block's countdown (Banner's, DetailHeader's), which reads the clock only
  once mounted: the server's markup and the first render hold its place with
  an invisible Timer at zero, never started, so no time is printed that the
  reader's clock then changes, and the running Timer arrives at the same size.
  Ended on arrival, it emits `complete` once and renders nothing. React's
  blocks share the same piece (internal/countdown.tsx).
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Timer } from "@ui-organized/vue";
import {
  COUNTDOWN_PARTS,
  countdownRemaining,
  type BlockCountdownData,
} from "@ui-organized/blocks-core";

const props = defineProps<{
  /** When it ends, and the units it shows. */
  countdown: BlockCountdownData;
  /** The block's own class for the wrapper, such as `block-banner__countdown`. */
  wrapperClass: string;
  /** The block's own class for the invisible Timer that holds the place before mount. */
  placeholderClass: string;
  /** How the block draws its Timer, the placeholder and the running one alike. */
  size: "sm" | "md" | "lg";
  variant?: "default" | "boxed";
}>();
const emit = defineEmits<{ complete: [] }>();

const parts = computed(() => [...(props.countdown.parts ?? COUNTDOWN_PARTS)]);
const startMs = ref<number | null>(null);

function start() {
  const remaining = countdownRemaining(props.countdown.to, Date.now());
  startMs.value = remaining;
  if (remaining === 0) emit("complete");
}
onMounted(() => {
  start();
  watch(() => props.countdown.to, start);
});
</script>

<template>
  <div v-if="startMs !== 0" :class="wrapperClass">
    <span v-if="startMs === null" :class="placeholderClass" aria-hidden="true"
      ><Timer :parts="parts" :size="size" :variant="variant"
    /></span>
    <Timer
      v-else
      countdown
      :start-ms="startMs"
      :target-ms="0"
      auto-start
      :parts="parts"
      :size="size"
      :variant="variant"
      @complete="emit('complete')"
    />
  </div>
</template>
