<!-- Parts of one whole as a 10 × 10 grid of squares, each a hundredth of it, shares rounded to whole squares. React's WaffleChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  OTHER_LABEL,
  waffleChartModel,
  waffleRenderer,
  type ChartView,
  type WaffleChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { WaffleChartProps } from "../../types.js";

const props = withDefaults(defineProps<WaffleChartProps>(), {
  ...FRAME_DEFAULTS,
  otherLabel: OTHER_LABEL,
  hiddenSeries: undefined,
  defaultHiddenSeries: () => [],
});
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<WaffleChartInput>(() => ({
  data: props.data,
  index: props.index,
  value: props.value,
  total: props.total,
  indexLabel: props.indexLabel,
  valueLabel: props.valueLabel,
  shareLabel: props.shareLabel,
  otherLabel: props.otherLabel,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="waffle"
    :build="waffleChartModel"
    :renderer="waffleRenderer"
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
