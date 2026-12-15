<!-- Shares of a whole in two directions: a column per row as wide as its share, cut into a cell per series as tall as its share of the column. React's MarimekkoChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  marimekkoChartModel,
  marimekkoRenderer,
  type ChartView,
  type MarimekkoChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { XY_DEFAULTS } from "../../internal/defaults.js";
import type { MarimekkoChartProps } from "../../types.js";

const props = withDefaults(defineProps<MarimekkoChartProps>(), {
  ...XY_DEFAULTS,
  labels: undefined,
});
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<MarimekkoChartInput>(() => ({
  data: props.data,
  index: props.index,
  indexLabel: props.indexLabel,
  series: props.series,
  indexFormat: props.indexFormat,
  seriesLabel: props.seriesLabel,
  valueLabel: props.valueLabel,
  columnShareLabel: props.columnShareLabel,
  totalShareLabel: props.totalShareLabel,
  labels: props.labels,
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
    kind="marimekko"
    :build="marimekkoChartModel"
    :renderer="marimekkoRenderer"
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
