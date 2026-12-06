<script setup lang="ts">
import { ref } from "vue";
import { Tour } from "@ui-organized/vue";
import { TOUR_ANCHORED_STEPS } from "../tourAnchored.js";

const stepId = ref<string | null>(null);
</script>

<template>
  <button id="start" @click="stepId = 'first'">Start</button>
  <div id="tour-first" class="parity-tour-target">First</div>
  <div class="parity-tour-spacer"></div>
  <div id="tour-second" class="parity-tour-target">Second</div>
  <div class="parity-tour-spacer"></div>
  <Tour :steps="TOUR_ANCHORED_STEPS" :step-id="stepId" @step-change="stepId = $event" />
</template>
