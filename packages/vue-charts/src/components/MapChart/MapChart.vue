<!-- Values across places: a choropleth, bubbles, great-circle routes or arrows, on a flat map or a globe the reader turns. React's MapChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  mapChartModel,
  mapRenderer,
  type ChartView,
  type MapChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { MapChartProps } from "../../types.js";

const props = withDefaults(defineProps<MapChartProps>(), {
  ...FRAME_DEFAULTS,
  graticule: undefined,
});
const emit = defineEmits<{ "update:view": [view: ChartView] }>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<MapChartInput>(() => ({
  topology: props.topology,
  object: props.object,
  data: props.data,
  variant: props.variant,
  projection: props.projection,
  center: props.center,
  graticule: props.graticule,
  index: props.index,
  match: props.match,
  value: props.value,
  indexLabel: props.indexLabel,
  valueLabel: props.valueLabel,
  lon: props.lon,
  lat: props.lat,
  lonLabel: props.lonLabel,
  latLabel: props.latLabel,
  direction: props.direction,
  directionLabel: props.directionLabel,
  from: props.from,
  to: props.to,
  fromLabel: props.fromLabel,
  toLabel: props.toLabel,
  places: props.places,
  legend: props.legend,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
  height: props.height,
}));
</script>

<template>
  <Chart
    kind="map"
    :build="mapChartModel"
    :renderer="mapRenderer"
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
