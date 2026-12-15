<!-- How many reach each stage of a process: a bar per stage centred on one line, with the share of the stage before between each pair. React's FunnelChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  funnelChartModel,
  funnelRenderer,
  type ChartView,
  type FunnelChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { FunnelChartProps } from "../../types.js";

const props = withDefaults(defineProps<FunnelChartProps>(), {
  ...FRAME_DEFAULTS,
  valueLabels: undefined,
  conversionLabels: undefined,
});
const emit = defineEmits<{ "update:view": [view: ChartView] }>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<FunnelChartInput>(() => ({
  data: props.data,
  index: props.index,
  value: props.value,
  indexLabel: props.indexLabel,
  valueLabel: props.valueLabel,
  conversionLabel: props.conversionLabel,
  overallLabel: props.overallLabel,
  valueLabels: props.valueLabels,
  conversionLabels: props.conversionLabels,
  orientation: props.orientation,
  indexFormat: props.indexFormat,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="funnel"
    :build="funnelChartModel"
    :renderer="funnelRenderer"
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
