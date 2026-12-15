<!-- How one measure's values spread within each group: box plots, violins, ridges or a beeswarm. React's DistributionChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  distributionChartModel,
  distributionRenderer,
  type ChartView,
  type DistributionChartInput,
} from "@ui-organized/charts-core";
import Chart from "../../internal/Chart.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import type { DistributionChartProps } from "../../types.js";

const props = withDefaults(defineProps<DistributionChartProps>(), FRAME_DEFAULTS);
const emit = defineEmits<{ "update:view": [view: ChartView] }>();
defineSlots<{ description?: () => unknown; empty?: () => unknown }>();

const input = computed<DistributionChartInput>(() => ({
  data: props.data,
  index: props.index,
  value: props.value,
  variant: props.variant,
  indexLabel: props.indexLabel,
  valueLabel: props.valueLabel,
  summaryLabels: props.summaryLabels,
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
    kind="distribution"
    :build="distributionChartModel"
    :renderer="distributionRenderer"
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
