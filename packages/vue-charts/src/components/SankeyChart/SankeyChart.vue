<!-- How much flows from each thing to the next: a bar per node and a band per flow, tinted by where it comes from. React's SankeyChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  sankeyChartModel,
  sankeyRenderer,
  type ChartView,
  type SankeyChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { SankeyChartProps } from "../../types.js";

const props = withDefaults(defineProps<SankeyChartProps>(), FRAME_DEFAULTS);
const emit = defineEmits<{ "update:view": [view: ChartView] }>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<SankeyChartInput>(() => ({
  data: props.data,
  source: props.source,
  target: props.target,
  value: props.value,
  sourceLabel: props.sourceLabel,
  targetLabel: props.targetLabel,
  valueLabel: props.valueLabel,
  inLabel: props.inLabel,
  outLabel: props.outLabel,
  nodeOrder: props.nodeOrder,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="sankey"
    :build="sankeyChartModel"
    :renderer="sankeyRenderer"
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
