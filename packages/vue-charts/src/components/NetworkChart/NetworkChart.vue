<!-- Who or what links to whom: a dot per node, coloured by its group, and a line per link. React's NetworkChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  networkChartModel,
  networkRenderer,
  type ChartView,
  type NetworkChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { NetworkChartProps } from "../../types.js";

const props = withDefaults(defineProps<NetworkChartProps>(), {
  ...FRAME_DEFAULTS,
  hiddenSeries: undefined,
  defaultHiddenSeries: () => [],
});
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<NetworkChartInput>(() => ({
  data: props.data,
  links: props.links,
  index: props.index,
  group: props.group,
  source: props.source,
  target: props.target,
  value: props.value,
  indexLabel: props.indexLabel,
  groupLabel: props.groupLabel,
  valueLabel: props.valueLabel,
  linksLabel: props.linksLabel,
  linkedToLabel: props.linkedToLabel,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="network"
    :build="networkChartModel"
    :renderer="networkRenderer"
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
