<!-- Tasks as bars across time, a row each, from when each starts to when it ends; the plot grows with the tasks. React's GanttChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  ganttChartModel,
  ganttRenderer,
  type ChartView,
  type GanttChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { GanttChartProps } from "../../types.js";

const props = withDefaults(defineProps<GanttChartProps>(), {
  ...FRAME_DEFAULTS,
  grid: undefined,
  hiddenSeries: undefined,
  defaultHiddenSeries: () => [],
});
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<GanttChartInput>(() => ({
  data: props.data,
  index: props.index,
  start: props.start,
  end: props.end,
  group: props.group,
  indexLabel: props.indexLabel,
  groupLabel: props.groupLabel,
  startLabel: props.startLabel,
  endLabel: props.endLabel,
  durationLabel: props.durationLabel,
  dateFormat: props.dateFormat,
  grid: props.grid,
  references: props.references,
  legend: props.legend,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="gantt"
    :build="ganttChartModel"
    :renderer="ganttRenderer"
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
