<!-- Parts of a whole, and the parts of those, as tiles whose areas are their values, each in its top-level branch's colour. React's TreemapChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  treemapChartModel,
  treemapRenderer,
  type ChartView,
  type TreemapChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { TreemapChartProps } from "../../types.js";

const props = withDefaults(defineProps<TreemapChartProps>(), {
  ...FRAME_DEFAULTS,
  labels: undefined,
  nested: undefined,
  hiddenSeries: undefined,
  defaultHiddenSeries: () => [],
});
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<TreemapChartInput>(() => ({
  data: props.data,
  index: props.index,
  parent: props.parent,
  value: props.value,
  indexLabel: props.indexLabel,
  parentLabel: props.parentLabel,
  valueLabel: props.valueLabel,
  parentShareLabel: props.parentShareLabel,
  totalShareLabel: props.totalShareLabel,
  labels: props.labels,
  nested: props.nested,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="treemap"
    :build="treemapChartModel"
    :renderer="treemapRenderer"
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
