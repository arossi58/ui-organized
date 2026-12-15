<!-- How a starting value becomes a final one, a step at a time: a bar per change from where the running total stood, totals from 0. React's WaterfallChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  waterfallChartModel,
  waterfallRenderer,
  type ChartView,
  type ChartWaterfallKind,
  type WaterfallChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { WaterfallChartProps } from "../../types.js";

const props = withDefaults(defineProps<WaterfallChartProps>(), {
  ...FRAME_DEFAULTS,
  hiddenSeries: undefined,
  defaultHiddenSeries: () => [],
  grid: undefined,
  valueLabels: undefined,
});
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: ChartWaterfallKind[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<WaterfallChartInput>(() => ({
  data: props.data,
  index: props.index,
  value: props.value,
  total: props.total,
  indexLabel: props.indexLabel,
  valueLabel: props.valueLabel,
  increaseLabel: props.increaseLabel,
  decreaseLabel: props.decreaseLabel,
  totalLabel: props.totalLabel,
  valueLabels: props.valueLabels,
  orientation: props.orientation,
  indexFormat: props.indexFormat,
  yDomain: props.yDomain,
  grid: props.grid,
  references: props.references,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="waterfall"
    :build="waterfallChartModel"
    :renderer="waterfallRenderer"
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
    @update:hidden-series="
      (hidden: string[]) => emit('update:hiddenSeries', hidden as ChartWaterfallKind[])
    "
    @update:view="(view: ChartView) => emit('update:view', view)"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </Chart>
</template>
