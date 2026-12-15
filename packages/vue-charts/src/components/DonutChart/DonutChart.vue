<!-- Parts of one whole, as slices of a ring, or of a pie (`shape`), whole or the top half (`angle`). React's DonutChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  OTHER_LABEL,
  donutChartModel,
  donutRenderer,
  type ChartView,
  type DonutChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { DonutChartProps } from "../../types.js";

const props = withDefaults(defineProps<DonutChartProps>(), {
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

const input = computed<DonutChartInput>(() => ({
  data: props.data,
  index: props.index,
  value: props.value,
  indexLabel: props.indexLabel,
  valueLabel: props.valueLabel,
  centerLabel: props.centerLabel,
  centerValue: props.centerValue,
  shape: props.shape,
  angle: props.angle,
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
    kind="donut"
    :build="donutChartModel"
    :renderer="donutRenderer"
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
