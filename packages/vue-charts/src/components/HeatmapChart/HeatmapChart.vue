<!-- A value for each pair of two categories, as a grid of cells shaded by the value, with a scale legend. React's HeatmapChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  heatmapChartModel,
  heatmapRenderer,
  type ChartView,
  type HeatmapChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { HeatmapChartProps } from "../../types.js";

const props = withDefaults(defineProps<HeatmapChartProps>(), {
  ...FRAME_DEFAULTS,
  valueLabels: undefined,
});
const emit = defineEmits<{ "update:view": [view: ChartView] }>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<HeatmapChartInput>(() => ({
  data: props.data,
  x: props.x,
  y: props.y,
  value: props.value,
  yLabel: props.yLabel,
  valueLabel: props.valueLabel,
  colorScale: props.colorScale,
  valueLabels: props.valueLabels,
  xFormat: props.xFormat,
  yFormat: props.yFormat,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="heatmap"
    :build="heatmapChartModel"
    :renderer="heatmapRenderer"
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
    @update:view="(view: ChartView) => emit('update:view', view)"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </Chart>
</template>
