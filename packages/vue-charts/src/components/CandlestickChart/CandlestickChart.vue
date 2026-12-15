<!-- How a price moved in each period: a candle per row, hollow when it rose and filled when it fell. React's CandlestickChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  candlestickChartModel,
  candlestickRenderer,
  type CandlestickChartInput,
  type ChartCandlestickKind,
  type ChartView,
  type ChartZoomRange,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS, ZOOM_DEFAULTS } from "../../internal/defaults.js";
import type { CandlestickChartProps } from "../../types.js";

const props = withDefaults(defineProps<CandlestickChartProps>(), {
  ...FRAME_DEFAULTS,
  ...ZOOM_DEFAULTS,
  hiddenSeries: undefined,
  defaultHiddenSeries: () => [],
  grid: undefined,
});
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: ChartCandlestickKind[]];
  "update:view": [view: ChartView];
  "update:zoomRange": [range: ChartZoomRange | null];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<CandlestickChartInput>(() => ({
  data: props.data,
  index: props.index,
  open: props.open,
  high: props.high,
  low: props.low,
  close: props.close,
  indexLabel: props.indexLabel,
  openLabel: props.openLabel,
  highLabel: props.highLabel,
  lowLabel: props.lowLabel,
  closeLabel: props.closeLabel,
  upLabel: props.upLabel,
  downLabel: props.downLabel,
  indexFormat: props.indexFormat,
  yDomain: props.yDomain,
  grid: props.grid,
  references: props.references,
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
    kind="candlestick"
    :build="candlestickChartModel"
    :renderer="candlestickRenderer"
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
    @update:hidden-series="
      (hidden: string[]) => emit('update:hiddenSeries', hidden as ChartCandlestickKind[])
    "
    @update:view="(view: ChartView) => emit('update:view', view)"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </Chart>
</template>
