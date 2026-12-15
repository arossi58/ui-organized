<!-- How one measure's values are spread: bins, a density curve or an ECDF, with `group` comparing two to four distributions. React's HistogramChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  histogramChartModel,
  histogramRenderer,
  type ChartView,
  type HistogramChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { XY_DEFAULTS } from "../../internal/defaults.js";
import type { HistogramChartProps } from "../../types.js";

const props = withDefaults(defineProps<HistogramChartProps>(), XY_DEFAULTS);
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<HistogramChartInput>(() => ({
  data: props.data,
  value: props.value,
  variant: props.variant,
  group: props.group,
  valueLabel: props.valueLabel,
  measureLabel: props.measureLabel,
  bins: props.bins,
  bandwidth: props.bandwidth,
  grid: props.grid,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="histogram"
    :build="histogramChartModel"
    :renderer="histogramRenderer"
    :input="input"
    :label="props.label"
    :description="props.description"
    :caption-visible="props.captionVisible"
    :text-size="props.textSize"
    :palette="props.palette"
    :legend-label="props.legendLabel"
    :view="props.view"
    :default-view="props.defaultView"
    :table-toggle="props.tableToggle"
    :table-toggle-label="props.tableToggleLabel"
    :exportable="props.exportable"
    :export-filename="props.exportFilename"
    :export-label="props.exportLabel"
    :export-svg-label="props.exportSvgLabel"
    :export-png-label="props.exportPngLabel"
    :keyboard="props.keyboard"
    :keyboard-hint="props.keyboardHint"
    :loading="props.loading"
    :hidden-series="props.hiddenSeries"
    :default-hidden-series="props.defaultHiddenSeries"
    @update:hidden-series="(hidden: string[]) => emit('update:hiddenSeries', hidden)"
    @update:view="(view: ChartView) => emit('update:view', view)"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </Chart>
</template>
