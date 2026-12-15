<!-- Bars, lines and areas over one index, with a second value axis for a series in other units. React's ComposedChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  composedChartModel,
  composedRenderer,
  type ChartView,
  type ChartZoomRange,
  type ComposedChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { XY_DEFAULTS, ZOOM_DEFAULTS } from "../../internal/defaults.js";
import type { ComposedChartProps } from "../../types.js";

const props = withDefaults(defineProps<ComposedChartProps>(), { ...XY_DEFAULTS, ...ZOOM_DEFAULTS });
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
  "update:zoomRange": [range: ChartZoomRange | null];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<ComposedChartInput>(() => ({
  data: props.data,
  index: props.index,
  indexLabel: props.indexLabel,
  series: props.series,
  indexFormat: props.indexFormat,
  yDomain: props.yDomain,
  grid: props.grid,
  references: props.references,
  curve: props.curve,
  secondaryValueFormat: props.secondaryValueFormat,
  secondaryAxisLabel: props.secondaryAxisLabel,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  syncId: props.syncId,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="composed"
    :build="composedChartModel"
    :renderer="composedRenderer"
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
    :zoom="props.zoom"
    :zoom-range="props.zoomRange"
    :default-zoom-range="props.defaultZoomRange"
    :zoom-reset-label="props.zoomResetLabel"
    @update:zoom-range="(range: ChartZoomRange | null) => emit('update:zoomRange', range)"
    @update:hidden-series="(hidden: string[]) => emit('update:hiddenSeries', hidden)"
    @update:view="(view: ChartView) => emit('update:view', view)"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </Chart>
</template>
