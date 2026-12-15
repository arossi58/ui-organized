<!-- How two measures relate, a point per row; `size` makes it a bubble chart and `group` colours points by a category. React's ScatterChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  scatterChartModel,
  scatterRenderer,
  type ChartView,
  type ScatterChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { XY_DEFAULTS } from "../../internal/defaults.js";
import type { ScatterChartProps } from "../../types.js";

const props = withDefaults(defineProps<ScatterChartProps>(), XY_DEFAULTS);
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<ScatterChartInput>(() => ({
  data: props.data,
  x: props.x,
  y: props.y,
  size: props.size,
  group: props.group,
  index: props.index,
  xLabel: props.xLabel,
  yLabel: props.yLabel,
  sizeLabel: props.sizeLabel,
  groupLabel: props.groupLabel,
  indexLabel: props.indexLabel,
  xFormat: props.xFormat,
  sizeFormat: props.sizeFormat,
  xDomain: props.xDomain,
  yDomain: props.yDomain,
  grid: props.grid,
  variant: props.variant,
  hexbinColumns: props.hexbinColumns,
  countLabel: props.countLabel,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="scatter"
    :build="scatterChartModel"
    :renderer="scatterRenderer"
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
