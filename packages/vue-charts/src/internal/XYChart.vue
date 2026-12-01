<!-- Line, area and bar share everything but the marks; this is that everything. React's XYChart is the twin. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  chartTable,
  legendItems as toLegendItems,
  resolveSeries,
  showLegend,
  toggleHidden,
  type ChartBarLayout,
  type ChartCurve,
  type ChartOrientation,
  type ChartView,
  type XYChartSpec,
} from "@ui-organized/charts-core";
import type { XYChartProps } from "../types.js";
import ChartFrame from "./ChartFrame.vue";
import { XY_DEFAULTS } from "./defaults.js";
import { useControlled } from "./useControlled.js";

interface Props extends XYChartProps {
  kind: "line" | "area" | "bar";
  curve?: ChartCurve;
  layout?: ChartBarLayout;
  orientation?: ChartOrientation;
}
const props = withDefaults(defineProps<Props>(), XY_DEFAULTS);
const emit = defineEmits<{
  "update:hiddenSeries": [hidden: string[]];
  "update:view": [view: ChartView];
}>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const [hidden, setHidden] = useControlled<readonly string[]>(
  () => props.hiddenSeries,
  props.defaultHiddenSeries,
  (next) => emit("update:hiddenSeries", [...next]),
);
const [view, setView] = useControlled<ChartView>(
  () => props.view,
  props.defaultView,
  (next) => emit("update:view", next),
);

const resolved = computed(() => resolveSeries(props.series, hidden.value));
const spec = computed<XYChartSpec>(() => ({
  kind: props.kind,
  data: props.data,
  index: props.index,
  series: props.series,
  hidden: hidden.value,
  height: props.height,
  indexFormat: props.indexFormat,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  curve: props.curve,
  layout: props.layout,
  orientation: props.orientation,
  yDomain: props.yDomain,
  grid: props.grid,
}));
const table = computed(() =>
  chartTable(props.data, props.index, resolved.value, {
    indexLabel: props.indexLabel ?? props.index,
    valueFormat: props.valueFormat,
    indexFormat: props.indexFormat,
    locale: props.locale,
  }),
);
const items = computed(() =>
  showLegend(props.legend, props.series.length) ? toLegendItems(resolved.value, props.kind) : null,
);
</script>

<template>
  <ChartFrame
    :kind="props.kind"
    :spec="spec"
    :label="props.label"
    :description="props.description"
    :caption-visible="props.captionVisible"
    :height="props.height"
    :legend-label="props.legendLabel"
    :view="view"
    :table-toggle="props.tableToggle"
    :table-toggle-label="props.tableToggleLabel"
    :loading="props.loading"
    :legend-items="items"
    :table="table"
    :is-empty="props.data.length === 0"
    @view-change="setView"
    @legend-toggle="(key: string) => setHidden(toggleHidden(props.series, hidden, key))"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </ChartFrame>
</template>
