<!-- How things nest: each node joined to its parent, a level per column, or per row as an org chart. React's TreeChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  treeChartModel,
  treeRenderer,
  type ChartView,
  type TreeChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { TreeChartProps } from "../../types.js";

const props = withDefaults(defineProps<TreeChartProps>(), FRAME_DEFAULTS);
const emit = defineEmits<{ "update:view": [view: ChartView] }>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<TreeChartInput>(() => ({
  data: props.data,
  index: props.index,
  parent: props.parent,
  value: props.value,
  indexLabel: props.indexLabel,
  parentLabel: props.parentLabel,
  levelLabel: props.levelLabel,
  valueLabel: props.valueLabel,
  orientation: props.orientation,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="tree"
    :build="treeChartModel"
    :renderer="treeRenderer"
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
