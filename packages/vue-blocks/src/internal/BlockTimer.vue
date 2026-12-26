<!--
  The library Timer's markup and classes, drawn from what a block's countdown
  shows (`countdownState`): BlockCountdown's placeholder and its running
  countdown alike. The root takes its class (`countdownTimerClass`) from the
  caller. React's blocks draw the same (internal/countdown.tsx).
-->
<script setup lang="ts">
import type { CountdownState } from "@ui-organized/blocks-core";

defineProps<{
  /** What the countdown shows: its units, and the timer's accessible name. */
  state: CountdownState;
}>();
</script>

<template>
  <div data-scope="timer" data-part="root">
    <div
      role="timer"
      :aria-label="state.label"
      aria-atomic="true"
      data-scope="timer"
      data-part="area"
      class="timer__area"
    >
      <template v-for="(unit, index) in state.units" :key="unit.type">
        <div
          v-if="index > 0"
          aria-hidden="true"
          data-scope="timer"
          data-part="separator"
          class="timer__separator"
        >:</div>
        <div class="timer__segment">
          <div
            data-scope="timer"
            data-part="item"
            :data-type="unit.type"
            :style="{ '--value': unit.value }"
            class="timer__value"
          >{{ unit.text }}</div>
        </div>
      </template>
    </div>
  </div>
</template>
