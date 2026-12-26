<!--
  A block's countdown (Banner's, DetailHeader's), in the library Timer's
  markup and classes but on the shared clock (`startCountdown`), which reads
  the date on every tick and ends exactly at `to`.

  It reads the clock only once mounted: the server's markup and the first
  render hold its place with an invisible timer at zero, so no time is printed
  that the reader's clock then changes, and the running one arrives at the
  same size. Once it ends, on arrival or by running out, it emits `complete`
  once and renders nothing. A new `to` starts it again. React's blocks share
  the same piece (internal/countdown.tsx).
-->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from "vue";
import {
  COUNTDOWN_PARTS,
  countdownState,
  countdownTimerClass,
  startCountdown,
  type BlockCountdownData,
  type CountdownState,
  type CountdownTimerSize,
  type CountdownTimerVariant,
} from "@ui-organized/blocks-core";
import BlockTimer from "./BlockTimer.vue";

const props = defineProps<{
  /** When it ends, and the units it shows. */
  countdown: BlockCountdownData;
  /** The block's own class for the wrapper, such as `block-banner__countdown`. */
  wrapperClass: string;
  /** The block's own class for the invisible timer that holds the place before mount. */
  placeholderClass: string;
  /** How the block draws its timer, the placeholder and the running one alike. */
  size: CountdownTimerSize;
  variant?: CountdownTimerVariant;
}>();
const emit = defineEmits<{ complete: [] }>();

const parts = computed(() => props.countdown.parts ?? COUNTDOWN_PARTS);
const timerClass = computed(() => countdownTimerClass(props.size, props.variant));
/** What the clock last showed: `null` until mounted. */
const state = shallowRef<CountdownState | null>(null);
const placeholder = computed(() => countdownState(0, parts.value));

let stop: (() => void) | undefined;
function start() {
  stop?.();
  stop = startCountdown({
    to: props.countdown.to,
    parts: parts.value,
    onTick: (next) => {
      state.value = next;
    },
    onComplete: () => emit("complete"),
  });
}
onMounted(() => {
  start();
  // Again only when the end or the units change, by value.
  watch([() => props.countdown.to, () => parts.value.join(",")], () => start());
});
onBeforeUnmount(() => stop?.());
</script>

<template>
  <div v-if="!state?.ended" :class="wrapperClass">
    <span v-if="state === null" :class="placeholderClass" aria-hidden="true"
      ><BlockTimer :state="placeholder" :class="timerClass"
    /></span>
    <BlockTimer v-else :state="state" :class="timerClass" />
  </div>
</template>
