<!--
  A Banner's countdown, which reads the clock only once mounted: the server's
  markup and the first render hold its place with an invisible Timer at zero,
  never started, so no time is printed that the reader's clock then changes,
  and the running Timer arrives at the same size. Ended on arrival, it emits
  `complete` once and renders nothing.
-->
<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Timer } from "@ui-organized/vue";
import { BANNER_COUNTDOWN_PARTS, bannerRemaining } from "@ui-organized/blocks-core";
import type { BannerCountdown } from "../../types.js";

const props = defineProps<{ countdown: BannerCountdown; size: "sm" | "md" }>();
const emit = defineEmits<{ complete: [] }>();

const parts = computed(() => [...(props.countdown.parts ?? BANNER_COUNTDOWN_PARTS)]);
const startMs = ref<number | null>(null);

function start() {
  const remaining = bannerRemaining(props.countdown.to, Date.now());
  startMs.value = remaining;
  if (remaining === 0) emit("complete");
}
onMounted(() => {
  start();
  watch(() => props.countdown.to, start);
});
</script>

<template>
  <div v-if="startMs !== 0" class="block-banner__countdown">
    <span v-if="startMs === null" class="block-banner__placeholder" aria-hidden="true"
      ><Timer :parts="parts" :size="size"
    /></span>
    <Timer
      v-else
      countdown
      :start-ms="startMs"
      :target-ms="0"
      auto-start
      :parts="parts"
      :size="size"
      @complete="emit('complete')"
    />
  </div>
</template>
