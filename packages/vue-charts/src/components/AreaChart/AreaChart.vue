<!-- React's AreaChart renders the same markup; the parity gate compares them. -->
<script setup lang="ts">
import type { ChartView } from "@ui-organized/charts-core";
import XYChart from "../../internal/XYChart.vue";
import { XY_DEFAULTS } from "../../internal/defaults.js";
import type { AreaChartProps } from "../../types.js";

const props = withDefaults(defineProps<AreaChartProps>(), XY_DEFAULTS);
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();
</script>

<template>
  <XYChart
    v-bind="props"
    kind="area"
    @update:hidden-series="(hidden: string[]) => emit('update:hiddenSeries', hidden)"
    @update:view="(view: ChartView) => emit('update:view', view)"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </XYChart>
</template>
