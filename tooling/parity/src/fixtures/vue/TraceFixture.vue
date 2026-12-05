<script setup lang="ts">
import { Trace, TraceStep } from "@ui-organized/vue";
// `steps` is plain data; see cases/Trace.tsx.
defineProps<{ label?: string; steps?: Array<Record<string, any>> }>();
</script>

<template>
  <Trace :aria-label="label"
    ><template v-for="({ details, ...step }, i) in steps ?? []" :key="i"
      ><TraceStep v-if="details" v-bind="step as any">{{ details }}</TraceStep
      ><TraceStep v-else v-bind="step as any" /></template
  ></Trace>
</template>
