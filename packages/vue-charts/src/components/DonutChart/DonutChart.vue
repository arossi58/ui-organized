<!-- Parts of one whole, as slices of a ring. React's DonutChart renders the same markup. -->
<script setup lang="ts">
import { computed } from "vue";
import {
  OTHER_LABEL,
  donutCategories,
  donutTable,
  legendItems as toLegendItems,
  showLegend,
  type ChartView,
  type DonutChartSpec,
} from "@ui-organized/charts-core";
import ChartFrame from "../../internal/ChartFrame.vue";
import { FRAME_DEFAULTS } from "../../internal/defaults.js";
import { useControlled } from "../../internal/useControlled.js";
import type { DonutChartProps } from "../../types.js";

const props = withDefaults(defineProps<DonutChartProps>(), {
  ...FRAME_DEFAULTS,
  otherLabel: OTHER_LABEL,
  hiddenSeries: undefined,
  defaultHiddenSeries: () => [],
});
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

const categories = computed(() =>
  donutCategories(props.data, props.index, props.value, hidden.value, props.otherLabel),
);
const spec = computed<DonutChartSpec>(() => ({
  kind: "donut",
  data: props.data,
  index: props.index,
  value: props.value,
  hidden: hidden.value,
  height: props.height,
  centerLabel: props.centerLabel,
  centerValue: props.centerValue,
  otherLabel: props.otherLabel,
  valueFormat: props.valueFormat,
  locale: props.locale,
  tooltip: props.tooltip,
}));
const table = computed(() =>
  donutTable(categories.value, {
    indexLabel: props.indexLabel ?? props.index,
    valueLabel: props.valueLabel ?? props.value,
    valueFormat: props.valueFormat,
    locale: props.locale,
  }),
);
const items = computed(() =>
  showLegend(props.legend, categories.value.length)
    ? toLegendItems(categories.value, "donut")
    : null,
);
function toggle(key: string) {
  if (hidden.value.includes(key)) return setHidden(hidden.value.filter((k) => k !== key));
  if (categories.value.filter((c) => !c.hidden).length > 1) setHidden([...hidden.value, key]);
}
</script>

<template>
  <ChartFrame
    kind="donut"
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
    @legend-toggle="toggle"
  >
    <template v-if="$slots.description" #description><slot name="description" /></template>
    <template v-if="$slots.empty" #empty><slot name="empty" /></template>
  </ChartFrame>
</template>
