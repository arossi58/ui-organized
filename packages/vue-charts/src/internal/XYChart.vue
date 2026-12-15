<!-- Line, area and bar share everything but the marks; this is that everything. React's XYChart is the twin. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  xyChartModel,
  xyRenderer,
  type ChartAreaLayout,
  type ChartBarLayout,
  type ChartCurve,
  type ChartOrientation,
  type ChartSeriesBand,
  type ChartView,
  type ChartZoomRange,
  type XYChartInput,
  type XYChartSpec,
} from "@ui-organized/charts-core";
import type { ChartZoomProps, XYChartProps } from "../types.js";
import Chart from "./Chart.vue";
import { XY_DEFAULTS, ZOOM_DEFAULTS } from "./defaults.js";

interface Props extends XYChartProps, ChartZoomProps {
  kind: XYChartSpec["kind"];
  curve?: ChartCurve;
  layout?: ChartBarLayout | ChartAreaLayout;
  orientation?: ChartOrientation;
  valueLabels?: boolean;
  points?: boolean;
  endLabels?: boolean;
  yReverse?: boolean;
  window?: number;
  bands?: readonly ChartSeriesBand[];
}
const props = withDefaults(defineProps<Props>(), { ...XY_DEFAULTS, ...ZOOM_DEFAULTS });
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
  "update:zoomRange": [range: ChartZoomRange | null];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<XYChartInput>(() => ({
  kind: props.kind,
  data: props.data,
  index: props.index,
  indexLabel: props.indexLabel,
  series: props.series,
  indexFormat: props.indexFormat,
  yDomain: props.yDomain,
  grid: props.grid,
  references: props.references,
  curve: props.curve,
  layout: props.layout,
  orientation: props.orientation,
  valueLabels: props.valueLabels,
  points: props.points,
  endLabels: props.endLabels,
  yReverse: props.yReverse,
  window: props.window,
  bands: props.bands,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  syncId: props.syncId,
  height: props.height,
}));
</script>

<template>
  <Chart
    :kind="props.kind"
    :build="xyChartModel"
    :renderer="xyRenderer"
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
    :zoom="props.zoom"
    :zoom-range="props.zoomRange"
    :default-zoom-range="props.defaultZoomRange"
    :zoom-reset-label="props.zoomResetLabel"
    @update:zoom-range="(range: ChartZoomRange | null) => emit('update:zoomRange', range)"
    @update:hidden-series="(hidden: string[]) => emit('update:hiddenSeries', hidden)"
    @update:view="(view: ChartView) => emit('update:view', view)"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </Chart>
</template>
